import React, { useRef, useState } from 'react';
import { CalendarDays, Clipboard, Contact, FolderOpen, Share2 } from 'lucide-react';
import { CONNECTED_APPS, appAvailable, loadOptIns, parseIcsSummary, saveOptIns, type ConnectedAppId } from '../services/connectedApps';
const ICONS: Record<ConnectedAppId, React.ReactNode> = { kontak:<Contact className="w-5 h-5"/>, kalender:<CalendarDays className="w-5 h-5"/>, berkas:<FolderOpen className="w-5 h-5"/>, bagikan:<Share2 className="w-5 h-5"/>, 'papan-klip':<Clipboard className="w-5 h-5"/> };
export const ConnectedAppsPanel: React.FC<{isEn?:boolean}> = () => {
  const [optIns,setOptIns]=useState<Record<string,boolean>>(()=>loadOptIns());
  const [result,setResult]=useState<string>('');
  const [shareText,setShareText]=useState('Halo dari NawakAi');
  const fileRef=useRef<HTMLInputElement|null>(null); const pendingRef=useRef<ConnectedAppId>('berkas');
  const toggle=(id:ConnectedAppId)=>{ const next={...optIns,[id]:!optIns[id]}; setOptIns(next); saveOptIns(next); };
  const run=async(id:ConnectedAppId)=>{
    if(!optIns[id]){ setResult('Aktifkan dulu aplikasi ini (opt-in) sebelum dipakai.'); return; }
    try{
      const nav:any=navigator;
      if(id==='kontak'){
        if(!nav.contacts?.select) throw new Error('Pemilih kontak tidak tersedia di perangkat/browser ini.');
        const picked=await nav.contacts.select(['name','tel','email'],{multiple:true});
        setResult(picked?.length?picked.map((c:any)=>`${c.name?.[0]||'Tanpa nama'}${c.tel?.[0]?` · ${c.tel[0]}`:''}`).join('\n'):'Tidak ada kontak dipilih.');
      } else if(id==='kalender'||id==='berkas'){ pendingRef.current=id; fileRef.current?.click(); }
      else if(id==='bagikan'){
        if(!nav.share) throw new Error('Lembar bagikan tidak tersedia di perangkat/browser ini.');
        await nav.share({title:'NawakAi',text:shareText}); setResult('Teks dibagikan lewat aplikasi pilihanmu.');
      } else if(id==='papan-klip'){
        if(!nav.clipboard?.readText) throw new Error('Baca papan klip tidak tersedia di perangkat/browser ini.');
        const text=await nav.clipboard.readText(); setResult(text?`Papan klip: ${text.slice(0,500)}`:'Papan klip kosong.');
      }
    }catch(e:any){ setResult(e?.name==='AbortError'?'Dibatalkan. Tidak ada data dibaca.':(e?.message||'Gagal menjalankan aksi.')); }
  };
  const onFile=async(f:File|null)=>{ if(!f)return; try{
    if(pendingRef.current==='kalender'){ const s=parseIcsSummary(await f.text()); setResult(`${f.name}: ${s.events} acara${s.titles.length?` — ${s.titles.join('; ')}`:''}`); }
    else setResult(`${f.name} · ${Math.max(1,Math.round(f.size/1024))} KB · ${f.type||'tipe tidak dikenal'}. Isi tidak disimpan.`);
  }catch{ setResult('Berkas tidak bisa dibaca.'); } };
  return <section style={{backgroundColor:'var(--md-surface-container-low)',color:'var(--md-on-surface)'}} className="rounded-[28px] p-5 sm:p-6 space-y-4 nawak-card-surface">
    <div><h2 className="font-display font-semibold text-sm sm:text-base">Aplikasi Terhubung</h2>
    <p style={{color:'var(--md-on-surface-variant)'}} className="text-xs mt-0.5">Opt-in per aplikasi. Data hanya dibaca saat kamu menekan aksi, lewat pemilih/izin resmi perangkat, dan tidak disimpan diam-diam di server.</p></div>
    <input ref={fileRef} type="file" className="hidden" accept={pendingRef.current==='kalender'?'.ics,text/calendar':'*/*'} onChange={e=>{void onFile(e.target.files?.[0]||null); e.target.value='';}} />
    <div className="space-y-2.5">{CONNECTED_APPS.map(app=>{const on=Boolean(optIns[app.id]); const avail=appAvailable(app.id); return <div key={app.id} style={{backgroundColor:'var(--md-surface-container)'}} className="p-3.5 rounded-2xl space-y-2.5">
      <div className="flex items-center gap-3"><span style={{color:'var(--md-primary)'}}>{ICONS[app.id]}</span>
      <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{app.title}</div><p style={{color:'var(--md-on-surface-variant)'}} className="nk-text-caption leading-snug">{app.desc}{avail?'':' Belum tersedia di perangkat/browser ini.'}</p></div>
      <button type="button" role="switch" aria-checked={on} aria-label={`Aktifkan ${app.title}`} onClick={()=>toggle(app.id)} style={{backgroundColor:on?'var(--md-primary)':'var(--md-surface-container-high)'}} className="w-11 h-6 rounded-full shrink-0 relative m3-pressable"><span className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all" style={{left:on?'22px':'2px'}}/></button></div>
      {app.id==='bagikan'&&on&&<input value={shareText} onChange={e=>setShareText(e.target.value)} aria-label="Teks yang dibagikan" className="w-full rounded-xl px-3 py-2 text-sm outline-none" style={{backgroundColor:'var(--md-surface-container-high)',color:'var(--md-on-surface)'}}/>}
      <button type="button" disabled={!on} onClick={()=>void run(app.id)} style={{backgroundColor:on?'var(--md-primary)':'var(--md-surface-container-high)',color:on?'var(--md-on-primary)':'var(--md-on-surface-variant)'}} className="min-h-[36px] px-4 rounded-full text-xs font-semibold m3-pressable disabled:opacity-70">{app.action}</button>
    </div>;})}</div>
    {result&&<pre style={{backgroundColor:'var(--md-surface-container)',color:'var(--md-on-surface)'}} className="p-3.5 rounded-2xl text-xs whitespace-pre-wrap break-words font-sans">{result}</pre>}
  </section>;
};
