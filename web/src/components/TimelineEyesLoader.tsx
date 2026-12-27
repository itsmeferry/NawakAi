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
/**
 * Arah pandang per tahap (px, px, derajat). Gerakan memakai spring rAF di
 * wrapper gaze, kedip di wrapper terpisah, dan pergantian ekspresi crossfade
 * dua layer gambar — ketiganya tidak pernah menimpa transform satu sama lain.
 */
const GAZE: Record<TimelineEyeStage,{x:number;y:number;r:number}> = {
  intent:{x:-2,y:0,r:-2}, thought:{x:3,y:-1.5,r:2}, search:{x:-3,y:-2,r:-2},
  file:{x:3,y:0,r:2}, code:{x:2,y:1,r:1.4}, tool:{x:-2,y:1.5,r:-1.4},
  image:{x:-2,y:1.5,r:-1.4}, video:{x:-2,y:1.5,r:-1.4}, terminal:{x:-2,y:1.5,r:-1.4},
  validate:{x:0,y:-1,r:0}, warning:{x:0,y:0,r:0}, done:{x:0,y:0,r:0}, 'done-note':{x:0,y:0,r:0},
};

export const TimelineEyesLoader:React.FC<{stage:TimelineEyeStage;running?:boolean;reducedMotion?:boolean;variant?:'webp-white'|'webp-navy';size?:'sm'|'md'}>=({stage,running=false,reducedMotion=false,variant='webp-white',size='sm'})=>{
  const src=`/assets/nawakai/eyes/${variant}/${TIMELINE_EYE_FILES[stage]}`;
  // Dua layer gambar bergantian: layer belakang dimuat ekspresi baru lalu
  // di-fade masuk, layer depan di-fade keluar (morph halus, bukan patah).
  const [layers,setLayers]=useState<{a:string;b:string;show:'a'|'b'}>({a:src,b:src,show:'a'});
  const [blink,setBlink]=useState(false);
  const gazeRef=useRef<HTMLSpanElement|null>(null);
  const motion=useRef({x:0,y:0,r:0,vx:0,vy:0,vr:0});

  useEffect(()=>{preloadTimelineEyes(variant);},[variant]);
  useEffect(()=>{
    setLayers(prev=>{
      const shown=prev.show==='a'?prev.a:prev.b;
      if(shown===src) return prev;
      return prev.show==='a'?{a:prev.a,b:src,show:'b'}:{a:src,b:prev.b,show:'a'};
    });
  },[src]);

  // Gaze spring + napas halus; berhenti sendiri saat sudah tenang dan selesai.
  useEffect(()=>{
    const el=gazeRef.current; if(!el) return;
    if(reducedMotion){ el.style.transform=''; motion.current={x:0,y:0,r:0,vx:0,vy:0,vr:0}; return; }
    const target=GAZE[stage]; let raf=0; let alive=true;
    const tick=()=>{
      if(!alive) return;
      const m=motion.current; const k=0.045; const d=0.82;
      m.vx=(m.vx+(target.x-m.x)*k)*d; m.vy=(m.vy+(target.y-m.y)*k)*d; m.vr=(m.vr+(target.r-m.r)*k)*d;
      m.x+=m.vx; m.y+=m.vy; m.r+=m.vr;
      const breathe=running?Math.sin(performance.now()/1400)*0.7:0;
      el.style.transform=`translate3d(${m.x.toFixed(2)}px,${(m.y+breathe).toFixed(2)}px,0) rotate(${m.r.toFixed(2)}deg)`;
      const settled=Math.abs(target.x-m.x)+Math.abs(target.y-m.y)+Math.abs(target.r-m.r)<0.05
        &&Math.abs(m.vx)+Math.abs(m.vy)+Math.abs(m.vr)<0.05;
      if(running||!settled) raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return ()=>{alive=false;cancelAnimationFrame(raf);};
  },[stage,running,reducedMotion]);

  useEffect(()=>{
    if(!running||reducedMotion||stage==='done'||stage==='done-note') return;
    let alive=true; let t1=0; let t2=0;
    const loop=()=>{ t1=window.setTimeout(()=>{ if(!alive)return; setBlink(true);
      t2=window.setTimeout(()=>{ if(!alive)return; setBlink(false); loop(); },115);
    },2400+Math.random()*2200); };
    loop(); return ()=>{alive=false;window.clearTimeout(t1);window.clearTimeout(t2);setBlink(false);};
  },[running,reducedMotion,stage]);

  // Wadah 48x36 (sm). Tinggi gambar dikunci, lebar mengikuti rasio asli
  // ekspresi dan dibatasi lebar wadah — bentuk tidak gepeng, tidak menyusut.
  const boxW=size==='md'?56:48; const boxH=size==='md'?42:36; const imgH=size==='md'?36:31;
  const fade=reducedMotion?0:380;
  const imgStyle=(visible:boolean):React.CSSProperties=>({
    position:'absolute',left:'50%',top:'50%',height:imgH,width:'auto',maxWidth:boxW,
    objectFit:'contain',transform:'translate(-50%,-50%)',pointerEvents:'none',
    opacity:visible?1:0,transition:`opacity ${fade}ms ease`,
  });
  return <span aria-hidden="true" className="relative inline-block shrink-0" style={{width:boxW,height:boxH}}>
    <span ref={gazeRef} className="absolute inset-0 block" style={{willChange:'transform'}}>
      <span className="absolute inset-0 block" style={{
        transformOrigin:'50% 55%',
        transform:blink?'scaleY(0.12)':'scaleY(1)',
        transition:blink?'transform 90ms ease-in':'transform 160ms ease-out',
      }}>
        <img src={layers.a} alt="" decoding="async" draggable={false} style={imgStyle(layers.show==='a')}/>
        <img src={layers.b} alt="" decoding="async" draggable={false} style={imgStyle(layers.show==='b')}/>
      </span>
    </span>
  </span>;
};
