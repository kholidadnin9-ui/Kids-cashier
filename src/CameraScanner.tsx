import { useEffect, useId, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle2, ImagePlus, LoaderCircle, RefreshCw, ScanLine, X } from 'lucide-react';
import { Html5Qrcode, Html5QrcodeScannerState, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { rupiah, type Product } from './game';
import { ProductArt } from './Illustrations';
import { Button } from './ui';
export function CameraScanner({ onScan, onClose, lastProduct }: { onScan: (value: string) => boolean; onClose: () => void; lastProduct?: Product }) {
 const elementId=useId().replace(/:/g,''),fileId=useId().replace(/:/g,'');
 const container=useRef<HTMLDivElement>(null),scanner=useRef<Html5Qrcode|null>(null),lock=useRef(false),alive=useRef(true),fileInput=useRef<HTMLInputElement>(null),fileLock=useRef(false);
 const callback=useRef(onScan);callback.current=onScan;
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[error,setError]=useState(''),[retry,setRetry]=useState(0),[result,setResult]=useState<'success'|'error'|null>(null),[fileBusy,setFileBusy]=useState(false);
 useEffect(()=>{
  alive.current=true;let cancelled=false,instance:Html5Qrcode|null=null,startCalled=false;lock.current=false;setStatus('loading');setResult(null);setError('');
  const timer=window.setTimeout(async()=>{
   if(cancelled)return;
   if(!window.isSecureContext || !navigator.mediaDevices?.getUserMedia){setStatus('error');setError('Kamera memerlukan HTTPS atau localhost. Kamu tetap bisa bermain dengan katalog atau gambar QR.');return;}
   try {
    instance=new Html5Qrcode(elementId,{formatsToSupport:[Html5QrcodeSupportedFormats.QR_CODE],verbose:false,useBarCodeDetectorIfSupported:false});scanner.current=instance;startCalled=true;
    await instance.start({facingMode:'environment'},{fps:10,aspectRatio:1,qrbox:(w,h)=>{const side=Math.max(80,Math.floor(Math.min(w,h)*.74));return{width:side,height:side};}},text=>{
     if(cancelled||lock.current)return;lock.current=true;
     try{if(instance?.getState()===Html5QrcodeScannerState.SCANNING)instance.pause(true);}catch{/* A locked callback is still safe. */}
     const ok=callback.current(text);if(alive.current)setResult(ok?'success':'error');
    },()=>{/* No QR in this frame is expected; keep scanning quietly. */});
    if(cancelled){if(instance.getState()===Html5QrcodeScannerState.SCANNING||instance.getState()===Html5QrcodeScannerState.PAUSED)await instance.stop();instance.clear();}
    else setStatus('ready');
   }catch(err){
    try{instance?.clear();}catch{/* Failed initialization may already be clear. */}
    if(cancelled)return;setStatus('error');const name=err instanceof Error?err.name:'';
    setError(name==='NotAllowedError'?'Izin kamera belum diberikan. Izinkan kamera di pengaturan browser, atau pilih barang dari katalog.':name==='NotFoundError'?'Kamera tidak ditemukan. Tidak apa-apa, yuk gunakan katalog atau unggah gambar QR!':'Kamera belum bisa dibuka. Pastikan tidak sedang dipakai aplikasi lain, lalu coba lagi.');
   }
  },120);
  return()=>{cancelled=true;alive.current=false;window.clearTimeout(timer);const s=instance;if(s){if(s.getState()===Html5QrcodeScannerState.SCANNING||s.getState()===Html5QrcodeScannerState.PAUSED){void s.stop().catch(()=>{}).finally(()=>{try{s.clear();}catch{}});}else if(startCalled){/* Pending start performs its own cleanup after resolving. */}else{try{s.clear();}catch{}}}scanner.current=null;};
 },[elementId,retry]);
 const next=()=>{lock.current=false;setResult(null);const s=scanner.current;if(s?.getState()===Html5QrcodeScannerState.PAUSED){try{s.resume();}catch{setRetry(n=>n+1);}}else setRetry(n=>n+1);};
 const upload=async(file: File)=>{
  if(fileLock.current)return;if(!file.type.startsWith('image/')||file.size>10*1024*1024){setError('Pilih gambar QR berukuran maksimal 10 MB, ya.');setResult('error');return;}
  fileLock.current=true;setFileBusy(true);let temp:Html5Qrcode|null=null;const s=scanner.current;
  try{if(s?.getState()===Html5QrcodeScannerState.SCANNING)s.pause(true);lock.current=true;temp=new Html5Qrcode(fileId,{formatsToSupport:[Html5QrcodeSupportedFormats.QR_CODE],verbose:false});const text=await temp.scanFile(file,false);if(alive.current){const ok=callback.current(text);setResult(ok?'success':'error');}}
  catch{if(alive.current){setResult('error');setError('QR belum terbaca. Coba gambar yang lebih terang, atau pilih barang langsung dari katalog.');if(!s||s.getState()!==Html5QrcodeScannerState.PAUSED)lock.current=false;}}
  finally{try{temp?.clear();}catch{}fileLock.current=false;if(alive.current)setFileBusy(false);if(fileInput.current)fileInput.current.value='';}
 };
 return <section className="camera-scanner"><div className="scanner-title"><span><Camera size={17}/>Scan otomatis</span><button className="icon-button small" onClick={onClose} aria-label="Matikan kamera"><X size={18}/></button></div><div className={`camera-viewport ${result==='success'?'camera-success':''}`}><div id={elementId} ref={container} className="camera-video"/>{status==='loading'&&!result&&<div className="camera-cover"><LoaderCircle size={32} className="spin"/><strong>Menyiapkan kamera…</strong><small>Izinkan akses kamera saat ditanya, ya.</small></div>}{status==='error'&&!result&&<div className="camera-cover camera-error"><CameraOff size={34}/><strong>Katalog tetap siap!</strong><p>{error}</p></div>}{status==='ready'&&!result&&<div className="scan-frame"><i/><i/><i/><i/><div className="scan-sweep"/></div>}{result&&<div className="camera-cover scan-result">{result==='success'?<><div className="scan-product-pop"><ProductArt product={lastProduct}/></div><CheckCircle2 size={25}/><strong>{lastProduct?.name ?? 'Barang berhasil!'}</strong><span>{lastProduct?rupiah(lastProduct.price):''} · masuk keranjang</span></>:<><RefreshCw size={30}/><strong>Belum cocok, coba lagi yuk!</strong><p>{error||'Gunakan QR barang KIDS SMART CASHIER dari tokomu.'}</p></>}</div>}</div><div id={fileId} className="file-scanner-hidden"/>{result?<Button variant="primary" className="w-full" onClick={next}><RefreshCw size={17}/>Scan berikutnya</Button>:status==='error'?<Button variant="soft" className="w-full" onClick={()=>setRetry(n=>n+1)}><RefreshCw size={16}/>Coba kamera lagi</Button>:<p className="camera-instruction"><ScanLine size={15}/>Arahkan QR ke dalam kotak</p>}<input type="file" accept="image/*" ref={fileInput} className="sr-only" aria-label="Unggah gambar QR" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f);}}/><Button variant="ghost" size="sm" className="w-full" busy={fileBusy} onClick={()=>fileInput.current?.click()}><ImagePlus size={16}/>Unggah gambar QR</Button><button className="scanner-manual-link" onClick={onClose}>Tanpa kamera? Pilih dari katalog</button><small className="camera-private">Gambar diproses di perangkatmu, tidak diunggah.</small></section>;
}
