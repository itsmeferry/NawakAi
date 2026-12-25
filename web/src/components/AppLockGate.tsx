import React,{useEffect,useRef,useState} from 'react';
import {authenticateBiometric,isPinSet,loadAppLock,verifyPin} from '../services/appLock';
export const AppLockGate:React.FC<{children:React.ReactNode}>=({children})=>{
 const [locked,setLocked]=useState(()=>{const s=loadAppLock();return s.biometricEnabled||isPinSet();});
 const [pin,setPin]=useState('');const [err,setErr]=useState('');const hiddenAt=useRef(0);
 useEffect(()=>{const onVis=()=>{if(document.hidden)hiddenAt.current=Date.now();else if(hiddenAt.current&&(loadAppLock().biometricEnabled||isPinSet()))setLocked(true);};
  document.addEventListener('visibilitychange',onVis);return()=>document.removeEventListener('visibilitychange',onVis);},[]);
 useEffect(()=>{if(locked&&loadAppLock().biometricEnabled){authenticateBiometric().then(ok=>{if(ok)setLocked(false)}).catch(()=>{});}},[locked]);
 if(!locked)return<>{children}</>;
 return(<div style={{position:'fixed',inset:0,zIndex:9999,background:'#000',color:'#fff',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:16,padding:24}}>
  <h2>NawakAi Terkunci</h2><p>Masukkan PIN 6 digit atau gunakan biometrik.</p>
  <input type="password" inputMode="numeric" maxLength={6} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,''))} placeholder="••••••" style={{fontSize:24,textAlign:'center',borderRadius:16,padding:12}}/>
  {err&&<p role="alert">{err}</p>}
  <button disabled={pin.length<6} onClick={async()=>{if(await verifyPin(pin)){setPin('');setLocked(false);}else setErr('PIN salah. Coba lagi.');}}>Buka</button>
  {loadAppLock().biometricEnabled&&<button onClick={async()=>{try{if(await authenticateBiometric())setLocked(false);}catch{setErr('Biometrik dibatalkan, gunakan PIN.');}}}>Gunakan Biometrik</button>}
 </div>);
};
