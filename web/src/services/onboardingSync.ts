/**
 * Sinkronisasi onboardingCompleted (checklist entry-flow item 3).
 * Sumber kebenaran: profil Supabase. Cache localStorage per userId
 * untuk cold start/offline. Server true menang atas cache false.
 * Selesai setup: cache langsung + kirim server; gagal/offline masuk
 * antrean retry per userId. Logout hanya menghapus cache sesi —
 * status onboarding server (dan cache per userId) tidak disentuh.
 * Key lama nawakai_vnext_phase1_v5 TIDAK diubah/dihapus di sini.
 */
export interface OnboardingStatus { onboardingCompleted: boolean; onboardingCompletedAt: string | null; }
export interface StorageLike { getItem(k:string):string|null; setItem(k:string,v:string):void; removeItem(k:string):void; }
export interface ProfileClientLike {
  fetchProfile(userId:string):Promise<OnboardingStatus|null>;
  upsertProfile(userId:string,status:OnboardingStatus):Promise<void>;
}
export const cacheKey=(userId:string)=>`nawakai_onboarding_v1:${userId}`;
export const retryKey=(userId:string)=>`nawakai_onboarding_retry_v1:${userId}`;

export function readCache(s:StorageLike,userId:string):OnboardingStatus|null{
  try{const r=s.getItem(cacheKey(userId));if(!r)return null;const p=JSON.parse(r);
    return {onboardingCompleted:p.onboardingCompleted===true,onboardingCompletedAt:p.onboardingCompletedAt??null};}catch{return null;}
}
export function writeCache(s:StorageLike,userId:string,st:OnboardingStatus){s.setItem(cacheKey(userId),JSON.stringify(st));}

/** Gabung cache+server: true dari mana pun menang (server true > cache false; cache true hasil selesai offline juga tidak diturunkan server false lama). */
export function mergeStatus(cache:OnboardingStatus|null,server:OnboardingStatus|null):OnboardingStatus{
  const done=Boolean(cache?.onboardingCompleted||server?.onboardingCompleted);
  const at=(server?.onboardingCompleted?server.onboardingCompletedAt:null)??(cache?.onboardingCompleted?cache.onboardingCompletedAt:null)??null;
  return {onboardingCompleted:done,onboardingCompletedAt:done?at:null};
}

export async function loadOnboardingStatus(opts:{storage:StorageLike;client:ProfileClientLike|null;userId:string}):Promise<OnboardingStatus>{
  const cache=readCache(opts.storage,opts.userId);
  if(!opts.client) return cache??{onboardingCompleted:false,onboardingCompletedAt:null};
  try{
    const server=await opts.client.fetchProfile(opts.userId);
    const merged=mergeStatus(cache,server);
    writeCache(opts.storage,opts.userId,merged);
    // Cache true tapi server belum: dorong ke server (retry offline sebelumnya).
    if(merged.onboardingCompleted&&!server?.onboardingCompleted){
      try{await opts.client.upsertProfile(opts.userId,merged);opts.storage.removeItem(retryKey(opts.userId));}
      catch{opts.storage.setItem(retryKey(opts.userId),JSON.stringify(merged));}
    }
    return merged;
  }catch{ // offline: pakai cache, jangan blokir masuk Beranda
    return cache??{onboardingCompleted:false,onboardingCompletedAt:null};
  }
}

export async function markOnboardingCompleted(opts:{storage:StorageLike;client:ProfileClientLike|null;userId:string;now?:()=>Date}):Promise<OnboardingStatus>{
  const existing=readCache(opts.storage,opts.userId);
  const st:OnboardingStatus={onboardingCompleted:true,onboardingCompletedAt:existing?.onboardingCompletedAt??(opts.now??(()=>new Date()))().toISOString()};
  writeCache(opts.storage,opts.userId,st); // langsung, sebelum jaringan
  if(!opts.client){opts.storage.setItem(retryKey(opts.userId),JSON.stringify(st));return st;}
  try{await opts.client.upsertProfile(opts.userId,st);opts.storage.removeItem(retryKey(opts.userId));}
  catch{opts.storage.setItem(retryKey(opts.userId),JSON.stringify(st));} // retry saat online/berikutnya
  return st;
}

/** Panggil saat online/login: kirim antrean retry bila ada. */
export async function flushOnboardingRetry(opts:{storage:StorageLike;client:ProfileClientLike;userId:string}):Promise<boolean>{
  const r=opts.storage.getItem(retryKey(opts.userId));if(!r)return true;
  try{await opts.client.upsertProfile(opts.userId,JSON.parse(r));opts.storage.removeItem(retryKey(opts.userId));return true;}
  catch{return false;}
}

/** Logout: hapus cache SESI saja. onboardingCompleted server+cache per userId tetap. */
export function clearSessionCacheOnly(storage:StorageLike,sessionKeys:string[]){
  for(const k of sessionKeys) storage.removeItem(k);
}

/** Adapter supabase-js: tabel public.profiles (lihat migrasi 006). */
export function createProfileClient(client:any):ProfileClientLike{
  return {
    async fetchProfile(userId){
      const {data,error}=await client.from('profiles').select('onboarding_completed,onboarding_completed_at').eq('id',userId).maybeSingle();
      if(error) throw error; if(!data) return null;
      return {onboardingCompleted:data.onboarding_completed===true,onboardingCompletedAt:data.onboarding_completed_at??null};
    },
    async upsertProfile(userId,st){
      const {error}=await client.from('profiles').upsert({id:userId,onboarding_completed:st.onboardingCompleted,onboarding_completed_at:st.onboardingCompletedAt},{onConflict:'id'});
      if(error) throw error;
    },
  };
}


/** Adapter Cloud Firestore: koleksi users/{uid} (migrasi Firebase). */
export function createFirestoreProfileClient(
  db: import('firebase/firestore').Firestore,
  auth: import('firebase/auth').Auth,
  deps: {
    getProfileDoc: (db: import('firebase/firestore').Firestore, uid: string) => Promise<OnboardingStatus | null>;
    markCompletedDoc: (
      db: import('firebase/firestore').Firestore,
      auth: import('firebase/auth').Auth,
      uid: string
    ) => Promise<void>;
  }
): ProfileClientLike {
  return {
    fetchProfile(userId) {
      return deps.getProfileDoc(db, userId);
    },
    async upsertProfile(userId, st) {
      if (st.onboardingCompleted) {
        await deps.markCompletedDoc(db, auth, userId);
      }
    },
  };
}
