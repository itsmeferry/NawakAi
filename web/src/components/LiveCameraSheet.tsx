import React, { useEffect, useRef, useState } from 'react';
import { Camera, MonitorUp, X } from 'lucide-react';
// Live kamera/layar: mulai hanya setelah izin eksplisit pengguna,
// frame hanya diambil saat tombol ditekan, tidak disimpan diam-diam.
export const LiveCameraSheet: React.FC<{open:boolean;isEn?:boolean;onClose:()=>void;onFrame:(f:File)=>void}> = ({open,isEn,onClose,onFrame})=>{
  const videoRef=useRef<HTMLVideoElement|null>(null); const streamRef=useRef<MediaStream|null>(null);
  const [mode,setMode]=useState<'kamera'|'layar'|null>(null); const [error,setError]=useState('');
  const stop=()=>{ streamRef.current?.getTracks().forEach(t=>t.stop()); streamRef.current=null; setMode(null); };
  useEffect(()=>{ if(!open) stop(); return ()=>stop(); },[open]);
  if(!open) return null;
  const start=async(next:'kamera'|'layar')=>{ setError(''); stop();
    try{ const md:any=navigator.mediaDevices; if(!md) throw new Error('Media perangkat tidak tersedia.');
      const stream=next==='kamera'?await md.getUserMedia({video:{facingMode:'environment'},audio:false}):await md.getDisplayMedia({video:true,audio:false});
      streamRef.current=stream; setMode(next); if(videoRef.current){videoRef.current.srcObject=stream; await videoRef.current.play().catch(()=>{});}
      stream.getVideoTracks()[0]?.addEventListener('ended',stop);
    }catch(e:any){ setError(e?.name==='NotAllowedError'?'Izin ditolak. Live tidak dimulai dan tidak ada yang direkam.':(e?.message||'Live tidak bisa dimulai.')); }
  };
  const capture=()=>{ const v=videoRef.current; if(!v||!mode) return; const c=document.createElement('canvas'); c.width=v.videoWidth||720; c.height=v.videoHeight||1280; c.getContext('2d')?.drawImage(v,0,0,c.width,c.height);
    c.toBlob(b=>{ if(b) onFrame(new File([b],`live-${mode}-${Date.now()}.jpg`,{type:'image/jpeg'})); },'image/jpeg',0.85); };
  return <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center" style={{backgroundColor:'rgba(0,0,0,.72)'}}>
    <div style={{backgroundColor:'var(--md-surface-container-low,#1A1417)',color:'var(--md-on-surface,#fff)'}} className="w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 max-h-[92dvh] overflow-y-auto">
      <div className="flex items-center justify-between"><h2 className="font-display font-semibold">{isEn?'Live camera / screen':'Live kamera / layar'}</h2>
      <button type="button" aria-label="Tutup Live" onClick={()=>{stop();onClose();}} className="w-9 h-9 rounded-full inline-flex items-center justify-center m3-pressable"><X className="w-5 h-5"/></button></div>
      <p className="text-xs opacity-80">Live hanya mulai setelah kamu menekan tombol dan memberi izin perangkat. Frame hanya dikirim saat kamu menekan “Ambil frame”, lalu kamu yang mengirimnya di NawakVoice. Tidak ada rekaman atau penyimpanan diam-diam.</p>
      <video ref={videoRef} playsInline muted className="w-full rounded-3xl bg-black aspect-[3/4] object-cover" />
      {error&&<p className="text-xs" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={()=>void start('kamera')} className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable" style={{backgroundColor:'var(--md-primary,#8E1D34)',color:'#fff'}}><Camera className="w-4 h-4"/>Mulai kamera</button>
        <button type="button" onClick={()=>void start('layar')} className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable" style={{backgroundColor:'var(--md-surface-container-high,#241B1F)'}}><MonitorUp className="w-4 h-4"/>Bagikan layar</button>
        <button type="button" disabled={!mode} onClick={capture} className="min-h-[40px] px-4 rounded-full text-xs font-semibold m3-pressable disabled:opacity-50" style={{backgroundColor:'var(--md-primary-container,#2E0C15)',color:'var(--md-on-primary-container,#FFB2BE)'}}>Ambil frame</button>
        {mode&&<button type="button" onClick={stop} className="min-h-[40px] px-4 rounded-full text-xs font-semibold m3-pressable" style={{backgroundColor:'var(--md-surface-container-high,#241B1F)'}}>Hentikan Live</button>}
      </div>
      <p className="nk-text-caption opacity-70">{mode?`Live ${mode} aktif. Indikator perangkat menyala selama Live berjalan.`:'Live belum aktif.'}</p>
    </div></div>;
};
