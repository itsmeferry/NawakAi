import { Capacitor, registerPlugin } from '@capacitor/core';
interface NawakBiometricPlugin { isAvailable(): Promise<{available:boolean;reason?:string}>; authenticate(o:{title:string;subtitle:string}): Promise<{success:boolean}>; }
const NativeBiometric = registerPlugin<NawakBiometricPlugin>('NawakBiometric');
const KEY='nawakai_app_lock_v1';
export interface AppLockState{biometricEnabled:boolean;pinHash?:string;pinSalt?:string}
export const loadAppLock=():AppLockState=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return{biometricEnabled:false}}};
const save=(s:AppLockState)=>localStorage.setItem(KEY,JSON.stringify(s));
export const isPinSet=()=>Boolean(loadAppLock().pinHash);
export async function hashPin(pin:string,salt:string):Promise<string>{const data=new TextEncoder().encode(`${salt}:${pin}`);const buf=await crypto.subtle.digest('SHA-256',data);return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');}
export async function setPin(pin:string){if(!/^\d{6}$/.test(pin))throw new Error('PIN harus 6 digit angka.');const salt=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');save({...loadAppLock(),pinSalt:salt,pinHash:await hashPin(pin,salt)});}
export async function verifyPin(pin:string){const s=loadAppLock();if(!s.pinHash||!s.pinSalt)return false;return (await hashPin(pin,s.pinSalt))===s.pinHash;}
export function clearPin(){const s=loadAppLock();delete s.pinHash;delete s.pinSalt;save(s);}
export async function biometricAvailable(){if(!Capacitor.isNativePlatform())return{available:false,reason:'Biometrik hanya tersedia di aplikasi Android.'};try{return await NativeBiometric.isAvailable()}catch{return{available:false,reason:'Biometrik tidak tersedia di perangkat ini.'}}}
export async function authenticateBiometric(){if(!Capacitor.isNativePlatform())throw new Error('Biometrik hanya tersedia di aplikasi Android.');const r=await NativeBiometric.authenticate({title:'Buka NawakAi',subtitle:'Verifikasi sidik jari / wajah'});return r.success;}
export async function setBiometricEnabled(on:boolean){if(on){const a=await biometricAvailable();if(!a.available)throw new Error(a.reason||'Biometrik tidak tersedia.');if(!(await authenticateBiometric()))throw new Error('Verifikasi biometrik dibatalkan.');}save({...loadAppLock(),biometricEnabled:on});}
