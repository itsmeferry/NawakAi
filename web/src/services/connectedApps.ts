// P6 aplikasi terhubung: jalur resmi perangkat, opt-in per aplikasi,
// data hanya dibaca saat pengguna menekan aksi dan tidak disimpan server.
export type ConnectedAppId = 'kontak' | 'kalender' | 'berkas' | 'bagikan' | 'papan-klip';
export interface ConnectedAppDef { id: ConnectedAppId; title: string; desc: string; action: string; }
export const CONNECTED_APPS: ConnectedAppDef[] = [
  { id:'kontak', title:'Kontak perangkat', desc:'Pilih kontak lewat pemilih resmi perangkat. Hanya kontak yang dipilih yang terlihat.', action:'Pilih kontak' },
  { id:'kalender', title:'Kalender (.ics)', desc:'Impor berkas kalender .ics yang kamu pilih; ringkasannya tampil di sini, tidak diunggah.', action:'Impor .ics' },
  { id:'berkas', title:'Berkas perangkat', desc:'Pilih berkas lewat pemilih resmi; nama dan ukuran dibaca, isi tidak disimpan diam-diam.', action:'Pilih berkas' },
  { id:'bagikan', title:'Bagikan ke aplikasi lain', desc:'Kirim teks lewat lembar bagikan resmi perangkat ke aplikasi pilihanmu.', action:'Bagikan teks' },
  { id:'papan-klip', title:'Papan klip', desc:'Baca papan klip hanya saat kamu menekan tombol, setelah izin perangkat.', action:'Baca papan klip' },
];
const KEY='nawakai_connected_apps_optin_v1';
export function loadOptIns(storage: Pick<Storage,'getItem'> | null = typeof localStorage!=='undefined'?localStorage:null): Record<string,boolean> {
  try { const raw=storage?.getItem(KEY); const v=raw?JSON.parse(raw):{}; return v&&typeof v==='object'?v:{}; } catch { return {}; }
}
export function saveOptIns(v:Record<string,boolean>, storage: Pick<Storage,'setItem'> | null = typeof localStorage!=='undefined'?localStorage:null){ try{storage?.setItem(KEY,JSON.stringify(v));}catch{} }
export function parseIcsSummary(text:string): {events:number; titles:string[]} {
  const titles=[...text.matchAll(/^SUMMARY(?:;[^:]*)?:(.*)$/gim)].map(m=>m[1].trim()).filter(Boolean);
  return { events:(text.match(/BEGIN:VEVENT/g)||[]).length, titles:titles.slice(0,5) };
}
export function appAvailable(id:ConnectedAppId, nav:any = typeof navigator!=='undefined'?navigator:undefined): boolean {
  if(!nav) return false;
  if(id==='kontak') return Boolean(nav.contacts?.select);
  if(id==='bagikan') return Boolean(nav.share);
  if(id==='papan-klip') return Boolean(nav.clipboard?.readText);
  return true; // kalender/berkas memakai pemilih berkas standar
}
