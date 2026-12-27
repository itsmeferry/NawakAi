import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, FileCode2, Film, Image as ImageIcon, Monitor, Search, Terminal, Wrench } from 'lucide-react';
import type { TimelineEvent } from '../types/timeline';
import { TimelineEyesLoader, type TimelineEyeStage } from './TimelineEyesLoader';

const ICONS={search:Search,file:FileCode2,code:Monitor,wrench:Wrench,check:CheckCircle2,terminal:Terminal,image:ImageIcon,video:Film};
function stageFor(events:TimelineEvent[]):TimelineEyeStage{
  const last=[...events].reverse().find(e=>e.type!=='files');
  if(!last) return 'intent';
  if(last.type==='done') return last.label==='Selesai'?'done':'done-note';
  if(last.type==='thought') return 'thought';
  if(last.status==='warning'||last.status==='error') return 'warning';
  if(last.icon==='check') return 'validate';
  return last.icon as TimelineEyeStage;
}
export const UnifiedThoughtTimeline:React.FC<{
  events:TimelineEvent[]; summaryText:string; durationMs?:number; isComplete?:boolean;
  defaultExpanded?:boolean; reducedMotion?:boolean; onOpenFiles?:()=>void;
}>=({events,summaryText,durationMs,isComplete=false,defaultExpanded=false,reducedMotion=false,onOpenFiles})=>{
  const [open,setOpen]=useState(defaultExpanded||!isComplete);
  if(events.length===0) return null;
  const secs=durationMs&&durationMs>0?` · ${(durationMs/1000).toFixed(1).replace('.',',')} dtk`:'';
  return <div className="space-y-2 bg-transparent">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}
      style={{color:'var(--nawak-thinking-fg)',fontFamily:'var(--font-sans)'}}
      className="inline-flex max-w-full items-center gap-2 py-1 pr-2 text-left text-[13px] font-medium touch-manipulation [-webkit-tap-highlight-color:transparent]">
      <TimelineEyesLoader stage={stageFor(events)} running={!isComplete} reducedMotion={reducedMotion}/>
      <span className="truncate">{summaryText}{secs}</span>
      <ChevronDown className={`w-3.5 h-3.5 shrink-0 opacity-80 transition-transform duration-200 ${open?'rotate-0':'-rotate-90'}`}/>
    </button>
    {open&&<div className="relative ml-[13px] space-y-2.5 pl-6 pt-0.5 before:absolute before:left-[8px] before:top-1.5 before:bottom-1.5 before:w-[1.5px] before:bg-[rgba(255,255,255,0.12)] before:content-['']">
      {events.map(ev=>{
        if(ev.type==='thought') return <div key={ev.id} className="relative text-[13px] leading-[1.45]" style={{color:'rgba(255,255,255,0.62)'}}>{ev.text}</div>;
        if(ev.type==='files') return <button key={ev.id} type="button" onClick={onOpenFiles} className="relative flex items-center text-left touch-manipulation [-webkit-tap-highlight-color:transparent]">
          <span className="absolute -left-[27px] top-[1px] flex h-5 w-5 items-center justify-center rounded-full" style={{backgroundColor:'var(--md-background)'}}><FileCode2 className="h-3.5 w-3.5" style={{color:'var(--md-primary)'}}/></span>
          <span className="text-xs font-medium hover:underline" style={{color:'var(--md-primary)'}}>Files ({ev.files.length})</span></button>;
        if(ev.type==='done') return <div key={ev.id} className="relative flex items-center gap-1.5 text-xs font-medium" style={{color:'var(--md-on-surface)'}}>
          <span className="absolute -left-[27px] top-[1px] flex h-5 w-5 items-center justify-center rounded-full" style={{backgroundColor:'var(--md-background)'}}><CheckCircle2 className="h-4 w-4" style={{color:'var(--md-primary)'}}/></span>{ev.label}</div>;
        const Icon=ICONS[ev.icon];
        return <div key={ev.id} className="relative text-[13.2px] leading-relaxed" style={{color:'rgba(255,255,255,0.9)'}}>
          <span className="absolute -left-[27px] top-[1px] flex h-5 w-5 items-center justify-center rounded-full" style={{backgroundColor:'var(--md-background)'}}>
            <Icon className={`h-[15px] w-[15px] ${ev.status==='running'&&!reducedMotion?'animate-pulse':''}`} style={{color:ev.status==='warning'||ev.status==='error'?'var(--md-error)':'var(--md-primary)'}}/></span>
          <div className={ev.status==='running'?'font-medium':''}>{ev.label}</div>
          {ev.detail&&ev.status==='running'&&<div className="mt-0.5 text-[11px] opacity-80">{ev.detail}</div>}
        </div>;
      })}
    </div>}
  </div>;
};
