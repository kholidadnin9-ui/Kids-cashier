import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp, ArrowLeft, ArrowRight, Award, BarChart3, Bookmark, Check, ChevronRight, Coins, Database, Download, Edit3, Eye, EyeOff, FileDown, GraduationCap, History, Info, KeyRound, Lightbulb, Lock, LockKeyhole, Package, Plus, QrCode, ReceiptText, RotateCcw, Save, ShieldCheck, ShoppingBag, Sparkles, Star, Target, Trash2, Unlock, Upload, UserRound, Users, Volume2, Wallet } from 'lucide-react';
import type { GameAPI, Notify } from './store';
import { downloadBackup, parseBackup } from './store';
import { dateLabel, MISSIONS, MODE_NAMES, rupiah, type Game, type Page, type Player, type Transaction } from './game';
import { Button, EmptyState, Modal, PageHeading, SearchBox, Toggle } from './ui';
import { ProductArt } from './Illustrations';
import { PaperSizeControl } from './Checkout';
import { exportPricePDF, exportTransactionsCSV, printNow, type PrintData } from './documents';
import { playSound } from './sound';
function accuracy(correct:number,attempts:number) { return attempts?`${Math.round(correct/attempts*100)}%`:'Belum latihan'; }
export function HistoryPage({ api, notify, onReceipt, onPlay, canManage = false }: { api:GameAPI; notify:Notify; onReceipt:(t:Transaction)=>void; onPlay:()=>void; canManage?:boolean }) {
 const [search,setSearch]=useState(''),[player,setPlayer]=useState('all'),[mode,setMode]=useState('all'),[source,setSource]=useState('all'),[sort,setSort]=useState('newest'),[period,setPeriod]=useState('all');
 type View={player:string;mode:string;source:string;sort:string;period:string};
 const [saved,setSaved]=useState<View|null>(()=>{try{const raw=localStorage.getItem('ksc-saved-history-view');return raw?JSON.parse(raw):null;}catch{return null;}});
 const [deleting,setDeleting]=useState<Transaction|null>(null);
 const [clearingAll,setClearingAll]=useState(false);
 const filtered=useMemo(()=>api.game.transactions.filter(t=>{
  const age=Date.now()-new Date(t.date).getTime();return `${t.number} ${t.player} ${t.items.map(i=>i.name).join(' ')}`.toLowerCase().includes(search.toLowerCase())&&(player==='all'||t.playerId===player)&&(mode==='all'||t.mode===mode)&&(source==='all'||(source==='example'?t.isExample:!t.isExample))&&(period==='all'||age<(period==='today'?1:7)*86400000);
 }).sort((a,b)=>sort==='total'?b.total-a.total:sort==='oldest'?new Date(a.date).getTime()-new Date(b.date).getTime():new Date(b.date).getTime()-new Date(a.date).getTime()),[api.game.transactions,search,player,mode,source,sort,period]);
 const saveView=()=>{const view={player,mode,source,sort,period};setSaved(view);try{localStorage.setItem('ksc-saved-history-view',JSON.stringify(view));notify('Tampilan riwayat tersimpan. Filter bisa dipakai lagi nanti.');}catch{notify('Tampilan tersimpan untuk sesi ini.','info');}};
 return <div className="page-enter"><PageHeading eyebrow="RIWAYAT TRANSAKSI" title="Jejak belanja, jejak hebat." description="Setiap transaksi tersimpan. Lihat, hitung ulang, dan cetak kapan saja." action={<div className="heading-action-buttons"><Button variant="secondary" disabled={!filtered.length} onClick={()=>{exportTransactionsCSV(filtered);notify('Rekap transaksi CSV berhasil diunduh.');}}><Download size={17}/>Unduh rekap CSV</Button>{canManage&&<Button variant="danger" disabled={!api.game.transactions.length} onClick={()=>setClearingAll(true)}><Trash2 size={17}/>Hapus semua riwayat</Button>}</div>}/><div className="history-stats"><div><span className="stat-icon stat-mint"><ReceiptText size={24}/></span><span><small>Transaksi ditemukan</small><strong>{filtered.length}</strong></span></div><div><span className="stat-icon stat-yellow"><Wallet size={24}/></span><span><small>Total nilai transaksi</small><strong>{rupiah(filtered.reduce((s,t)=>s+t.total,0))}</strong></span></div><div><span className="stat-icon stat-purple"><ShoppingBag size={24}/></span><span><small>Barang terjual</small><strong>{filtered.reduce((s,t)=>s+t.items.reduce((n,i)=>n+i.qty,0),0)}<small>barang</small></strong></span></div></div><section className="management-panel"><div className="history-filters"><SearchBox value={search} onChange={setSearch} placeholder="Cari nama, nomor struk, atau barang..."/><select aria-label="Filter pemain" value={player} onChange={e=>setPlayer(e.target.value)}><option value="all">Semua pemain</option>{api.game.players.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select><select aria-label="Filter mode" value={mode} onChange={e=>setMode(e.target.value)}><option value="all">Semua mode</option>{Object.entries(MODE_NAMES).map(([m,n])=><option value={m} key={m}>{n}</option>)}</select><select aria-label="Filter waktu" value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">Semua waktu</option><option value="today">24 jam terakhir</option><option value="week">7 hari terakhir</option></select></div><div className="history-filter-bottom"><div className="segmented"><button className={source==='all'?'active':''} onClick={()=>setSource('all')}>Semua</button><button className={source==='real'?'active':''} onClick={()=>setSource('real')}>Transaksi anak</button><button className={source==='example'?'active':''} onClick={()=>setSource('example')}>Contoh</button></div><div className="sort-select"><ArrowDownUp size={16}/><select aria-label="Urutkan transaksi" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="total">Nilai tertinggi</option></select></div><button className="text-link" onClick={saveView}><Bookmark size={15}/>Simpan tampilan</button>{saved&&<button className="saved-view" onClick={()=>{setPlayer(saved.player);setMode(saved.mode);setSource(saved.source);setSort(saved.sort);setPeriod(saved.period);notify('Tampilan tersimpan diterapkan.');}}>Tampilan tersimpan</button>}</div><div className="table-scroll custom-scroll"><table className="history-table"><thead><tr><th>Transaksi</th><th>Pemain</th><th>Mode</th><th>Total</th><th>Poin</th><th>Struk</th>{canManage&&<th>Aksi</th>}</tr></thead><tbody>{filtered.map(t=><tr key={t.id}><td><strong>{dateLabel(t.date)}</strong><small>{t.number}{t.isExample&&<span className="demo-pill">Contoh</span>}</small></td><td><span className="table-player"><span>{t.player.slice(0,1).toUpperCase()}</span>{t.player}</span></td><td><span className={`mode-pill mode-pill-${t.mode}`}>{MODE_NAMES[t.mode]}</span></td><td><strong className="money-cell">{rupiah(t.total)}</strong><small>{t.items.reduce((s,i)=>s+i.qty,0)} barang</small></td><td><span className="points-cell"><Coins size={15}/>{t.points}</span></td><td><Button variant="soft" size="sm" onClick={()=>onReceipt(t)}><ReceiptText size={15}/>Lihat struk</Button></td>{canManage&&<td><button type="button" className="history-delete-btn" aria-label={`Hapus transaksi ${t.number}`} title="Hapus transaksi ini" onClick={()=>setDeleting(t)}><Trash2 size={16}/></button></td>}</tr>)}</tbody></table>{!filtered.length&&<EmptyState title="Petualanganmu akan tercatat di sini" description="Belum ada transaksi yang cocok. Selesaikan transaksi pertamamu atau ubah filter." action={<Button onClick={onPlay}>Ayo bermain<ArrowRight size={17}/></Button>}/>}</div><div className="table-footer"><History size={15}/>{filtered.length} transaksi ditampilkan<span>Data contoh ditandai “Contoh”, bukan aktivitas anak sungguhan.</span></div></section>{deleting&&<Modal title={`Hapus transaksi ${deleting.number}?`} subtitle="Transaksi ini akan dihapus dari riwayat." onClose={()=>setDeleting(null)}><div className="delete-transaction-summary"><span><strong>{dateLabel(deleting.date)}</strong><small>{deleting.number} · {deleting.player}</small></span><span><strong>{rupiah(deleting.total)}</strong><small>{deleting.items.reduce((s,i)=>s+i.qty,0)} barang</small></span></div><p className="confirm-copy">Poin dan bintang pemain tidak akan berubah. Kamu dapat mengurungkan penghapusan ini dari pemberitahuan setelahnya.</p><div className="dialog-footer"><Button variant="soft" onClick={()=>setDeleting(null)}>Batal</Button><Button variant="danger" onClick={()=>{api.deleteTransaction(deleting.id);setDeleting(null);}}><Trash2 size={16}/>Ya, hapus transaksi</Button></div></Modal>}{clearingAll&&<Modal title="Hapus seluruh riwayat transaksi?" subtitle={`${api.game.transactions.length} transaksi akan dihapus dari perangkat ini.`} onClose={()=>setClearingAll(false)}><div className="reset-warning"><Info size={25}/><p>Seluruh transaksi (termasuk data contoh) akan dihapus. Poin, bintang, dan daftar siswa tidak berubah. Kamu dapat mengurungkan penghapusan ini dari pemberitahuan setelahnya.</p></div><Button variant="soft" className="w-full" onClick={()=>{exportTransactionsCSV(api.game.transactions);notify('Rekap transaksi CSV berhasil diunduh sebelum dihapus.');}}><Download size={17}/>Unduh rekap dulu</Button><div className="dialog-footer"><Button variant="soft" onClick={()=>setClearingAll(false)}>Batal, simpan riwayat</Button><Button variant="danger" onClick={()=>{api.clearTransactions();setClearingAll(false);}}><Trash2 size={16}/>Ya, hapus semua</Button></div></Modal>}</div>;
}

export function TeacherLockScreen({ api, onUnlock, onBack, title = 'Area Khusus Guru & Admin', description = 'Halaman ini dilindungi password agar data transaksi dan pengelolaan toko tetap aman dari siswa.' }: { api: GameAPI; onUnlock: () => void; onBack: () => void; title?: string; description?: string }) {
 const [pinInput, setPinInput] = useState('');
 const [pinError, setPinError] = useState('');
 const [showPin, setShowPin] = useState(false);
 const handleUnlock = (e?: React.FormEvent) => {
  if (e) e.preventDefault();
  const currentPin = api.game.settings.teacherPin || '1234';
  if (pinInput.trim() === currentPin.trim()) { setPinError(''); onUnlock(); }
  else { setPinError('Password salah! Coba lagi (Password default: 1234).'); playSound('hint'); }
 };
 return (
  <div className="page-enter teacher-lock-screen">
   <div className="teacher-lock-card">
    <div className="lock-icon-wrap"><Lock size={38} /></div>
    <h2>{title}</h2>
    <p>{description}</p>
    <form onSubmit={handleUnlock} className="lock-form">
     <label className="field-label">
      <span>Masukkan Password / PIN Admin</span>
      <div className="password-input-wrap">
       <input type={showPin ? 'text' : 'password'} autoFocus value={pinInput} onChange={e => { setPinInput(e.target.value); setPinError(''); }} placeholder="Ketik password..." maxLength={20} aria-label="Password Admin" autoComplete="off" />
       <button type="button" onClick={() => setShowPin(!showPin)} className="eye-btn" aria-label={showPin ? 'Sembunyikan password' : 'Lihat password'}>{showPin ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </div>
     </label>
     {pinError && <p className="form-error" role="alert"><Info size={16} />{pinError}</p>}
     <div className="lock-default-note"><KeyRound size={16} /><span>Password bawaan / default: <strong>1234</strong> (dapat diubah di Dashboard Guru)</span></div>
     <div className="lock-actions">
      <Button variant="soft" type="button" onClick={onBack}><ArrowLeft size={16} /> Kembali ke Beranda</Button>
      <Button variant="primary" type="submit"><Unlock size={17} /> Buka Dashboard</Button>
     </div>
    </form>
   </div>
  </div>
 );
}
export function TeacherTabs({ page, navigate, onLock }: { page: Page; navigate: (p: Page) => void; onLock: () => void }) {
 return (
  <div className="teacher-tabs" role="tablist" aria-label="Menu guru">
   <button role="tab" aria-selected={page === 'teacher'} className={page === 'teacher' ? 'active' : ''} onClick={() => navigate('teacher')}><GraduationCap size={17} />Ringkasan Guru</button>
   <button role="tab" aria-selected={page === 'products'} className={page === 'products' ? 'active' : ''} onClick={() => navigate('products')}><Package size={17} />Barang & Harga</button>
   <span className="teacher-tabs-note"><ShieldCheck size={15} />Mode guru aktif · siswa tidak dapat mengubah barang</span>
   <button className="teacher-tabs-lock" onClick={onLock}><Lock size={15} />Kunci</button>
  </div>
 );
}
export function TeacherPage({ api, notify, navigate, setPrint, onCertificate, onLock }: { api:GameAPI; notify:Notify; navigate:(p:Page)=>void; setPrint:(d:PrintData)=>void; onCertificate:(p:Player)=>void; onLock:()=>void }) {
 const [changePinModal, setChangePinModal] = useState(false);
 const [oldPin, setOldPin] = useState('');
 const [newPin, setNewPin] = useState('');
 const [confirmPin, setConfirmPin] = useState('');
 const [changePinError, setChangePinError] = useState('');

 const [addingStudent, setAddingStudent] = useState(false);
 const [newStudentName, setNewStudentName] = useState('');
 const [addStudentError, setAddStudentError] = useState('');
 const [editingStudent, setEditingStudent] = useState<Player | null>(null);
 const [editStudentName, setEditStudentName] = useState('');
 const [editStudentError, setEditStudentError] = useState('');
 const [deletingStudent, setDeletingStudent] = useState<Player | null>(null);

 const [includeDemo, setIncludeDemo] = useState(true);
 const [reset, setReset] = useState<'all'|'progress'|'examples'|null>(null);
 const [busy, setBusy] = useState(false);
 const [restore, setRestore] = useState<Game|null>(null);
 const backupInput = useRef<HTMLInputElement>(null);
 const lockDashboard = onLock;

 const handleChangePin = (e: React.FormEvent) => {
  e.preventDefault();
  const currentPin = api.game.settings.teacherPin || '1234';
  if (oldPin.trim() !== currentPin.trim()) { setChangePinError('Password saat ini salah.'); return; }
  if (newPin.trim().length < 4) { setChangePinError('Password baru minimal 4 angka / karakter.'); return; }
  if (newPin.trim() !== confirmPin.trim()) { setChangePinError('Konfirmasi password baru tidak cocok.'); return; }
  api.setSettings({ teacherPin: newPin.trim() });
  notify('Password admin berhasil diubah!');
  playSound('coin');
  setChangePinModal(false);
  setOldPin(''); setNewPin(''); setConfirmPin(''); setChangePinError('');
 };


 const transactions = api.game.transactions.filter(t => includeDemo || !t.isExample);
 const sold = transactions.reduce((s, t) => s + t.items.reduce((n, i) => n + i.qty, 0), 0);
 const revenue = transactions.reduce((s, t) => s + t.total, 0);
 const ranking = transactions.length ? (() => {
  const map = new Map<string, { name: string; qty: number; art: Transaction['items'][number]['art'] }>();
  transactions.forEach(t => t.items.forEach(i => {
   const prev = map.get(i.productId);
   map.set(i.productId, { name: i.name, qty: (prev?.qty ?? 0) + i.qty, art: i.art });
  }));
  return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);
 })() : [];
 const totalAttempts = api.game.players.reduce((s, p) => s + p.totalAttempts, 0);
 const totalCorrect = api.game.players.reduce((s, p) => s + p.totalCorrect, 0);
 const changeAttempts = api.game.players.reduce((s, p) => s + p.changeAttempts, 0);
 const changeCorrect = api.game.players.reduce((s, p) => s + p.changeCorrect, 0);

 return (
  <div className="page-enter teacher-page">
   <TeacherTabs page="teacher" navigate={navigate} onLock={onLock} />
   <PageHeading
    eyebrow="DASHBOARD GURU / ADMIN"
    title="Ruang tumbuhnya kasir hebat."
    description="Pantau kemajuan, siapkan barang, dan dampingi setiap langkah belajar."
    action={
     <div className="teacher-action-buttons">
      <Button variant="soft" size="sm" onClick={() => setChangePinModal(true)}>
       <KeyRound size={16} /> Ubah Password Admin
      </Button>
      <Button variant="secondary" size="sm" onClick={lockDashboard}>
       <Lock size={15} /> Kunci Dashboard
      </Button>
      <Button variant="secondary" size="sm" onClick={() => { downloadBackup(api.game); notify('Cadangan data JSON berhasil diunduh.'); }}>
       <Database size={16} /> Cadangkan
      </Button>
      <Button variant="soft" size="sm" onClick={() => backupInput.current?.click()}>
       <Upload size={16} /> Pulihkan
      </Button>
      <input ref={backupInput} type="file" accept=".json,application/json" className="sr-only" aria-label="Pulihkan cadangan JSON" onChange={async e => {
       const input = e.currentTarget, file = input.files?.[0];
       if (!file) return;
       try {
        if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran cadangan maksimal 5 MB.');
        setRestore(parseBackup(await file.text()));
       } catch (error) {
        notify(error instanceof Error ? error.message : 'Cadangan belum dapat dibaca. Pilih file JSON dari aplikasi ini.', 'hint');
       } finally { input.value = ''; }
      }} />
     </div>
    }
   />

   <div className="teacher-welcome">
    <GraduationCap size={27} />
    <div>
     <strong>Halo, Guru Widodo!</strong>
     <p>Dashboard terverifikasi. Password saat ini: <code>{api.game.settings.teacherPin || '1234'}</code> (bisa diganti kapan saja).</p>
    </div>
    <span className="teacher-locked-status">
     <ShieldCheck size={16} /> Terlindungi Password
    </span>
   </div>

   <div className="teacher-stat-grid">
    {[
     { label: 'Transaksi tercatat', value: String(transactions.length), icon: ReceiptText, color: 'mint', note: includeDemo ? 'Termasuk data contoh' : 'Transaksi permainan anak' },
     { label: 'Barang terjual', value: String(sold), icon: Package, color: 'blue', note: 'Akumulasi seluruh barang' },
     { label: 'Nilai transaksi', value: rupiah(revenue), icon: Wallet, color: 'yellow', note: 'Menggunakan Rupiah' },
     { label: 'Siswa / Pemain', value: String(api.game.players.length), icon: Users, color: 'purple', note: 'Nama siswa terdaftar' }
    ].map(({ label, value, icon: Icon, color, note }) => (
     <div className="teacher-stat" key={label}>
      <span className={`stat-icon stat-${color}`}><Icon size={23} /></span>
      <small>{label}</small>
      <strong>{value}</strong>
      <p>{note}</p>
     </div>
    ))}
   </div>

   <div className="teacher-data-toggle">
    <Toggle checked={includeDemo} onChange={setIncludeDemo} label="Sertakan transaksi contoh" description="Data contoh tidak mengubah poin atau kemampuan siswa." />
   </div>

   {/* CATATAN SISWA: DENGAN TAMBAH, EDIT, DAN HAPUS TEPAT DI SEBELAH NAMA SISWA */}
   <section className="teacher-players management-panel">
    <div className="section-title">
     <div>
      <h2><Users size={22} /> Catatan Siswa / Pemain</h2>
      <p>Di sebelah nama siswa, Anda dapat mengedit nama, menambah siswa baru, atau menghapus.</p>
     </div>
     <Button variant="primary" size="sm" onClick={() => { setNewStudentName(''); setAddStudentError(''); setAddingStudent(true); }}>
      <Plus size={16} /> Tambah Siswa
     </Button>
    </div>

    <div className="table-scroll custom-scroll">
     <table className="student-table">
      <thead>
       <tr>
        <th>Nama Siswa & Aksi</th>
        <th>Poin & Bintang</th>
        <th>Total Benar</th>
        <th>Kembalian Benar</th>
        <th>Level Misi</th>
        <th>Penghargaan</th>
       </tr>
      </thead>
      <tbody>
       {api.game.players.map(p => (
        <tr key={p.id}>
         <td>
          <div className="student-name-col">
           <span className="table-player">
            <span>{p.name[0]}</span>
            <div>
             <strong>{p.name}</strong>
             {p.id === api.player.id && <small className="active-player-dot">Sedang Aktif</small>}
            </div>
           </span>
           {/* Tombol Edit dan Hapus tepat di sebelah nama siswa */}
           <div className="student-inline-actions">
            <button
             type="button"
             className="student-action-pill edit"
             title={`Edit nama siswa ${p.name}`}
             onClick={() => { setEditingStudent(p); setEditStudentName(p.name); setEditStudentError(''); }}
            >
             <Edit3 size={13} /> Edit
            </button>
            <button
             type="button"
             className="student-action-pill delete"
             title={`Hapus siswa ${p.name}`}
             onClick={() => setDeletingStudent(p)}
            >
             <Trash2 size={13} /> Hapus
            </button>
           </div>
          </div>
         </td>
         <td>
          <strong>{p.points}</strong> / <span className="inline-star"><Star size={13} fill="currentColor" />{p.stars}</span>
         </td>
         <td>{p.totalCorrect} / {p.totalAttempts}<small>{accuracy(p.totalCorrect, p.totalAttempts)}</small></td>
         <td>{p.changeCorrect} / {p.changeAttempts}<small>{accuracy(p.changeCorrect, p.changeAttempts)}</small></td>
         <td>{p.completedLevels.length} / 5 level</td>
         <td>
          <Button variant="soft" size="sm" onClick={() => onCertificate(p)}>
           <Award size={15} /> Sertifikat
          </Button>
         </td>
        </tr>
       ))}
      </tbody>
     </table>
    </div>
   </section>

   <div className="teacher-insights">
    <section className="chart-card">
     <div className="section-title">
      <h2><BarChart3 size={21} />Barang paling laris</h2>
      <span className="count-pill">6 teratas</span>
     </div>
     {ranking.length ? (
      <div className="sold-chart" role="img" aria-label={`Grafik barang terlaris: ${ranking.map(r => `${r.name} ${r.qty} terjual`).join(', ')}`}>
       {ranking.map((r, i) => (
        <div className="sold-chart-row" key={r.name}>
         <ProductArt kind={r.art} />
         <span>{r.name}</span>
         <div className="sold-bar-track">
          <i style={{ width: `${(r.qty / ranking[0].qty) * 100}%`, background: ['#77b8d6','#edbb58','#86bfa5','#a58aca','#e6957a','#6bb6b0'][i] }} />
         </div>
         <b>{r.qty}</b>
        </div>
       ))}
      </div>
     ) : (
      <EmptyState title="Grafik segera tumbuh" description="Transaksi pertama akan mengisi grafik ini." />
     )}
     <p className="chart-note"><Info size={14} />Angka menunjukkan jumlah barang yang berhasil dilayani.</p>
    </section>

    <section className="ability-card">
     <div className="section-title">
      <h2><Lightbulb size={21} />Kemampuan berhitung</h2>
     </div>
     <p>Berdasarkan jawaban latihan siswa saat pembayaran kasir.</p>
     <div className="ability-row">
      <span><ReceiptText size={21} />Menghitung total belanja</span>
      <strong>{accuracy(totalCorrect, totalAttempts)}</strong>
      <div><i style={{ width: `${totalAttempts ? (totalCorrect / totalAttempts) * 100 : 0}%` }} /></div>
      <small>{totalCorrect} benar dari {totalAttempts} percobaan</small>
     </div>
     <div className="ability-row ability-purple">
      <span><Wallet size={21} />Menghitung uang kembalian</span>
      <strong>{accuracy(changeCorrect, changeAttempts)}</strong>
      <div><i style={{ width: `${changeAttempts ? (changeCorrect / changeAttempts) * 100 : 0}%` }} /></div>
      <small>{changeCorrect} benar dari {changeAttempts} percobaan</small>
     </div>
     <div className="ability-tip"><HeartIcon />Apresiasi usahanya, bukan hanya jawabannya.</div>
    </section>
   </div>

   <div className="teacher-tools-grid">
    <section className="teacher-level-card">
     <div className="section-title">
      <h2><Target size={21} />Tingkat kesulitan awal</h2>
      <span>Level {api.game.settings.difficulty}</span>
     </div>
     <p>Atur level misi yang ditawarkan saat siswa memulai tantangan.</p>
     <div className="teacher-levels">
      {[1, 2, 3, 4, 5].map(l => (
       <button
        className={api.game.settings.difficulty === l ? 'active' : ''}
        key={l}
        onClick={() => {
         api.setSettings({ difficulty: l });
         notify(`Level awal ${l} dipilih untuk tantangan berikutnya.`);
        }}
       >
        <strong>{l}</strong>
        <span>{['Belanja hemat','2–3 barang','4–5 barang','Kembalian','Anggaran'][l-1]}</span>
       </button>
      ))}
     </div>
     <button className="text-link" onClick={() => navigate('cashier')}>Buka meja kasir<ArrowRight size={16} /></button>
    </section>

    <section className="teacher-quick-card">
     <h2>Perlengkapan tokomu</h2>
     <button onClick={() => navigate('products')}>
      <Package size={21} /><span>Tambah barang & atur harga</span><ChevronRight size={17} />
     </button>
     <button onClick={() => navigate('qr')}>
      <QrCode size={21} /><span>Generate dan cetak QR Code</span><ChevronRight size={17} />
     </button>
     <button onClick={() => { setPrint({ kind: 'prices', products: api.game.products, storeName: api.game.settings.storeName }); void printNow(); }}>
      <ReceiptText size={21} /><span>Cetak daftar harga terbaru</span><ChevronRight size={17} />
     </button>
     <button disabled={busy} onClick={async () => {
      setBusy(true);
      try {
       await exportPricePDF(api.game.products);
       notify('Daftar harga PDF tersimpan.');
      } catch {
       notify('PDF belum berhasil dibuat.', 'hint');
      } finally {
       setBusy(false);
      }
     }}>
      <FileDown size={21} /><span>{busy ? 'Menyiapkan PDF…' : 'Unduh daftar harga terbaru'}</span><ChevronRight size={17} />
     </button>
     <button onClick={() => navigate('history')}>
      <History size={21} /><span>Lihat seluruh transaksi</span><ChevronRight size={17} />
     </button>
    </section>
   </div>

   <section className="reset-panel">
    <div>
     <ShieldCheck size={25} />
     <h3>Kelola data dengan tenang</h3>
     <p>Cadangkan data sebelum mereset. Data yang direset tidak dapat dikembalikan tanpa cadangan.</p>
    </div>
    <div>
     <Button variant="soft" size="sm" disabled={!api.game.transactions.some(t => t.isExample)} onClick={() => setReset('examples')}>Hapus data contoh</Button>
     <Button variant="secondary" size="sm" onClick={() => setReset('progress')}><RotateCcw size={15} />Reset progres</Button>
     <Button variant="danger" size="sm" onClick={() => setReset('all')}><Trash2 size={15} />Reset semua data</Button>
    </div>
   </section>

   {/* MODAL UBAH PASSWORD ADMIN */}
   {changePinModal && (
    <Modal title="Ubah Password Admin" subtitle="Ganti password untuk masuk ke Dashboard Guru." onClose={() => setChangePinModal(false)}>
     <form onSubmit={handleChangePin}>
      <label className="field-label">
       Password Saat Ini
       <input
        type="password"
        autoFocus
        value={oldPin}
        onChange={e => { setOldPin(e.target.value); setChangePinError(''); }}
        placeholder="Masukkan password saat ini (Default: 1234)"
        required
       />
      </label>
      <label className="field-label" style={{ marginTop: '12px' }}>
       Password Baru (minimal 4 karakter)
       <input
        type="password"
        value={newPin}
        onChange={e => { setNewPin(e.target.value); setChangePinError(''); }}
        placeholder="Ketik password baru Anda"
        required
       />
      </label>
      <label className="field-label" style={{ marginTop: '12px' }}>
       Konfirmasi Password Baru
       <input
        type="password"
        value={confirmPin}
        onChange={e => { setConfirmPin(e.target.value); setChangePinError(''); }}
        placeholder="Ketik ulang password baru"
        required
       />
      </label>
      {changePinError && <p className="form-error" style={{ marginTop: '12px' }}><Info size={16} />{changePinError}</p>}
      <div className="dialog-footer">
       <Button variant="soft" type="button" onClick={() => setChangePinModal(false)}>Batal</Button>
       <Button type="submit"><Save size={16} />Simpan Password Baru</Button>
      </div>
     </form>
    </Modal>
   )}

   {/* MODAL TAMBAH SISWA */}
   {addingStudent && (
    <Modal title="Tambah Siswa Baru" subtitle="Tambahkan nama siswa ke dalam daftar pemain kasir." onClose={() => setAddingStudent(false)}>
     <form onSubmit={e => {
      e.preventDefault();
      if (!newStudentName.trim()) { setAddStudentError('Nama siswa belum diisi.'); return; }
      const res = api.addStudent(newStudentName);
      if (res) { setAddingStudent(false); setNewStudentName(''); }
     }}>
      <label className="field-label">
       Nama Siswa / Panggilan
       <input
        autoFocus
        value={newStudentName}
        onChange={e => { setNewStudentName(e.target.value); setAddStudentError(''); }}
        placeholder="Contoh: Budi, Siti, Dimas, Rahma"
        maxLength={30}
        required
       />
      </label>
      {addStudentError && <p className="form-error" style={{ marginTop: '10px' }}><Info size={16} />{addStudentError}</p>}
      <div className="dialog-footer">
       <Button variant="soft" type="button" onClick={() => setAddingStudent(false)}>Batal</Button>
       <Button type="submit"><Plus size={16} />Tambah Siswa</Button>
      </div>
     </form>
    </Modal>
   )}

   {/* MODAL EDIT SISWA */}
   {editingStudent && (
    <Modal title="Edit Nama Siswa" subtitle={`Ubah nama siswa "${editingStudent.name}"`} onClose={() => setEditingStudent(null)}>
     <form onSubmit={e => {
      e.preventDefault();
      if (!editStudentName.trim()) { setEditStudentError('Nama siswa tidak boleh kosong.'); return; }
      const ok = api.renameStudent(editingStudent.id, editStudentName);
      if (ok) setEditingStudent(null);
     }}>
      <label className="field-label">
       Nama Baru Siswa
       <input
        autoFocus
        value={editStudentName}
        onChange={e => { setEditStudentName(e.target.value); setEditStudentError(''); }}
        maxLength={30}
        required
       />
      </label>
      {editStudentError && <p className="form-error" style={{ marginTop: '10px' }}><Info size={16} />{editStudentError}</p>}
      <div className="dialog-footer">
       <Button variant="soft" type="button" onClick={() => setEditingStudent(null)}>Batal</Button>
       <Button type="submit"><Save size={16} />Simpan Nama</Button>
      </div>
     </form>
    </Modal>
   )}

   {/* MODAL HAPUS SISWA */}
   {deletingStudent && (
    <Modal title={`Hapus Siswa "${deletingStudent.name}"?`} subtitle="Peringatan penghapusan siswa." onClose={() => setDeletingStudent(null)}>
     <div className="confirm-copy">
      <p>Data poin, bintang, dan riwayat berhitung untuk siswa <strong>{deletingStudent.name}</strong> akan dihapus dari daftar pemain.</p>
      {api.game.players.length <= 1 && (
       <p className="form-error" style={{ marginTop: '10px' }}>
        <Info size={16} /> Tidak dapat menghapus siswa terakhir. Toko memerlukan minimal 1 siswa.
       </p>
      )}
     </div>
     <div className="dialog-footer">
      <Button variant="soft" onClick={() => setDeletingStudent(null)}>Batal</Button>
      <Button
       variant="danger"
       disabled={api.game.players.length <= 1}
       onClick={() => {
        api.deleteStudent(deletingStudent.id);
        setDeletingStudent(null);
       }}
      >
       <Trash2 size={16} /> Ya, Hapus Siswa
      </Button>
     </div>
    </Modal>
   )}

   {/* MODAL RESET DATA */}
   {reset && (
    <Modal title={reset === 'all' ? 'Mulai dari awal?' : reset === 'progress' ? 'Reset progres permainan?' : 'Hapus transaksi contoh?'} subtitle={reset === 'examples' ? 'Transaksi asli dan poin anak tidak akan berubah.' : 'Pastikan guru sudah menyimpan cadangan yang diperlukan.'} onClose={() => setReset(null)}>
     <div className="reset-warning">
      <Info size={25} />
      <p>{reset === 'all' ? 'Barang custom, harga, stok, pemain, poin, dan seluruh riwayat akan kembali ke data awal.' : reset === 'progress' ? 'Seluruh riwayat, poin, bintang, dan pemain akan dihapus. Katalog barang dan harga tetap disimpan.' : 'Hanya transaksi bertanda “Contoh” yang dihapus. Data permainan anak tetap aman.'}</p>
     </div>
     {reset !== 'examples' && <Button variant="soft" className="w-full" onClick={() => downloadBackup(api.game)}><Download size={17} />Cadangkan data dulu</Button>}
     <div className="dialog-footer">
      <Button variant="soft" onClick={() => setReset(null)}>Batal, simpan data</Button>
      <Button variant="danger" onClick={() => { api.resetData(reset); setReset(null); }}>Ya, {reset === 'examples' ? 'hapus contoh' : 'reset sekarang'}</Button>
     </div>
    </Modal>
   )}

   {/* MODAL PULIHKAN CADANGAN */}
   {restore && (
    <Modal title="Pulihkan cadangan toko?" subtitle="Periksa isi cadangan sebelum mengganti data perangkat ini." onClose={() => setRestore(null)}>
     <div className="restore-summary">
      <span><Package size={21} /><strong>{restore.products.length}</strong>barang</span>
      <span><Users size={21} /><strong>{restore.players.length}</strong>pemain</span>
      <span><ReceiptText size={21} /><strong>{restore.transactions.length}</strong>transaksi</span>
     </div>
     <div className="reset-warning">
      <Info size={23} />
      <p>Katalog, harga, stok, pemain, poin, dan riwayat saat ini akan diganti dengan isi cadangan. Simpan cadangan perangkat ini terlebih dahulu jika masih diperlukan.</p>
     </div>
     <Button variant="soft" className="w-full" onClick={() => downloadBackup(api.game)}><Download size={17} />Cadangan data saat ini</Button>
     <div className="dialog-footer">
      <Button variant="soft" onClick={() => setRestore(null)}>Batal</Button>
      <Button onClick={() => {
       const previous = api.game;
       api.update(() => restore);
       setRestore(null);
       notify('Cadangan berhasil dipulihkan. Semua data toko sudah tersedia.', 'success', { label: 'Urungkan', run: () => api.update(() => previous) });
      }}>
       <Upload size={17} />Ya, pulihkan data
      </Button>
     </div>
    </Modal>
   )}
  </div>
 );
}
function HeartIcon(){return <Sparkles size={17}/>;}
export function SettingsPage({ api, notify, navigate }: { api:GameAPI; notify:Notify; navigate:(p:Page)=>void }) {
 const {settings}=api.game;const [name,setName]=useState(api.player.name),[storeName,setStoreName]=useState(settings.storeName),[error,setError]=useState('');
 useEffect(()=>setName(api.player.name),[api.player.name]);
 return <div className="page-enter settings-page"><PageHeading eyebrow="PENGATURAN GAME" title="Belajar dengan caramu." description="Sedikit penyesuaian untuk pengalaman bermain yang lebih nyaman."/><div className="settings-grid"><section className="settings-card"><div className="settings-card-title"><span className="stat-icon stat-yellow"><UserRound size={23}/></span><div><h2>Siapa yang bermain?</h2><p>Setiap anak punya catatan hebatnya sendiri.</p></div></div><div className="player-chips">{api.game.players.map(p=><button key={p.id} className={p.id===api.player.id?'active':''} onClick={()=>{api.choosePlayer(p.name);notify(`Giliran ${p.name}. Semangat bermain!`);}}><span>{p.name[0]}</span>{p.name}{p.id===api.player.id&&<Check size={15}/>}</button>)}</div><form onSubmit={e=>{e.preventDefault();if(!name.trim()){setError('Tulis nama panggilan dulu, ya.');return;}api.choosePlayer(name);setError('');notify('Nama pemain tersimpan. Siap berpetualang!');}}><label className="field-label">Nama pemain / kasir<input value={name} onChange={e=>setName(e.target.value)} maxLength={30} placeholder="Nama panggilan anak" required/></label>{error&&<p className="form-error">{error}</p>}<Button variant="soft" type="submit"><Save size={16}/>Simpan nama</Button></form><p className="settings-note">Berganti pemain akan menyiapkan keranjang baru. Transaksi sebelumnya tetap tersimpan.</p></section><section className="settings-card"><div className="settings-card-title"><span className="stat-icon stat-mint"><Volume2 size={23}/></span><div><h2>Suara & suasana</h2><p>Umpan balik kecil yang menyenangkan.</p></div></div><Toggle label="Efek suara" description="Bunyi bip, uang mainan, dan perayaan transaksi." checked={settings.sound} onChange={sound=>{api.setSettings({sound});if(sound)playSound('scan');}}/><label className="volume-control"><span>Volume <b>{Math.round(settings.volume*100)}%</b></span><input aria-label="Volume efek suara" type="range" min={0} max={100} step={5} value={Math.round(settings.volume*100)} onChange={e=>api.setSettings({volume:Number(e.target.value)/100})} onPointerUp={()=>playSound('coin')}/></label><Toggle label="Animasi ringan" description="Gerak barang, scanner, dan perayaan bintang." checked={settings.animations} onChange={animations=>api.setSettings({animations})}/><small className="settings-note">Suara hanya dimainkan saat aksi. Tombol suara di atas mematikan semuanya.</small></section><section className="settings-card"><div className="settings-card-title"><span className="stat-icon stat-purple"><GraduationCap size={23}/></span><div><h2>Pendampingan belajar</h2><p>Sesuaikan dengan kesiapan anak.</p></div></div><Toggle label="Latihan menghitung" description="Tebak total (+20 poin) dan kembalian (+30 poin). Tetap bisa bermain tanpa menjawab." checked={settings.quiz} onChange={quiz=>api.setSettings({quiz})}/><label className="field-label">Level awal tantangan<select value={settings.difficulty} onChange={e=>api.setSettings({difficulty:Number(e.target.value)})}>{MISSIONS.filter((_,i)=>i%2===0).map(m=><option key={m.level} value={m.level}>Level {m.level} — {['Belanja maksimal Rp10.000','Belanja 2–3 barang','Belanja 4–5 barang','Menghitung kembalian','Belanja dengan anggaran'][m.level-1]}</option>)}</select></label><div className="settings-hint"><Lightbulb size={19}/><p>Tidak ada pengurangan poin untuk jawaban salah. Anak selalu mendapat petunjuk dan kesempatan mencoba lagi.</p></div></section><section className="settings-card"><div className="settings-card-title"><span className="stat-icon stat-blue"><ReceiptText size={23}/></span><div><h2>Toko & struk</h2><p>Identitas kecil untuk toko besarmu.</p></div></div><form onSubmit={e=>{e.preventDefault();if(!storeName.trim()){setError('Nama toko tidak boleh kosong.');return;}api.setSettings({storeName:storeName.trim()});setError('');notify('Nama toko berhasil diperbarui.');}}><label className="field-label">Nama minimarket<input value={storeName} onChange={e=>setStoreName(e.target.value)} maxLength={30} required/></label><Button type="submit" variant="soft" size="sm"><Save size={15}/>Simpan nama toko</Button></form><PaperSizeControl value={settings.receiptWidth} onChange={receiptWidth=>api.setSettings({receiptWidth})}/><p className="settings-note">58 mm / 80 mm untuk printer thermal, atau A4 untuk printer biasa. Ukuran dapat diganti saat mencetak.</p></section></div><section className="privacy-panel"><span><LockKeyhole size={29}/></span><div><h3>Petualangan aman, data tetap di perangkat.</h3><p>Data disimpan di LocalStorage browser ini. Kamera dan gambar QR diproses lokal, tanpa akun dan tanpa iklan. Menghapus data browser akan menghapus permainan; guru dapat mencadangkan data terlebih dahulu.</p></div><Button variant="secondary" onClick={()=>navigate('teacher')}>Ruang guru<ArrowRight size={17}/></Button></section></div>;
}
