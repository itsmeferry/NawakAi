import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { TimelineEvent } from '../types/timeline';
import { dedupeTimelineEvents } from '../services/timeline';
import { TimelineEyesLoader } from './TimelineEyesLoader';
import { resolveTimelineEyeExpr, type TimelineEyeExpression, type TimelineEyeMode } from '../services/timelineEyes';

const ICON_EXPRESSION:Record<string,TimelineEyeExpression>={
  search:'search', file:'file', code:'code', terminal:'code',
  check:'validate', image:'creative', video:'creative', wrench:'repair',
};

/**
 * Ekspresi mata header dari event terakhir yang sudah terungkap:
 * status error/warning/done menang, selebihnya resolver teks/langkah
 * dengan petunjuk icon event sebagai penguat bila teksnya generik.
 */
function expressionFor(events:TimelineEvent[],mode:TimelineEyeMode,summaryText:string):TimelineEyeExpression{
  const last=[...events].reverse().find(e=>e.type!=='files');
  if(!last) return resolveTimelineEyeExpr(summaryText,'running',mode);
  if(last.type==='done') return last.label==='Selesai'?'done':'repair';
  if(last.type==='thought') return resolveTimelineEyeExpr(last.text,'running',mode);
  if(last.status==='error') return 'error';
  if(last.status==='warning') return 'repair';
  const fromText=resolveTimelineEyeExpr(`${last.label} ${last.detail||''}`,'running',mode);
  return fromText==='thought'?(ICON_EXPRESSION[last.icon]||fromText):fromText;
}

function useSystemReducedMotion():boolean{
  const [reduced,setReduced]=useState(false);
  useEffect(()=>{
    if(typeof window==='undefined'||!window.matchMedia) return;
    const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply=()=>setReduced(mq.matches||document.documentElement.dataset.reducedMotion==='true');
    apply();
    mq.addEventListener?.('change',apply);
    return ()=>mq.removeEventListener?.('change',apply);
  },[]);
  return reduced;
}

/**
 * Timeline proses bersama NawakNgobrol + NawakStudio.
 * Tanpa icon per node — cukup titik status di garis vertikal; satu-satunya
 * icon adalah chevron header. Node masuk antre satu-satu walau event datang
 * berbarengan, dengan transisi tinggi + fade + geser halus.
 */
export const UnifiedThoughtTimeline:React.FC<{
  events:TimelineEvent[]; summaryText:string; durationMs?:number; isComplete?:boolean;
  defaultExpanded?:boolean; reducedMotion?:boolean; onOpenFiles?:()=>void; mode?:TimelineEyeMode;
}>=({events,summaryText,durationMs,isComplete=false,defaultExpanded=false,reducedMotion=false,onOpenFiles,mode='ngobrol'})=>{
  const systemReduced=useSystemReducedMotion();
  const reduced=reducedMotion||systemReduced;
  const clean=useMemo(()=>dedupeTimelineEvents(events),[events]);
  const [open,setOpen]=useState(defaultExpanded||!isComplete);
  // Timeline tersimpan (sudah selesai saat mount) tampil utuh; timeline live
  // diungkap satu-satu dari antrean, termasuk saat selesai di tengah jalan.
  const [revealed,setRevealed]=useState(()=>isComplete?Number.MAX_SAFE_INTEGER:0);
  useEffect(()=>{
    if(reduced){ setRevealed(Number.MAX_SAFE_INTEGER); return; }
    if(revealed>=clean.length) return;
    const backlog=clean.length-revealed;
    const delay=revealed===0?80:backlog>4?200:420;
    const t=window.setTimeout(()=>setRevealed(v=>Math.min(v+1,clean.length)),delay);
    return ()=>window.clearTimeout(t);
  },[revealed,clean.length,reduced]);

  if(clean.length===0) return null;
  const visibleCount=Math.min(revealed,clean.length);
  const visible=clean.slice(0,visibleCount);
  const activeIndex=(()=>{
    for(let i=visible.length-1;i>=0;i--){
      const ev=visible[i];
      if(ev.type==='action'&&ev.status==='running') return i;
    }
    return -1;
  })();
  const secs=durationMs&&durationMs>0?` · ${(durationMs/1000).toFixed(1).replace('.',',')} dtk`:'';

  const dot=(kind:'active'|'done'|'accent'|'error')=>(
    <span aria-hidden="true" className={`nawak-tl-dot${kind==='active'?' nawak-tl-dot-active':''}`}
      style={{backgroundColor:kind==='active'||kind==='accent'?'var(--md-primary)':kind==='error'?'var(--md-error)':'rgba(255,255,255,0.35)'}}/>
  );

  return <div className="bg-transparent">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}
      style={{color:'var(--nawak-thinking-fg)',fontFamily:'var(--font-sans)'}}
      className="nwk-tl-header max-w-full py-0.5 pr-2 text-left text-[13.5px] font-medium touch-manipulation [-webkit-tap-highlight-color:transparent]">
      <TimelineEyesLoader size={18} expression={expressionFor(visible,mode,summaryText)} reducedMotion={reduced}/>
      <span className="min-w-0 flex-1 truncate leading-[1.35]" style={{color:'rgba(255,255,255,0.82)'}}>{summaryText}{secs}</span>
      <ChevronDown className={`h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-300 ${open?'rotate-0':'-rotate-90'}`}/>
    </button>
    <div className={`nawak-tl-collapse${open?' nawak-tl-collapse-open':''}${reduced?' nawak-tl-reduced':''}`} aria-hidden={!open}>
      <div className="nawak-tl-collapse-inner">
        <div className="nwk-tl-body mt-2">
          {clean.map((ev,i)=>{
            const shown=i<visibleCount;
            const nodeClass=`nawak-tl-node${shown?' nawak-tl-node-in':''}${reduced?' nawak-tl-reduced':''}`;
            if(ev.type==='thought') return <div key={ev.id} className={nodeClass} aria-hidden={!shown}>
              <div className="nawak-tl-inner"><div className="nawak-tl-row" style={{color:'rgba(255,255,255,0.52)'}}>{dot('done')}{ev.text}</div></div>
            </div>;
            if(ev.type==='files') return <div key={ev.id} className={nodeClass} aria-hidden={!shown}>
              <div className="nawak-tl-inner"><button type="button" onClick={onOpenFiles} tabIndex={shown&&open?0:-1}
                className="nawak-tl-row block text-left font-semibold touch-manipulation [-webkit-tap-highlight-color:transparent]"
                style={{color:'var(--md-primary)'}}>{dot('accent')}<span className="hover:underline">Files ({ev.files.length})</span></button></div>
            </div>;
            if(ev.type==='done') return <div key={ev.id} className={nodeClass} aria-hidden={!shown}>
              <div className="nawak-tl-inner"><div className="nawak-tl-row text-[12.5px] font-semibold" style={{color:'rgba(255,255,255,0.85)'}}>{dot('accent')}{ev.label}</div></div>
            </div>;
            const isActive=i===activeIndex;
            const isError=ev.status==='warning'||ev.status==='error';
            return <div key={ev.id} className={nodeClass} aria-hidden={!shown}>
              <div className="nawak-tl-inner">
                <div className={`nawak-tl-row${isActive?' font-medium':''}`}
                  style={{color:isError?'var(--md-error)':isActive?'#ffffff':'rgba(255,255,255,0.52)'}}>
                  {dot(isError?'error':isActive?'active':'done')}
                  {ev.label}
                  {(isActive||isComplete)&&ev.detail&&<span className="mt-px block text-[11.5px] font-normal" style={{color:'rgba(255,255,255,0.42)'}}>{ev.detail}</span>}
                </div>
              </div>
            </div>;
          })}
        </div>
      </div>
    </div>
  </div>;
};
