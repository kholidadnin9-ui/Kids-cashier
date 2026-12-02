import { renderToStaticMarkup } from 'react-dom/server';
import QRCode from 'qrcode';
import { ProductArt } from './Illustrations';
import { QRLabel } from './ui';
import { cartItems, dateLabel, plainMoney, qrValue, rupiah, type CartItem, type LabelSize, type Player, type Product, type Transaction } from './game';
import { loadImage } from './image';
export type PrintData = { kind: 'receipt'; transaction: Transaction; width: '58' | '80' | 'A4'; storeName: string } | { kind: 'shopping'; items: CartItem[]; buyer: string; storeName: string } | { kind: 'prices'; products: Product[]; storeName: string } | { kind: 'labels'; products: Product[]; size: LabelSize; storeName: string };
const creator = 'Created by: Widodo Guru SD';
export function ReceiptPaper({ transaction: t }: { transaction: Transaction }) { return <article className="receipt-paper"><div className="receipt-brand">KIDS SMART CASHIER</div><div className="receipt-creator">{creator}</div><h3>STRUK PEMBELIAN</h3><div className="receipt-meta"><div>No. <span>{t.number}</span></div><div>Tanggal <span>{new Date(t.date).toLocaleDateString('id-ID')}</span></div><div>Waktu <span>{new Date(t.date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span></div><div>Nama Kasir <span>{t.player}</span></div></div><div className="receipt-rule"/>{t.items.map((i,n) => <div className="receipt-item" key={`${i.productId}-${n}`}><strong>{i.name}</strong><div><span>{i.qty} x {plainMoney(i.price)}</span><span>{plainMoney(i.price * i.qty)}</span></div></div>)}<div className="receipt-rule"/><div className="receipt-sum"><span>Subtotal</span><b>{rupiah(t.total)}</b></div><div className="receipt-sum receipt-total"><span>TOTAL BELANJA</span><b>{rupiah(t.total)}</b></div><div className="receipt-sum"><span>Uang diterima</span><span>{rupiah(t.received)}</span></div><div className="receipt-sum"><span>Uang kembalian</span><b>{rupiah(t.change)}</b></div><div className="receipt-rule"/><div className="receipt-thanks">TERIMA KASIH<br/>SELAMAT BERBELANJA!</div><p className="receipt-footnote">Belanja kecil, belajar jadi hebat.<br/>{t.isExample ? 'CONTOH TRANSAKSI • BUKAN BUKTI BAYAR' : 'Simulasi edukasi • Bukan alat pembayaran'}</p><div className="receipt-barcode" aria-hidden="true"/><small className="receipt-id">{t.id.slice(0, 16)}</small></article>; }
export function ShoppingPaper({ items, buyer }: { items: CartItem[]; buyer: string }) {
 const total = items.reduce((s, i) => s + i.price * i.qty, 0);
 return (
  <article className="shopping-paper">
   <header className="shopping-paper-header">
    <div className="shopping-brand">KIDS SMART CASHIER</div>
    <p className="shopping-creator">{creator}</p>
    <h2>DAFTAR BELANJA PEMBELI</h2>
    <span className="shopping-grade-tag">Catatan Belanja Siswa Kelas 2 SD</span>
   </header>
   <div className="shopping-meta">
    <div className="meta-card">
     <span className="meta-label">Nama Pembeli:</span>
     <b className="meta-value">{buyer || '________________'}</b>
    </div>
    <div className="meta-card">
     <span className="meta-label">Tanggal:</span>
     <b className="meta-value">{dateLabel(new Date().toISOString())}</b>
    </div>
   </div>
   <table className="shopping-table">
    <thead>
     <tr>
      <th style={{ width: '48px', textAlign: 'center' }}>No</th>
      <th>Nama Barang</th>
      <th style={{ width: '85px', textAlign: 'center' }}>Jumlah</th>
      <th style={{ width: '135px', textAlign: 'right' }}>Harga Satuan</th>
      <th style={{ width: '145px', textAlign: 'right' }}>Subtotal</th>
     </tr>
    </thead>
    <tbody>
     {items.map((i, n) => (
      <tr key={i.productId}>
       <td className="no-cell">{n + 1}</td>
       <td className="name-cell">
        <div className="item-with-art">
         <span className="item-thumb" style={{ background: i.color }}>
          <ProductArt product={i} />
         </span>
         <span className="item-name-text">{i.name}</span>
        </div>
       </td>
       <td className="qty-cell">
        <span className="qty-pill">{i.qty}</span>
       </td>
       <td className="price-cell">{rupiah(i.price)}</td>
       <td className="subtotal-cell">
        <strong>{rupiah(i.price * i.qty)}</strong>
       </td>
      </tr>
     ))}
    </tbody>
   </table>
   <div className="shopping-total">
    <span className="total-label">TOTAL ESTIMASI BELANJA:</span>
    <strong className="total-value">{rupiah(total)}</strong>
   </div>
   <div className="shopping-notes">
    <p>💡 <b>Catatan untuk pembeli cilik:</b> Harga resmi yang dibayarkan dihitung saat barang dipindai di meja kasir.</p>
    <footer>🎉 Belanja terencana, uang terjaga. Selamat belajar dan bermain!</footer>
   </div>
  </article>
 );
}
export function PrintDocument({ data }: { data: PrintData }) {
 const pageSize = data.kind === 'receipt' ? data.width === 'A4' ? 'A4' : `${data.width}mm 297mm` : 'A4';
 return <div id="print-root" className={`print-root print-${data.kind}`}><style>{`@media print { @page { size: ${pageSize}; margin: ${data.kind === 'receipt' && data.width !== 'A4' ? '3mm' : '12mm'}; } }`}</style>{data.kind === 'receipt' ? <div className={`print-receipt-width width-${data.width}`}><ReceiptPaper transaction={data.transaction}/></div> : data.kind === 'shopping' ? <ShoppingPaper items={data.items} buyer={data.buyer}/> : data.kind === 'prices' ? <article className="price-paper"><h2>KIDS SMART CASHIER</h2><p>{creator}</p><h3>DAFTAR HARGA • {data.storeName}</h3><p>{dateLabel(new Date().toISOString())} · {data.products.length} barang</p><table><thead><tr><th>No</th><th>SKU</th><th>Nama Barang</th><th>Kategori</th><th>Harga</th></tr></thead><tbody>{data.products.map((p,n)=><tr key={p.id}><td>{n+1}</td><td>{p.sku}</td><td>{p.name}</td><td>{p.category}</td><td>{rupiah(p.price)}</td></tr>)}</tbody></table><p>Harga dalam Rupiah. Berlaku saat daftar ini dicetak.</p></article> : <div className={`print-label-grid print-label-${data.size}`}>{data.products.map(p=><QRLabel key={p.id} product={p} size={data.size}/>)}</div>}</div>;
}
export async function printNow() {
 await document.fonts.ready;
 for (let n=0;n<50;n++) { const images = Array.from(document.querySelectorAll<HTMLImageElement>('#print-root img')); if (!images.length || images.every(i=>i.complete && i.naturalWidth > 0)) break; await new Promise(r=>setTimeout(r,100)); }
 await new Promise<void>(r=>requestAnimationFrame(()=>r())); window.print();
}
function saveBlob(blob: Blob, name: string) { const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),2000); }
async function pdfModule() { return (await import('jspdf')).jsPDF; }
export async function exportReceiptPDF(t: Transaction, width: '58' | '80' | 'A4') {
 const JsPDF = await pdfModule(), w = width === 'A4' ? 210 : Number(width), margin = width === '58' ? 4 : 6, left = width === 'A4' ? 45 : margin, content = width === 'A4' ? 120 : w-margin*2;
 const probe = new JsPDF({unit:'mm',format:[w,300]}); probe.setFont('courier','normal'); probe.setFontSize(width==='58'?8:9);
 const itemLines = t.items.map(i=>({name:probe.splitTextToSize(i.name,content) as string[],i}));
 const h = width === 'A4' ? 297 : Math.max(170,124+itemLines.reduce((s,l)=>s+l.name.length*3.6+5.2,0));
 const doc = new JsPDF({unit:'mm',format:[w,h],compress:true}); let y=12;
 const text = (value: string, align: 'left'|'center'|'right'='left', bold=false, size=width==='58'?8:9) => { doc.setFont('courier',bold?'bold':'normal'); doc.setFontSize(size); doc.text(value,align==='center'?w/2:align==='right'?w-left:left,y,{align}); };
 text('KIDS SMART CASHIER','center',true,11); y+=5; text(creator,'center',false,7); y+=8; text('STRUK PEMBELIAN','center',true); y+=8;
 text(`No: ${t.number}`, 'left',false,7); y+=4.5; text(`Tanggal: ${new Date(t.date).toLocaleDateString('id-ID')} ${new Date(t.date).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}`,'left',false,7); y+=4.5; text(`Nama Kasir: ${t.player}`); y+=5; doc.line(left,y,w-left,y); y+=6;
 itemLines.forEach(({name,i})=>{ name.forEach(line=>{text(line);y+=3.6;}); text(`${i.qty} x ${plainMoney(i.price)}`); text(plainMoney(i.qty*i.price),'right'); y+=5.2; });
 doc.line(left,y,w-left,y); y+=6; text('Subtotal');text(rupiah(t.total),'right');y+=6; text('TOTAL BELANJA','left',true);text(rupiah(t.total),'right',true);y+=6; text('Uang diterima');text(rupiah(t.received),'right');y+=6; text('Uang kembalian','left',true);text(rupiah(t.change),'right',true);y+=6;doc.line(left,y,w-left,y);y+=8;text('TERIMA KASIH','center',true);y+=5;text('SELAMAT BERBELANJA!','center',true);y+=7;text('Simulasi edukasi - Bukan alat pembayaran','center',false,6.5);if(t.isExample){y+=4;text('CONTOH TRANSAKSI','center',false,7);}
 doc.save(`struk-${t.number}.pdf`);
}
export async function exportShoppingPDF(items: CartItem[], buyer: string) {
 const JsPDF = await pdfModule(), doc = new JsPDF({ unit: 'mm', format: 'a4' });
 let y = 24;
 doc.setFont('helvetica', 'bold');
 doc.setFontSize(22);
 doc.setTextColor('#24465b');
 doc.text('KIDS SMART CASHIER', 105, y, { align: 'center' });
 y += 7;
 doc.setFont('helvetica', 'normal');
 doc.setFontSize(10.5);
 doc.setTextColor('#5d7685');
 doc.text(creator, 105, y, { align: 'center' });
 y += 14;
 doc.setFontSize(18);
 doc.setFont('helvetica', 'bold');
 doc.setTextColor('#234458');
 doc.text('DAFTAR BELANJA PEMBELI', 105, y, { align: 'center' });
 y += 13;
 doc.setFontSize(13);
 doc.setFont('helvetica', 'bold');
 doc.setTextColor('#2c4d60');
 doc.text(`Nama pembeli : ${buyer || '________________'}`, 15, y);
 y += 7;
 doc.setFont('helvetica', 'normal');
 doc.setFontSize(11);
 doc.text(`Tanggal      : ${dateLabel(new Date().toISOString())}`, 15, y);
 y += 11;
 const xs = [15, 29, 105, 126, 155, 195];
 doc.setFillColor('#dcefe6');
 doc.rect(14, y - 6, 182, 11, 'F');
 doc.setFont('helvetica', 'bold');
 doc.setFontSize(11.5);
 doc.setTextColor('#1d4052');
 ['No', 'Nama Barang', 'Jumlah', 'Harga', 'Subtotal'].forEach((s, i) => doc.text(s, xs[i], y, { align: i > 1 ? 'right' : 'left' }));
 y += 11;
 doc.setFont('helvetica', 'normal');
 doc.setFontSize(11.5);
 doc.setTextColor('#2b4959');
 items.forEach((i, n) => {
  const names = doc.splitTextToSize(i.name, 68) as string[];
  const height = Math.max(12, names.length * 6 + 4);
  if (y + height > 270) {
   doc.addPage();
   y = 22;
  }
  if (n % 2 === 0) {
   doc.setFillColor('#f4f9f6');
   doc.rect(14, y - 6, 182, height, 'F');
  }
  doc.setFont('helvetica', 'bold');
  doc.text(String(n + 1), xs[0], y);
  doc.text(names, xs[1], y);
  doc.text(String(i.qty), xs[2], y, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(rupiah(i.price), xs[3], y, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.text(rupiah(i.price * i.qty), xs[4], y, { align: 'right' });
  y += height;
 });
 y += 5;
 doc.setFillColor('#fef6e4');
 doc.rect(14, y - 5, 182, 14, 'F');
 doc.setFont('helvetica', 'bold');
 doc.setFontSize(14);
 doc.setTextColor('#b86a24');
 doc.text('TOTAL ESTIMASI BELANJA:', 20, y + 4);
 doc.text(rupiah(items.reduce((s, i) => s + i.price * i.qty, 0)), 192, y + 4, { align: 'right' });
 y += 20;
 doc.setFont('helvetica', 'normal');
 doc.setFontSize(11);
 doc.setTextColor('#6a828e');
 doc.text('Catatan: Harga yang berlaku adalah harga saat kasir memindai barang.', 15, y);
 y += 7;
 doc.text('Belanja terencana, uang terjaga. Selamat belajar jadi anak hebat!', 15, y);
 doc.save('daftar-belanja-pembeli.pdf');
}
export async function exportPricePDF(products: Product[]) {
 const JsPDF=await pdfModule(),doc=new JsPDF();let y=22;doc.setTextColor('#24465b');doc.setFont('helvetica','bold');doc.setFontSize(20);doc.text('DAFTAR HARGA BARANG',105,y,{align:'center'});y+=8;doc.setFontSize(10);doc.setFont('helvetica','normal');doc.text(`KIDS SMART CASHIER | ${creator}`,105,y,{align:'center'});y+=7;doc.text(`${dateLabel(new Date().toISOString())} | ${products.length} barang | Harga dalam Rupiah`,105,y,{align:'center'});y+=13;
 const header=()=>{doc.setFillColor('#deefe9');doc.rect(14,y-5,182,9,'F');doc.setFont('helvetica','bold');doc.setFontSize(9);['SKU','Nama Barang','Kategori','Harga'].forEach((s,i)=>doc.text(s,[17,47,124,192][i],y,{align:i===3?'right':'left'}));y+=9;doc.setFont('helvetica','normal');};header();
 products.forEach((p,n)=>{const names=doc.splitTextToSize(p.name,72) as string[];const height=Math.max(9,names.length*4+4);if(y+height>278){doc.addPage();y=20;header();}if(n%2===0){doc.setFillColor('#f4f7f9');doc.rect(14,y-5,182,height,'F');}doc.text(p.sku,17,y);doc.text(names,47,y);doc.text(doc.splitTextToSize(p.category,35),124,y);doc.text(rupiah(p.price),192,y,{align:'right'});y+=height;});doc.save('daftar-harga-kids-smart-cashier.pdf');
}
export const LABEL_DIMENSIONS: Record<LabelSize,[number,number,number]>={small:[58,42,3],medium:[86,62,2],large:[180,125,1]};
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
 const scale = Math.max(w / img.width, h / img.height);
 const dw = img.width * scale, dh = img.height * scale;
 ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
export async function labelCanvas(p: Product) {
 const qr=await QRCode.toDataURL(qrValue(p),{width:500,margin:4,errorCorrectionLevel:'M',color:{dark:'#193e50',light:'#ffffff'}});
 const markup=renderToStaticMarkup(<ProductArt product={{ ...p, image: undefined }}/>).replace('<svg ','<svg width="300" height="300" ');
 const [qrImage,art]=await Promise.all([loadImage(qr),p.image?loadImage(p.image):loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`)]);
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=650;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas tidak tersedia.');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,900,650);ctx.fillStyle='#e3f3ed';ctx.fillRect(0,0,900,95);ctx.fillStyle='#24465b';ctx.textAlign='center';ctx.font='bold 33px sans-serif';ctx.fillText('KIDS SMART CASHIER',450,60);drawCover(ctx,art,65,150,310,310);ctx.drawImage(qrImage,475,125,360,360);ctx.font='bold 22px sans-serif';ctx.fillStyle='#728897';ctx.fillText(p.sku,220,482);ctx.fillStyle='#24465b';let size=40;ctx.font=`bold ${size}px sans-serif`;while(ctx.measureText(p.name).width>800&&size>20){size-=2;ctx.font=`bold ${size}px sans-serif`;}ctx.fillText(p.name,450,535);ctx.fillStyle='#d47d31';ctx.font='bold 50px sans-serif';ctx.fillText(rupiah(p.price),450,601);ctx.fillStyle='#728897';ctx.font='16px sans-serif';ctx.fillText('Scan aku, yuk! • Harga selalu terbaru',450,632);return canvas;
}
export async function exportLabelPNG(p: Product) { const canvas=await labelCanvas(p);const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG belum dapat dibuat.')),'image/png'));saveBlob(blob,`label-${p.sku}.png`); }
export async function exportLabelsPDF(products: Product[],size: LabelSize,onProgress?: (n:number)=>void) {
 if(!products.length)throw new Error('Pilih setidaknya satu barang.');const JsPDF=await pdfModule(),doc=new JsPDF({unit:'mm',format:'a4',compress:true}),[w,h,cols]=LABEL_DIMENSIONS[size],gap=5,left=(210-cols*w-(cols-1)*gap)/2,top=12;let col=0,row=0;
 for(let n=0;n<products.length;n++){if(n>0&&col===0&&row===0)doc.addPage();const canvas=await labelCanvas(products[n]);doc.setDrawColor('#d3dedf');doc.setLineWidth(.2);const x=left+col*(w+gap),y=top+row*(h+gap);doc.addImage(canvas.toDataURL('image/png'),'PNG',x,y,w,h,undefined,'FAST');doc.roundedRect(x,y,w,h,1,1,'S');col++;if(col>=cols){col=0;row++;}if(row*(h+gap)+h>278){row=0;col=0;}onProgress?.(n+1);await new Promise(r=>setTimeout(r,0));}doc.save(`qr-${products.length}-barang-${size}.pdf`);
}
export async function exportCertificatePDF(player: Player) {
 const JsPDF=await pdfModule(),doc=new JsPDF({orientation:'landscape',unit:'mm',format:'a4'});doc.setFillColor('#edf7f3');doc.rect(0,0,297,210,'F');doc.setFillColor('#ffc965');doc.rect(0,0,297,9,'F');doc.setDrawColor('#78b7a4');doc.setLineWidth(1);doc.roundedRect(12,14,273,182,5,5,'S');doc.setTextColor('#284d60');doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text('KIDS SMART CASHIER',148.5,35,{align:'center'});doc.setFontSize(9);doc.setFont('helvetica','normal');doc.text(creator,148.5,43,{align:'center'});doc.setFontSize(30);doc.setFont('helvetica','bold');doc.text('SERTIFIKAT KASIR CERDAS',148.5,67,{align:'center'});doc.setFontSize(13);doc.setFont('helvetica','normal');doc.text('Dengan bangga diberikan kepada',148.5,85,{align:'center'});doc.setFont('helvetica','bold');doc.setFontSize(36);doc.text(player.name,148.5,106,{align:'center'});doc.setFontSize(12);doc.setFont('helvetica','normal');doc.text('Sudah berani berbelanja, berhitung, dan menjadi kasir hebat!',148.5,123,{align:'center'});doc.setFillColor('#ffdf89');doc.circle(148.5,148,15,'F');doc.setTextColor('#92702d');doc.setFontSize(19);doc.setFont('helvetica','bold');doc.text(String(player.stars),148.5,150,{align:'center'});doc.setFontSize(7);doc.text('BINTANG',148.5,156,{align:'center'});doc.setTextColor('#284d60');doc.setFontSize(11);doc.text(`${player.points} poin  • ${player.transactions} transaksi  • ${player.completedLevels.length} level selesai`,148.5,175,{align:'center'});doc.setFontSize(9);doc.setFont('helvetica','normal');doc.text(`Widodo Guru SD  |  ${dateLabel(new Date().toISOString())}`,148.5,185,{align:'center'});doc.save(`sertifikat-${player.name.replace(/[^a-zA-Z0-9]/g,'-')}.pdf`);
}
export function exportTransactionsCSV(transactions: Transaction[]) { const escape=(value: string|number)=>{let s=String(value);if(typeof value==='string'&&/^[=+@-]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`;};const rows=[['Nomor','Tanggal','Pemain','Mode','Produk','Total','Dibayar','Kembalian','Total benar','Kembalian benar','Contoh'],...transactions.map(t=>[t.number,new Date(t.date).toLocaleString('id-ID'),t.player,t.mode,t.items.map(i=>`${i.name} x${i.qty}`).join('; '),t.total,t.received,t.change,t.totalCorrect?'Ya':'Belum latihan',t.changeCorrect?'Ya':'Belum latihan',t.isExample?'Ya':'Tidak'])];saveBlob(new Blob(['\uFEFF'+rows.map(r=>r.map(escape).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'riwayat-kids-smart-cashier.csv'); }
export function shoppingItemsFromOrder(order: {items:{productId:string;qty:number}[]},products:Product[]) { return cartItems(order.items,products); }
