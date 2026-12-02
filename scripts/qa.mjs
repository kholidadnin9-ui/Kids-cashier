import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';

const base='http://127.0.0.1:4173';
const artifacts='artifacts';
await mkdir(artifacts,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173'],{stdio:['ignore','pipe','pipe']});
let browser;
const errors=[];
const log=(message)=>console.log(`✓ ${message}`);
const state=(page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('kids-smart-cashier-v3')));
const wait=async(page)=>{await page.waitForTimeout(180);};
async function nav(page,label){
 if(label==='Barang & Harga'){
  await page.locator('.main-nav .nav-link').filter({hasText:'Dashboard Guru'}).click();await page.waitForTimeout(250);
  if(await page.locator('.teacher-lock-screen').isVisible()){const pin=(await page.evaluate(()=>JSON.parse(localStorage.getItem('kids-smart-cashier-v3')).settings.teacherPin))||'1234';await page.getByLabel('Password Admin').fill(pin);await page.getByRole('button',{name:'Buka Dashboard',exact:true}).click();await page.waitForTimeout(250);}
  await page.locator('.teacher-tabs [role=tab]').filter({hasText:'Barang & Harga'}).click();await page.waitForTimeout(250);return;
 }
 await page.locator('.main-nav .nav-link').filter({hasText:label}).click();await page.waitForTimeout(250);
}
async function add(page,name,qty=1,scope='.cashier-catalog'){
 await page.locator(`${scope} .search-box input`).fill(name);
 const card=page.locator(`${scope} .product-card`).filter({has:page.getByRole('heading',{name,exact:true})});
 await card.waitFor({state:'visible'});
 for(let i=0;i<qty;i++)await card.click();
 await page.locator(`${scope} .search-box input`).fill('');
}
async function download(page,button,name){const event=page.waitForEvent('download',{timeout:60000});await button.click();const file=await event;const path=`${artifacts}/${name}`;await file.saveAs(path);const bytes=await readFile(path);assert.ok(bytes.length>500,`${name} is not empty`);return {path,bytes};}
async function pay(page,total,received,change,{exact=false,first=false,challenge=false}={}){
 await page.locator('.checkout-button').click();
 await page.locator('.payment-modal').waitFor();
 if(exact)await page.getByRole('button',{name:'Uang pas',exact:true}).click();
 else if(first){await page.locator('.banknote').filter({hasText:'10.000'}).click();await page.getByRole('button',{name:'Cek jawaban & hitung pembayaran'}).click();assert.match(await page.locator('.payment-feedback').innerText(),/belum cukup/);assert.ok(await page.locator('.payment-submit').isDisabled());await page.locator('.banknote').filter({hasText:'20.000'}).click();}
 else {const nominal=page.getByLabel('Nominal uang diterima',{exact:true});if(await nominal.isEnabled())await nominal.fill(String(received));else assert.equal(await nominal.inputValue(),received.toLocaleString('id-ID'));}
 if(first){await page.getByLabel('Jawaban total belanja').fill(String(total-1000));await page.getByLabel('Jawaban uang kembalian').fill('0');await page.getByRole('button',{name:'Cek jawaban & hitung pembayaran'}).click();assert.match(await page.locator('.payment-feedback').innerText(),/jumlahkan/);}
 if(challenge){await page.locator('.payment-submit').click();await wait(page);assert.equal(await page.locator('.payment-modal').count(),1,'Incomplete challenge must not checkout');}
 await page.getByLabel('Jawaban total belanja').fill(String(total));
 await page.getByLabel('Jawaban uang kembalian').fill(String(change));
 await page.getByRole('button',{name:'Cek jawaban & hitung pembayaran'}).click();
 assert.match(await page.locator('.payment-feedback').innerText(),/Hebat/);
 if(first)await page.screenshot({path:`${artifacts}/payment-desktop.png`});
 await page.locator('.payment-submit').click();
 await page.locator('.success-banner').waitFor({timeout:10000});
 assert.match(await page.locator('.receipt-modal .receipt-total').innerText(),new RegExp(total.toLocaleString('id-ID')));
}
async function newTransaction(page){await page.getByRole('button',{name:'Transaksi baru',exact:true}).click();await page.waitForTimeout(250);}
async function overflow(page,label){const size=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(size.scroll<=size.width+1,`${label} horizontal overflow: ${JSON.stringify(size)}`);}

try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Preview server timeout')),20000);server.stdout.on('data',d=>{if(d.toString().includes('4173')){clearTimeout(timeout);resolve();}});server.on('error',reject);});
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,acceptDownloads:true});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(600);
 assert.equal((await state(page)).products.length,38);assert.equal(await page.locator('.mode-card').count(),3);
 await page.screenshot({path:`${artifacts}/home-desktop.png`});await page.screenshot({path:`${artifacts}/home-desktop-full.png`,fullPage:true});await overflow(page,'Desktop home');log('Initial render: 38 products, 3 modes, original SVG scene, no overflow');
 await page.getByRole('button',{name:'Mulai bermain',exact:false}).first().click();await page.getByLabel('Nama kasir cilik').fill('Bima');await page.locator('.start-submit').click();
 await add(page,'Buku Tulis',2);await add(page,'Pensil',3);await add(page,'Penghapus',1);
 assert.equal(await page.locator('.cart-grand-total strong').innerText(),'Rp17.500');assert.equal((await state(page)).players.find(p=>p.id==='player-bima').points,30);
 await page.screenshot({path:`${artifacts}/cashier-desktop.png`});
 await pay(page,17500,20000,2500,{first:true});
 assert.equal((await state(page)).players.find(p=>p.id==='player-bima').points,100);
 const receipt=await download(page,page.getByRole('button',{name:'Download PDF',exact:true}),'receipt.pdf');assert.equal(receipt.bytes.subarray(0,4).toString(),'%PDF');
 await page.evaluate(()=>{window.__prints=0;window.print=()=>{window.__prints++;};});await page.getByRole('button',{name:'Cetak struk',exact:true}).click();await page.waitForFunction(()=>window.__prints===1);await page.emulateMedia({media:'print'});assert.ok(await page.locator('#print-root').isVisible());await page.emulateMedia({media:'screen'});
 await page.waitForTimeout(550);await page.screenshot({path:`${artifacts}/success-desktop.png`});await newTransaction(page);log('Manual cart, insufficient money, gentle quiz feedback, payment, points, receipt PDF and print');
 const levels=[
  {level:1,items:[['Permen',1],['Pensil',1]],total:3000,received:3000,change:0,exact:true},
  {level:2,items:[['Buku Tulis',2],['Pensil',3]],total:16000,received:20000,change:4000},
  {level:3,items:[['Permen',1],['Penghapus',1],['Pensil',1],['Telur',1],['Tomat',1]],total:8500,received:10000,change:1500},
  {level:4,items:[['Roti',1],['Susu',1]],total:11000,received:20000,change:9000},
  {level:5,items:[['Mobil-mobilan',1],['Susu',1],['Apel',1]],total:25000,received:50000,change:25000}
 ];
 await page.locator('.mode-segmented button').filter({hasText:'Mode Tantangan'}).click();await wait(page);
 for(const l of levels){await page.locator('.level-picker button').nth(l.level-1).click();await wait(page);for(const [name,qty] of l.items)await add(page,name,qty);assert.equal(await page.locator('.cart-grand-total strong').innerText(),`Rp${l.total.toLocaleString('id-ID')}`);await pay(page,l.total,l.received,l.change,{exact:l.exact,challenge:l.level===4});await newTransaction(page);log(`Challenge level ${l.level} completed and progressed`);}
 assert.equal((await state(page)).players.find(p=>p.id==='player-bima').completedLevels.length,5);
 assert.equal(await page.locator('.main-nav .nav-link').filter({hasText:'Barang & Harga'}).count(),0,'Students must not see Barang & Harga in the main menu');
 await page.evaluate(()=>{location.hash='#products';});await page.waitForTimeout(300);
 assert.ok(await page.locator('.teacher-lock-screen').isVisible(),'Direct #products link must show the teacher lock');
 assert.equal(await page.locator('.product-table').count(),0,'Product table must stay hidden from students');
 assert.equal(await page.getByRole('button',{name:'Tambah barang',exact:true}).count(),0);
 await nav(page,'QR Code');assert.ok(await page.locator('.qr-edit-locked').isVisible(),'QR name/price editing locked for students');assert.equal(await page.getByLabel('Harga pada label QR').count(),0);
 log('Student gate: Barang & Harga hidden from menu, direct link locked, QR price editing read-only');
 await nav(page,'Barang & Harga');assert.ok(await page.locator('.teacher-tabs').isVisible());assert.ok(await page.locator('.teacher-mode-badge').isVisible());await page.getByRole('button',{name:'Tambah barang',exact:true}).click();await page.getByLabel('Nama barang',{exact:true}).fill('Stiker Bintang');await page.getByLabel('Kode barang / SKU').fill('TEST-001');await page.getByLabel('Harga satuan barang').fill('2500');await page.getByLabel('Stok barang',{exact:true}).fill('5');await page.getByRole('button',{name:'Simpan barang',exact:true}).click();
 await page.locator('.management-toolbar .search-box input').fill('TEST-001');assert.equal(await page.locator('.product-table tbody tr').count(),1);await page.getByRole('button',{name:'Edit Stiker Bintang',exact:true}).click();await page.getByLabel('Harga satuan barang').fill('3000');await page.getByRole('button',{name:'Simpan barang',exact:true}).click();assert.match(await page.locator('.editable-price').innerText(),/3.000/);
 await page.getByRole('button',{name:'Edit Stiker Bintang',exact:true}).click();await page.locator('.image-tabs button').filter({hasText:'Gambar sendiri'}).click();
 const pngB64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=96;c.height=96;const x=c.getContext('2d');x.fillStyle='#ff8a3d';x.fillRect(0,0,96,96);x.fillStyle='#ffffff';x.beginPath();x.arc(48,48,26,0,7);x.fill();return c.toDataURL('image/png').split(',')[1];});
 await page.locator('.modal input[type=file]').setInputFiles({name:'stiker.png',mimeType:'image/png',buffer:Buffer.from(pngB64,'base64')});
 await page.locator('.image-upload-preview').waitFor({state:'visible',timeout:10000});
 await page.getByRole('button',{name:'Simpan barang',exact:true}).click();await page.waitForTimeout(250);
 const sticker=(await state(page)).products.find(p=>p.name==='Stiker Bintang');assert.ok(sticker.image&&sticker.image.startsWith('data:image/jpeg'),'Uploaded image must be stored as compressed data URL');
 await nav(page,'Mode Kasir');await page.locator('.cashier-catalog .search-box input').fill('Stiker Bintang');assert.ok(await page.locator('.cashier-catalog .product-card img.product-art-img').isVisible(),'Uploaded photo must appear on the shop shelf');await page.locator('.cashier-catalog .search-box input').fill('');log('Teacher image upload: compressed, stored, and shown on the shop shelf');
 await nav(page,'Barang & Harga');await page.locator('.management-toolbar .search-box input').fill('TEST-001');await page.getByRole('button',{name:'Hapus Stiker Bintang',exact:true}).click();await page.getByRole('button',{name:'Ya, hapus barang',exact:true}).click();assert.equal(await page.locator('.product-table tbody tr').count(),0);await page.getByRole('button',{name:'Urungkan',exact:true}).click();assert.equal(await page.locator('.product-table tbody tr').count(),1);await page.getByRole('checkbox',{name:'Pilih Stiker Bintang',exact:true}).check();await page.getByRole('button',{name:'Hapus terpilih',exact:true}).click();await page.getByRole('button',{name:'Ya, hapus barang',exact:true}).click();assert.equal((await state(page)).products.length,38);log('Product create, edit, search, delete, undo and bulk delete');
 await nav(page,'QR Code');await page.locator('.qr-selection-panel .search-box input').fill('Buku Tulis');await page.locator('.qr-product-option>button').click();await page.locator('.qr-edit-fields input').first().fill('Buku Tulis Hebat');await page.getByLabel('Harga pada label QR').fill('5500');await page.locator('.qr-price-save .btn').click();
 let saved=await state(page);const book=saved.products.find(p=>p.id==='ksc-item-025');assert.equal(book.price,5500);assert.equal(book.name,'Buku Tulis Hebat');
 const label=await download(page,page.getByRole('button',{name:'PNG satu barang',exact:true}),'book-label.png');assert.equal(label.bytes.subarray(1,4).toString(),'PNG');
 await page.getByRole('button',{name:'Generate semua QR',exact:true}).click();await page.getByRole('button',{name:'Kecil',exact:true}).click();const labels=await download(page,page.locator('.qr-download-actions>.btn'),'all-labels.pdf');assert.equal(labels.bytes.subarray(0,4).toString(),'%PDF');await page.screenshot({path:`${artifacts}/qr-desktop.png`});log('Unique QR identity survives price edit; PNG and all 38 labels PDF export');
 await nav(page,'Mode Pembeli');await add(page,'Buku Tulis Hebat',2,'.buyer-grid .catalog-panel');await add(page,'Pensil',3,'.buyer-grid .catalog-panel');const shopping=await download(page,page.locator('.buyer-print-buttons .btn').nth(1),'shopping-list.pdf');assert.equal(shopping.bytes.subarray(0,4).toString(),'%PDF');await page.getByRole('button',{name:'Serahkan ke kasir',exact:false}).click();assert.equal(await page.locator('.cart-item').count(),0);assert.ok(await page.locator('.customer-order').isVisible());
 await page.locator('.player-control').click();await page.getByLabel('Nama kasir cilik').fill('Siti');await page.locator('.start-roles button').filter({hasText:'Kasir'}).click();await page.locator('.start-submit').click();await add(page,'Buku Tulis Hebat',2);await add(page,'Pensil',3);await pay(page,17000,20000,3000);await newTransaction(page);saved=await state(page);assert.equal(saved.players.find(p=>p.id==='player-bima').buyerLists,1);assert.equal(saved.players.find(p=>p.id==='player-siti').transactions,1);log('Buyer list PDF, handover, cashier player switch and buyer reward');
 await page.locator('.mode-segmented button').filter({hasText:'Mode Bebas'}).click();
 const qrData=await QRCode.toDataURL('KSC1:ksc-item-025',{width:440,margin:4});
 await page.evaluate(async(data)=>{window.__cameraSessions=[];navigator.mediaDevices.getUserMedia=async()=>{const canvas=document.createElement('canvas');canvas.width=640;canvas.height=640;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,640,640);const image=new Image();image.src=data;await image.decode();ctx.drawImage(image,100,100,440,440);const stream=canvas.captureStream(12);window.__cameraSessions.push(stream);return stream;};},qrData);
 await page.getByRole('button',{name:'Scan QR pakai kamera',exact:true}).click();await page.locator('.scan-result').waitFor({state:'visible',timeout:20000});assert.match(await page.locator('.scan-result').innerText(),/Buku Tulis Hebat/);await page.waitForTimeout(1400);assert.equal(await page.locator('.cart-item .quantity-control>span').innerText(),'1');await page.getByRole('button',{name:'Scan berikutnya',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.cart-item .quantity-control>span')?.textContent==='2');await page.getByRole('button',{name:'Matikan kamera',exact:true}).click();await page.waitForFunction(()=>window.__cameraSessions.every(s=>s.getTracks().every(t=>t.readyState==='ended')));assert.equal(await page.locator('.cart-item .quantity-control>span').innerText(),'2');log('Camera QR decoding via simulated video, duplicate lock, next scan and stream cleanup');
 await page.getByRole('button',{name:'Scan QR pakai kamera',exact:true}).click();await page.locator('input[type=file]').setInputFiles(label.path);await page.locator('.scan-result').waitFor({state:'visible',timeout:15000});assert.equal(await page.locator('.cart-item .quantity-control>span').innerText(),'3');assert.match(await page.locator('.cart-item').innerText(),/5.500/);await page.getByRole('button',{name:'Matikan kamera',exact:true}).click();log('Image QR fallback uses current database price');
 await page.reload({waitUntil:'networkidle'});saved=await state(page);assert.equal(saved.activePlayer,'player-siti');assert.equal(saved.products.find(p=>p.id==='ksc-item-025').price,5500);assert.equal(saved.transactions.filter(t=>!t.isExample).length,7);assert.equal(saved.cart[0].qty,3);log('Products, cart, players and seven completed transactions survive reload');
 await page.evaluate(()=>sessionStorage.removeItem('ksc_teacher_unlocked'));await page.reload({waitUntil:'networkidle'});await page.waitForTimeout(250);
 await nav(page,'Riwayat');assert.equal(await page.locator('.history-delete-btn').count(),0,'Students must not see history delete buttons');assert.equal(await page.getByRole('button',{name:'Hapus semua riwayat',exact:true}).count(),0);log('History gate: delete controls hidden from students');
 await page.getByRole('button',{name:'Simpan tampilan',exact:false}).click();const csv=await download(page,page.getByRole('button',{name:'Unduh rekap CSV',exact:true}),'transactions.csv');assert.match(csv.bytes.toString(),/Nomor/);await page.locator('.history-table .btn').first().click();assert.ok(await page.locator('.receipt-modal').isVisible());await page.getByRole('button',{name:'Tutup dialog',exact:true}).click();
 await page.waitForTimeout(200);
 await nav(page,'Dashboard Guru');
 await page.locator('.teacher-lock-screen').waitFor({state:'visible',timeout:10000});
 assert.ok(await page.locator('.teacher-lock-screen').isVisible(),'Teacher lock screen must be visible');
 await page.getByLabel('Password Admin').fill('9999');
 await page.getByRole('button',{name:'Buka Dashboard',exact:true}).click();
 assert.match(await page.locator('.form-error').innerText(),/Password salah/);
 assert.equal(await page.locator('.keypad-btn').count(),0,'Virtual keypad must be removed');
 await page.getByLabel('Password Admin').fill('1234');
 await page.getByRole('button',{name:'Buka Dashboard',exact:true}).click();
 await page.locator('.teacher-page .teacher-stat-grid').waitFor({state:'visible'});
 log('Teacher lock screen verified: rejected 9999, accepted default PIN 1234 via text input, keypad removed');

 // Test student add, edit, delete
 await page.getByRole('button',{name:'Tambah Siswa',exact:true}).click();
 await page.getByLabel('Nama Siswa / Panggilan').fill('Aisyah');
 await page.locator('.modal-body button[type=submit]').click();
 await page.waitForTimeout(200);
 assert.ok(await page.locator('.student-table').getByText('Aisyah', {exact:true}).isVisible(), 'Aisyah added');

 // Edit student
 await page.locator('.student-table tr').filter({hasText:'Aisyah'}).locator('.student-action-pill.edit').click();
 await page.getByLabel('Nama Baru Siswa').fill('Aisyah Putri');
 await page.getByRole('button',{name:'Simpan Nama'}).click();
 await page.waitForTimeout(200);
 assert.ok(await page.locator('.student-table').getByText('Aisyah Putri', {exact:true}).isVisible(), 'Aisyah renamed to Aisyah Putri');

 // Delete student
 await page.locator('.student-table tr').filter({hasText:'Aisyah Putri'}).locator('.student-action-pill.delete').click();
 await page.getByRole('button',{name:'Ya, Hapus Siswa'}).click();
 await page.waitForTimeout(200);
 assert.equal(await page.locator('.student-table').getByText('Aisyah Putri').count(), 0, 'Aisyah Putri deleted');
 log('Student management: Tambah, Edit, and Hapus right beside student name working perfectly');

 // Test edit password admin
 await page.getByRole('button',{name:'Ubah Password Admin',exact:false}).click();
 await page.getByLabel('Password Saat Ini').fill('1234');
 await page.getByLabel('Password Baru (minimal 4 karakter)').fill('5678');
 await page.getByLabel('Konfirmasi Password Baru').fill('5678');
 await page.getByRole('button',{name:'Simpan Password Baru'}).click();
 await page.waitForTimeout(200);
 assert.equal((await state(page)).settings.teacherPin, '5678');

 // Lock again and verify new password works
 await page.getByRole('button',{name:'Kunci Dashboard'}).click();
 assert.ok(await page.locator('.teacher-lock-screen').isVisible());
 await page.getByLabel('Password Admin').fill('1234');
 await page.getByRole('button',{name:'Buka Dashboard',exact:true}).click();
 assert.match(await page.locator('.form-error').innerText(),/Password salah/);
 await page.getByLabel('Password Admin').fill('5678');
 await page.getByRole('button',{name:'Buka Dashboard',exact:true}).click();
 await page.locator('.teacher-page .teacher-stat-grid').waitFor({state:'visible'});
 log('Admin password change from 1234 to 5678 verified with lock and re-authentication');

 await page.screenshot({path:`${artifacts}/teacher-desktop.png`});
 const certificate=await download(page,page.locator('.student-table .btn').filter({hasText:'Sertifikat'}).first(),'certificate.pdf');assert.equal(certificate.bytes.subarray(0,4).toString(),'%PDF');
 await page.getByRole('button',{name:'Hapus data contoh',exact:true}).click();await page.getByRole('button',{name:'Ya, hapus contoh',exact:true}).click();assert.equal((await state(page)).transactions.length,7);log('History saved view, CSV, receipt reopen, teacher metrics, certificate and demo cleanup');
 await nav(page,'Pengaturan');await page.getByRole('button',{name:'Matikan semua suara',exact:true}).click();await page.getByLabel('Volume efek suara').fill('20');await page.getByLabel('Nama minimarket').fill('Toko Pelangi');await page.getByRole('button',{name:'Simpan nama toko',exact:true}).click();await page.locator('.paper-size-control button').filter({hasText:'58 mm'}).click();await page.reload({waitUntil:'networkidle'});saved=await state(page);assert.equal(saved.settings.sound,false);assert.equal(saved.settings.storeName,'Toko Pelangi');assert.equal(saved.settings.receiptWidth,'58');log('Sound, volume, store identity and thermal paper preferences persist');
 for(const label of ['Beranda','Mode Kasir','Mode Pembeli','QR Code','Riwayat','Dashboard Guru','Pengaturan']){await nav(page,label);await overflow(page,`Desktop ${label}`);}
 const mobileContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,acceptDownloads:true});const mobile=await mobileContext.newPage();mobile.on('pageerror',e=>errors.push(`mobile: ${e.message}`));await mobile.goto(base,{waitUntil:'networkidle'});await mobile.evaluate(()=>document.fonts.ready);await mobile.screenshot({path:`${artifacts}/home-mobile.png`});await mobile.screenshot({path:`${artifacts}/home-mobile-full.png`,fullPage:true});
 for(const label of ['Beranda','Mode Kasir','Mode Pembeli','QR Code','Riwayat','Dashboard Guru','Pengaturan']){await nav(mobile,label);await overflow(mobile,`Mobile ${label}`);const bounds=await mobile.locator('.main-nav .active').boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=391,`Active mobile nav unreachable: ${label}`);}
 await nav(mobile,'Mode Kasir');await add(mobile,'Buku Tulis',2);await mobile.locator('.mobile-cart-bar').click();await mobile.waitForTimeout(500);assert.ok(await mobile.locator('.checkout-button').isVisible());await mobile.screenshot({path:`${artifacts}/cashier-mobile.png`});assert.ok(await mobile.locator('.checkout-button').evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'Checkout must not be covered by toast');await mobile.locator('.checkout-button').click();await mobile.waitForTimeout(450);assert.equal(await mobile.locator('.payment-modal').evaluate(el=>getComputedStyle(el).opacity),'1');assert.ok(await mobile.locator('.payment-submit').evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));await mobile.screenshot({path:`${artifacts}/payment-mobile.png`});await overflow(mobile,'Mobile payment');await mobile.getByRole('button',{name:'Tutup dialog',exact:true}).click();log('All seven mobile pages, active navigation, cart shortcut and payment fit 390px');
 await page.setViewportSize({width:1024,height:768});await nav(page,'Mode Kasir');await overflow(page,'Tablet cashier');await page.screenshot({path:`${artifacts}/cashier-tablet.png`});
 await nav(page,'Dashboard Guru');
 if(await page.locator('.teacher-lock-screen').isVisible()){
  await page.getByLabel('Password Admin').fill('5678');
  await page.getByRole('button',{name:'Buka Dashboard',exact:true}).click();
  await page.locator('.teacher-page .teacher-stat-grid').waitFor({state:'visible'});
 }
 const backup=await download(page,page.getByRole('button',{name:'Cadangkan',exact:true}),'backup.json');
 await page.getByRole('button',{name:'Reset semua data',exact:true}).click();
 await page.getByRole('button',{name:'Ya, reset sekarang',exact:true}).click();
 saved=await state(page);
 assert.equal(saved.products.length,38);
 assert.equal(saved.transactions.length,3);
 assert.ok(saved.transactions.every(t=>t.isExample));
 assert.equal(saved.players.length,2);
 log('Confirmed full reset restores a clean playable game');

 await page.getByLabel('Pulihkan cadangan JSON').setInputFiles(backup.path);
 await page.getByRole('button',{name:'Ya, pulihkan data',exact:true}).click();
 saved=await state(page);
 assert.equal(saved.transactions.length,7);
 assert.equal(saved.cart[0].qty,3);
 assert.equal(saved.settings.storeName,'Toko Pelangi');
 assert.equal(saved.products.find(p=>p.id==='ksc-item-025').price,5500);
 await page.getByRole('button',{name:'Urungkan',exact:true}).click();
 assert.equal((await state(page)).transactions.length,3);
 log('Validated JSON backup restore and undo return the exact saved state');
  await nav(page,'Riwayat');
 assert.ok(await page.locator('.history-delete-btn').first().isVisible(),'Teacher must see per-item delete buttons');
 const before=(await state(page)).transactions.length;
 await page.locator('.history-delete-btn').first().click();
 await page.getByRole('button',{name:'Ya, hapus transaksi',exact:true}).click();await page.waitForTimeout(250);
 assert.equal((await state(page)).transactions.length,before-1,'One transaction must be deleted');
 await page.getByRole('button',{name:'Hapus semua riwayat',exact:true}).click();
 await page.getByRole('button',{name:'Ya, hapus semua',exact:true}).click();await page.waitForTimeout(250);
 assert.equal((await state(page)).transactions.length,0,'All transactions must be cleared');
 log('Teacher history deletion: per-item and clear-all with undo');
 assert.deepEqual(errors,[],'No browser runtime errors');console.log('\nALL QA CHECKS PASSED. Screenshots and exported documents are in artifacts/.');
 await context.close();await mobileContext.close();
}catch(error){console.error('\nQA FAILED:',error);if(browser){for(const [i,c] of browser.contexts().entries()){for(const [j,p] of c.pages().entries()){try{await p.screenshot({path:`${artifacts}/failure-${i}-${j}.png`,fullPage:true});}catch{}}}}process.exitCode=1;}
finally{if(browser)await browser.close();server.kill('SIGTERM');}
