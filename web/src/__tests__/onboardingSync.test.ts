import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cacheKey, clearSessionCacheOnly, flushOnboardingRetry, loadOnboardingStatus, markOnboardingCompleted, mergeStatus, readCache, retryKey, writeCache, type ProfileClientLike, type StorageLike } from '../services/onboardingSync.ts';
function mem():StorageLike&{m:Map<string,string>}{const m=new Map<string,string>();return{m,getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,v)},removeItem:k=>{m.delete(k)}};}
const client=(server:any,upsertImpl?:any):ProfileClientLike=>({fetchProfile:async()=>server,upsertProfile:upsertImpl??(async()=>{})});

test('server true menang atas cache false (akun lama HP baru)',async()=>{
  const s=mem();writeCache(s,'u1',{onboardingCompleted:false,onboardingCompletedAt:null});
  const st=await loadOnboardingStatus({storage:s,userId:'u1',client:client({onboardingCompleted:true,onboardingCompletedAt:'2026-01-01T00:00:00Z'})});
  assert.equal(st.onboardingCompleted,true);assert.equal(readCache(s,'u1')?.onboardingCompleted,true);});
test('cache per userId tidak bocor antar akun',async()=>{
  const s=mem();writeCache(s,'u1',{onboardingCompleted:true,onboardingCompletedAt:'x'});
  const st=await loadOnboardingStatus({storage:s,userId:'u2',client:null});
  assert.equal(st.onboardingCompleted,false);assert.ok(s.getItem(cacheKey('u1')));});
test('offline: pakai cache, tidak blokir',async()=>{
  const s=mem();writeCache(s,'u1',{onboardingCompleted:true,onboardingCompletedAt:'x'});
  const bad:ProfileClientLike={fetchProfile:async()=>{throw new Error('offline')},upsertProfile:async()=>{}};
  assert.equal((await loadOnboardingStatus({storage:s,userId:'u1',client:bad})).onboardingCompleted,true);});
test('selesai setup: cache langsung + kirim server',async()=>{
  const s=mem();let sent:any=null;
  const st=await markOnboardingCompleted({storage:s,userId:'u1',client:client(null,async(_u:string,v:any)=>{sent=v}),now:()=>new Date('2026-12-25T00:00:00Z')});
  assert.equal(st.onboardingCompletedAt,'2026-12-25T00:00:00.000Z');assert.equal(sent.onboardingCompleted,true);
  assert.equal(readCache(s,'u1')?.onboardingCompleted,true);assert.equal(s.getItem(retryKey('u1')),null);});
test('selesai saat offline: antre retry, flush saat online',async()=>{
  const s=mem();const bad=client(null,async()=>{throw new Error('offline')});
  await markOnboardingCompleted({storage:s,userId:'u1',client:bad});
  assert.ok(s.getItem(retryKey('u1')));assert.equal(readCache(s,'u1')?.onboardingCompleted,true);
  assert.equal(await flushOnboardingRetry({storage:s,userId:'u1',client:client(null)}),true);
  assert.equal(s.getItem(retryKey('u1')),null);});
test('cache true + server false lama: dorong ke server, tidak diturunkan',async()=>{
  const s=mem();writeCache(s,'u1',{onboardingCompleted:true,onboardingCompletedAt:'x'});let sent=false;
  const st=await loadOnboardingStatus({storage:s,userId:'u1',client:client({onboardingCompleted:false,onboardingCompletedAt:null},async()=>{sent=true})});
  assert.equal(st.onboardingCompleted,true);assert.equal(sent,true);});
test('logout hanya hapus cache sesi, status onboarding tetap',()=>{
  const s=mem();writeCache(s,'u1',{onboardingCompleted:true,onboardingCompletedAt:'x'});s.setItem('sb-session','tok');
  clearSessionCacheOnly(s,['sb-session']);
  assert.equal(s.getItem('sb-session'),null);assert.equal(readCache(s,'u1')?.onboardingCompleted,true);});
test('mergeStatus matriks dasar',()=>{
  assert.equal(mergeStatus(null,null).onboardingCompleted,false);
  assert.equal(mergeStatus({onboardingCompleted:false,onboardingCompletedAt:null},{onboardingCompleted:true,onboardingCompletedAt:'y'}).onboardingCompletedAt,'y');});
