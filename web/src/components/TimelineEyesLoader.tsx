import React, { useEffect, useRef, useState } from 'react';

export type TimelineEyeStage = 'intent'|'thought'|'search'|'file'|'code'|'tool'|'image'|'video'|'terminal'|'validate'|'warning'|'done'|'done-note';
export const TIMELINE_EYE_FILES: Record<TimelineEyeStage,string> = {
  intent:'02_curious_lean.webp', thought:'19_deep_thinking.webp', search:'14_curious_up_peek.webp',
  file:'25_sneaky_side_peek.webp', code:'26_laser_focused.webp', tool:'20_speedy_determined.webp',
  image:'20_speedy_determined.webp', video:'20_speedy_determined.webp', terminal:'20_speedy_determined.webp',
  validate:'08_alert_peek.webp', warning:'22_aha_alert.webp', done:'01_happy_squish.webp', 'done-note':'15_proud_steady.webp',
};
const ALL_FILES=[...new Set(Object.values(TIMELINE_EYE_FILES))];
let preloaded=false;
export function preloadTimelineEyes(variant:'webp-white'|'webp-navy'='webp-white'){
  if(preloaded||typeof Image==='undefined') return; preloaded=true;
  ALL_FILES.forEach(f=>{const img=new Image(); img.decoding='async'; img.src=`/assets/nawakai/eyes/${variant}/${f}`;});
}
const MOVE:Record<string,string>={intent:'nawak-eye-lean',thought:'nawak-eye-think',search:'nawak-eye-scan',file:'nawak-eye-peek',code:'nawak-eye-focus',tool:'nawak-eye-active',image:'nawak-eye-active',video:'nawak-eye-active',terminal:'nawak-eye-active',validate:'nawak-eye-inspect',warning:'nawak-eye-pop',done:'', 'done-note':''};

export const TimelineEyesLoader:React.FC<{stage:TimelineEyeStage;running?:boolean;reducedMotion?:boolean;variant?:'webp-white'|'webp-navy';size?:'sm'|'md'}>=({stage,running=false,reducedMotion=false,variant='webp-white',size='sm'})=>{
  const file=TIMELINE_EYE_FILES[stage]; const src=`/assets/nawakai/eyes/${variant}/${file}`;
  const [current,setCurrent]=useState(src); const [previous,setPrevious]=useState<string|null>(null); const [blink,setBlink]=useState(false);
  const timer=useRef<number|null>(null);
  useEffect(()=>{preloadTimelineEyes(variant);},[variant]);
  useEffect(()=>{ if(src===current) return; setPrevious(current); setCurrent(src);
    const t=window.setTimeout(()=>setPrevious(null),reducedMotion?120:180); return ()=>window.clearTimeout(t);
  },[src]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    if(!running||reducedMotion||stage==='done'||stage==='done-note') return;
    let alive=true; let t1=0; let t2=0;
    const loop=()=>{ t1=window.setTimeout(()=>{ if(!alive)return; setBlink(true);
      t2=window.setTimeout(()=>{ if(!alive)return; setBlink(false); loop(); },130);
    },2800+Math.random()*2000); };
    loop(); return ()=>{alive=false;window.clearTimeout(t1);window.clearTimeout(t2);setBlink(false);};
  },[running,reducedMotion,stage]);
  const w=size==='md'?36:28; const h=size==='md'?26:20;
  return <span aria-hidden="true" className="relative inline-block shrink-0" style={{width:w,height:h}}>
    {previous&&<img src={previous} alt="" decoding="async" draggable={false} className="absolute inset-0 w-full h-full object-contain" style={{opacity:0,transition:`opacity ${reducedMotion?120:180}ms ease-out`}}/>}
    <img src={current} alt="" decoding="async" draggable={false}
      className={`absolute inset-0 w-full h-full object-contain ${reducedMotion?'':MOVE[stage]}`}
      style={{opacity:1,transition:`opacity ${reducedMotion?120:180}ms ease-out, transform 130ms ease-out`,transform:blink?'scaleY(0.08)':undefined}}/>
  </span>;
};
