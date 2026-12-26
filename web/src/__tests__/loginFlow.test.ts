import {describe,it} from 'node:test';import assert from 'node:assert/strict';
import {shouldShowLogin,destinationAfterLogin,validateLoginInput,mapAuthError,loginWithEmail,loginWithGoogle,registerWithEmail,LOGIN_NAVIGATION} from '../services/loginFlow';
describe('login item4',()=>{
 it('hanya tampil bila resolved & belum login',()=>{assert.equal(shouldShowLogin({isAuthResolved:true,isAuthenticated:false}),true);assert.equal(shouldShowLogin({isAuthResolved:true,isAuthenticated:true}),false);assert.equal(shouldShowLogin({isAuthResolved:false,isAuthenticated:false}),false);});
 it('sukses+completed -> beranda',()=>assert.equal(destinationAfterLogin(true),'beranda'));
 it('sukses+belum -> onboarding',()=>assert.equal(destinationAfterLogin(false),'onboarding'));
 it('navigasi replace',()=>assert.equal(LOGIN_NAVIGATION.mode,'replace'));
 it('validasi email/password',()=>{assert.ok(validateLoginInput('x','123456'));assert.ok(validateLoginInput('a@b.co','123'));assert.equal(validateLoginInput('a@b.co','123456'),null);});
 it('error dipetakan ID',()=>{assert.match(mapAuthError(new Error('Invalid login credentials')),/salah/);assert.match(mapAuthError(new Error('provider is not enabled')),/Google belum/);});
 it('login email sukses/gagal',async()=>{const ok:any={auth:{signInWithPassword:async()=>({data:{user:{id:'u1'}},error:null})}};assert.deepEqual(await loginWithEmail(ok,'a@b.co','123456'),{ok:true,userId:'u1'});
   const bad:any={auth:{signInWithPassword:async()=>({data:{user:null},error:new Error('Invalid login credentials')})}};assert.equal((await loginWithEmail(bad,'a@b.co','123456')).ok,false);});
 it('google + register konfirmasi',async()=>{const c:any={auth:{signInWithOAuth:async(o:any)=>{assert.equal(o.provider,'google');return{error:null};},signUp:async()=>({data:{user:{id:'u2'},session:null},error:null})}};
   assert.equal((await loginWithGoogle(c)).ok,true);const r=await registerWithEmail(c,'a@b.co','123456');assert.equal(r.ok&&r.needsEmailConfirmation,true);});
});
import {cleanUsername,isValidUsername,usernameSuggestions,randomUsername,passwordStrength,checkUsernameAvailable} from '../services/loginFlow';
describe('login username + password (preview ACC)',()=>{
 it('clean + validasi username',()=>{assert.equal(cleanUsername('@Ferry.FSW!'),'ferry.fsw');assert.equal(isValidUsername('ferry.fsw'),true);assert.equal(isValidUsername('ab'),false);assert.equal(isValidUsername('1ferry'),false);});
 it('saran dari nama/email + acak valid',()=>{const s=usernameSuggestions('Sam','sam@mail.com',()=>0.5);assert.ok(s.length>=1&&s.every(isValidUsername));assert.ok(isValidUsername(randomUsername(()=>0.5)));});
 it('meter kekuatan 3 segmen',()=>{assert.equal(passwordStrength('abc').score,0);assert.equal(passwordStrength('Abcdefg1').score,3);assert.equal(passwordStrength('Abcdefgh').score,2);});
 it('ketersediaan via RPC + reserved + unknown',async()=>{
   const ok:any={rpc:async(fn:string,a:any)=>{assert.equal(fn,'username_available');assert.equal(a.candidate,'sam.nawak');return{data:true,error:null};}};
   assert.equal(await checkUsernameAvailable(ok,'sam.nawak'),'ok');
   const taken:any={rpc:async()=>({data:false,error:null})};
   assert.equal(await checkUsernameAvailable(taken,'sam.nawak'),'taken');
   assert.equal(await checkUsernameAvailable(ok,'ferry'),'taken');
   assert.equal(await checkUsernameAvailable(null,'sam.nawak'),'unknown');
   const broken:any={rpc:async()=>({data:null,error:new Error('function does not exist')})};
   assert.equal(await checkUsernameAvailable(broken,'sam.nawak'),'unknown');
 });
 it('register menyimpan username metadata + profil',async()=>{
   let meta:any;let row:any;
   const c:any={auth:{signUp:async(o:any)=>{meta=o.options.data;return{data:{user:{id:'u3'},session:{}},error:null};}},
     from:()=>({upsert:async(r:any)=>{row=r;return{error:null};}})};
   const r=await registerWithEmail(c,'a@b.co','Abcdefg1',{nickname:'Sam',username:'@Sam.Nawak'});
   assert.equal(r.ok,true);assert.equal(meta.username,'sam.nawak');assert.deepEqual(row,{id:'u3',username:'sam.nawak'});
 });
});

it('mapAuthError mempertahankan pesan Bahasa Indonesia dari adapter Firebase', () => {
  assert.equal(
    mapAuthError({ message: 'Email atau kata sandi belum cocok.' }),
    'Email atau kata sandi belum cocok.'
  );
  assert.equal(
    mapAuthError({ message: 'Login Google belum aktif di APK Android (menunggu google-services.json & plugin native). Untuk sementara gunakan Email & kata sandi.' }),
    'Login Google belum aktif di APK Android (menunggu google-services.json & plugin native). Untuk sementara gunakan Email & kata sandi.'
  );
  assert.equal(
    mapAuthError({ message: 'Username @itsmefsw khusus pemilik terverifikasi.' }),
    'Username @itsmefsw khusus pemilik terverifikasi.'
  );
});

import {evalPasswordStrength} from '../services/loginFlow';
describe('evalPasswordStrength 5 syarat (meter 5 segmen)',()=>{
 it('kosong & sebagian',()=>{
   assert.deepEqual(evalPasswordStrength(''),{len:false,up:false,lo:false,num:false,sym:false,score:0,label:'Belum diisi',match:false,valid:false});
   const p=evalPasswordStrength('Abcdefg1'); // tanpa simbol: dulu 3/3, kini 4/5
   assert.equal(p.score,4);assert.equal(p.sym,false);assert.equal(p.label,'Hampir Kuat');assert.equal(p.valid,false);
   assert.equal(passwordStrength('Abcdefg1').score,3); // lama dipertahankan
 });
 it('kuat 5/5 + konfirmasi',()=>{
   const p=evalPasswordStrength('Abcdefg1!','Abcdefg1!');
   assert.equal(p.score,5);assert.equal(p.label,'Kuat');assert.equal(p.match,true);assert.equal(p.valid,true);
   assert.equal(evalPasswordStrength('Abcdefg1!','beda').valid,false);
   assert.equal(evalPasswordStrength('Abcdefg1!').valid,false); // tanpa konfirmasi
   assert.equal(evalPasswordStrength('abcdefgh').score,2); // len+lo
   assert.equal(evalPasswordStrength('ABCDEFG1!').lo,false);
 });
});

import {readFileSync} from 'node:fs';
describe('parity Login v4: 8 sapaan + dot aksen',()=>{
 const view=readFileSync(new URL('../components/LoginView.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../components/nawak-login.css',import.meta.url),'utf8');
 it('8 sapaan sinkron ekspresi, acak tanpa mengulang terakhir, tap berganti',()=>{
   for(const t of ['Siap ngobrol,','Hai,','Ayo mulai,','Halo lagi,','Ada ide apa,','Gas ngobrol,','Siap bantu,','Yuk lanjut,']) assert.ok(view.includes(t),t);
   for(const e of ['happy','wink','excited','blissful','curiousUp','joyful','proud','aha']) assert.ok(view.includes(`expr: '${e}'`),e);
   assert.ok(view.includes("localStorage.getItem('nawak_last_greet')"));
   assert.ok(view.includes('onClick={cycleGreeting}'));
   assert.ok(!view.includes('Let&rsquo;s go'));
 });
 it('dot aksen CSS murni .52em, bukan karakter bulat, scale .88 saat form terbuka',()=>{
   assert.ok(view.includes('className="nawak-login__dot"'));
   assert.ok(css.includes('width:.52em;height:.52em'));
   assert.ok(css.includes('background:var(--nawak-login-accent,#FF8FAB)'));
   assert.ok(css.includes('.nawak-login.is-form-open h1 .nawak-login__dot{transform:scale(.88)}'));
   assert.ok(!css.includes(['color','mix'].join('-') + '('));
 });
 it('exports + import CSS dipertahankan',()=>{
   assert.ok(view.includes('export const BURGUNDY_KLASIK_VARS'));
   assert.ok(view.includes('export function LoginView'));
   assert.ok(view.includes('export interface LoginPaletteVars'));
   assert.ok(view.includes("import './nawak-login.css';"));
 });
});

describe('form reset / lupa kata sandi',()=>{
 const view=readFileSync(new URL('../components/LoginView.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../components/nawak-login.css',import.meta.url),'utf8');
 it('entry Lupa kata sandi jelas di form Masuk membuka view reset',()=>{
   assert.ok(view.includes("useState<'choices' | 'form' | 'reset'>"));
   assert.ok(view.includes('className="nawak-login__forgot"'));
   assert.ok(view.includes('onClick={openReset}'));
   assert.ok(css.includes('.nawak-login__forgot{'));
 });
 it('view reset: email prefilled, kirim tautan, sukses cek inbox, cooldown 30, kembali Log in',()=>{
   assert.ok(view.includes('<h2>Lupa kata sandi</h2>'));
   assert.ok(view.includes('id="reset-email"'));
   assert.ok(view.includes('Kirim tautan reset'));
   assert.ok(view.includes('Cek kotak masukmu'));
   assert.ok(view.includes('Kirim ulang tautan reset (${resetCooldown}s)'));
   assert.ok(view.includes('setResetCooldown(30)'));
   assert.ok(view.includes('Kembali ke Log in'));
   assert.ok(view.includes("viewRef.current === 'reset'"));
   assert.ok(css.includes('.nawak-login__reset-ok{'));
   assert.ok(!css.includes(['color','mix'].join('-') + '('));
 });
});

describe('pill suggest username sejajar satu baris',()=>{
 const css=readFileSync(new URL('../components/nawak-login.css',import.meta.url),'utf8');
 it('nowrap + scroll horizontal, tanpa flex-wrap bertumpuk',()=>{
   assert.ok(css.includes('.nawak-login__sugg{display:flex;gap:6px;flex-wrap:nowrap;'));
   assert.ok(css.includes('overflow-x:auto;overflow-y:hidden;scrollbar-width:none'));
   assert.ok(css.includes('.nawak-login__sugg::-webkit-scrollbar{display:none}'));
   assert.ok(!css.includes('.nawak-login__sugg{display:flex;gap:6px;flex-wrap:wrap'));
 });
 it('pill ukuran seragam, teks utuh tidak terpotong',()=>{
   assert.ok(css.includes('.nawak-login__sugg button{flex:0 0 auto;white-space:nowrap;'));
   assert.ok(css.includes('padding:7px 11px;font:inherit;font-size:.8rem'));
 });
});

describe('teks switch Sign up/Log in bold accent',()=>{
 const view=readFileSync(new URL('../components/LoginView.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../components/nawak-login.css',import.meta.url),'utf8');
 it('kata aksi dipisah span aksen, tap switch tetap',()=>{
   assert.ok(view.includes('Belum punya akun? <span className="nawak-login__switch-accent">Sign up</span>'));
   assert.ok(view.includes('Sudah punya akun? <span className="nawak-login__switch-accent">Log in</span>'));
   assert.ok(view.includes('Ingat kata sandimu? <span className="nawak-login__switch-accent">Log in</span>'));
   assert.ok(view.includes('onClick={switchMode}'));
 });
 it('teks dasar lebih kecil, aksen bold warna palet seperti Lupa kata sandi',()=>{
   assert.ok(css.includes('.nawak-login__switch{background:none;border:0;color:rgba(255,255,255,.72);'));
   assert.ok(css.includes('font-size:.88rem'));
   assert.ok(css.includes('.nawak-login__switch-accent{color:var(--nawak-login-accent,#FF8FAB);font-weight:700}'));
   assert.ok(!css.includes(['color','mix'].join('-') + '('));
 });
});
