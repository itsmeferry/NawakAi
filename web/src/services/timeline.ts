
import type { StudioProjectKind, TimelineEvent, TimelineIcon } from '../types/timeline';
import type { ThinkingStep } from '../types/nawakai';

export const INSTANT_GREETING_OR_ACK_RE = /^(?:halo+|hai+|hi+|hey+|helo+|hello+|p+|ping|yo+|selamat\s+(?:pagi|siang|sore|malam)|pagi|siang|sore|malam|assalamu['’]?alaikum|salam|makasih(?:\s+(?:banyak|ya|kak|min|nawak))?|terima\s+kasih(?:\s+banyak)?|thanks|thank\s+you|thx|ok+|oke+|okay|sip+|siap+|noted|mantap|keren|gas|bagus|oh+|aha+|hmm+)[\s!.,?🙏😊👍]*$/i;

export function shouldSkipNgobrolTimeline(params:{prompt:string;attachmentsCount:number;toolMode?:string|null;hasSkillMention?:boolean}):boolean{
  if(params.attachmentsCount>0||params.toolMode||params.hasSkillMention) return false;
  const clean=params.prompt.trim();
  return Boolean(clean&&clean.length<=40&&INSTANT_GREETING_OR_ACK_RE.test(clean));
}
export function classifyNgobrolTimelineTier(params:{prompt:string;attachmentsCount:number;toolMode?:string|null;hasSkillMention?:boolean;thinkingAgent?:boolean}):0|1|2{
  if(shouldSkipNgobrolTimeline(params)) return 0;
  if(params.attachmentsCount>0||params.toolMode||params.hasSkillMention||params.thinkingAgent) return 2;
  return 1;
}
const iconForStep=(s:ThinkingStep):TimelineIcon=>{
  const t=`${s.title} ${s.detail}`.toLowerCase();
  if(/gambar|image|visual/.test(t)) return 'image';
  if(/video|klip/.test(t)) return 'video';
  if(/riset|mencari|referensi|sumber/.test(t)) return 'search';
  if(/lampiran|berkas|dokumen|file/.test(t)) return 'file';
  if(/kode|canvas|studio|struktur/.test(t)) return 'code';
  if(/periksa|validasi|cek/.test(t)) return 'check';
  return s.kind==='tool'?'wrench':'check';
};
const normalizeTimelineText=(value?:string):string=>(value??'').trim().toLowerCase().replace(/(?:\.\.\.|…)+$/,'').replace(/\s+/g,' ');
/**
 * Buang node `thought` lama yang teksnya sama dengan label/detail node action
 * (data tersimpan dari versi sebelumnya bisa memuat duplikat itu), serta
 * duplikat id, tanpa mengubah urutan event lain.
 */
export function dedupeTimelineEvents(events:TimelineEvent[]):TimelineEvent[]{
  const actionTexts=new Set<string>();
  for(const ev of events){
    if(ev.type!=='action') continue;
    actionTexts.add(normalizeTimelineText(ev.label));
    if(ev.detail) actionTexts.add(normalizeTimelineText(ev.detail));
  }
  const seenIds=new Set<string>();
  return events.filter(ev=>{
    if(seenIds.has(ev.id)) return false;
    seenIds.add(ev.id);
    if(ev.type==='thought'&&actionTexts.has(normalizeTimelineText(ev.text))) return false;
    return true;
  });
}
export function timelineEventsFromThinkingSteps(steps:ThinkingStep[],opts:{activeIndex?:number;complete?:boolean;durationMs?:number;warning?:boolean}={}):TimelineEvent[]{
  const now=Date.now(); const active=opts.activeIndex??steps.length-1;
  const events:TimelineEvent[]=[];
  steps.forEach((s,i)=>{
    if(!opts.complete&&i>active) return;
    // Tanpa node `thought` terpisah: detail tampil di bawah node action aktif,
    // jadi judul yang sama tidak pernah muncul dua kali.
    const detail=normalizeTimelineText(s.detail)!==normalizeTimelineText(s.title)?s.detail:undefined;
    events.push({id:s.id,type:'action',icon:iconForStep(s),label:s.title,detail,status:opts.complete||i<active?'done':'running',timestamp:now+i+1});
  });
  if(opts.complete) events.push({id:'timeline-done',type:'done',label:opts.warning?'Selesai dengan catatan':'Selesai',durationMs:opts.durationMs??0,timestamp:now+steps.length+2});
  return events;
}
export function timelineSummary(events:TimelineEvent[],fallback='Memproses permintaan'):string{
  const done=events.find(e=>e.type==='done');
  const actions=events.filter(e=>e.type==='action');
  const last=actions[actions.length-1];
  if(done&&last&&last.type==='action') return last.label.replace(/\.\.\.$/,'');
  return last&&last.type==='action'?last.label:fallback;
}
export function classifyStudioProjectKind(prompt:string,files:Array<{path:string;lang?:string}>=[]):StudioProjectKind{
  const p=prompt.toLowerCase(); const paths=files.map(f=>f.path.toLowerCase()).join(' ');
  if(/game|2d|platformer|arcade|tetris|snake|roblox/.test(p)) return 'game_2d';
  if(/android|kotlin|compose|jetpack|apk/.test(p)||/\.kt\b/.test(paths)) return 'android_kotlin';
  if(/dashboard|admin|analitik|grafik/.test(p)) return 'dashboard';
  if(/landing/.test(p)) return 'landing_page';
  if(/backend|api|endpoint|server/.test(p)) return 'backend_api';
  if(/react|pwa|tsx|jsx/.test(p)||/\.(tsx|jsx)\b/.test(paths)) return 'react_pwa';
  if(/ubah|revisi|perbaiki|ganti|tambah|edit/.test(p)&&files.length<=2) return 'code_revision';
  return 'web_app';
}
export interface StudioOutputFile{path:string;lang:string;content:string}
const langMismatch=(f:StudioOutputFile):boolean=>{
  const lang=f.lang.toLowerCase(); const c=f.content.trim();
  if(lang==='html') return !/<(!doctype|html|head|body|div|main|section|canvas|button|script|style)\b/i.test(c);
  if(['js','javascript','ts','typescript','tsx','jsx'].includes(lang)) return /^<!doctype html|^<html/i.test(c);
  if(['kotlin','kt'].includes(lang)) return !/\b(fun|class|object|package|import)\b/.test(c);
  return false;
};
export function validateStudioOutput(kind:StudioProjectKind,files:StudioOutputFile[]):string[]{
  const issues:string[]=[]; const all=files.map(f=>f.content).join('\n');
  if(files.length===0) issues.push('Tidak ada berkas kode pada output.');
  for(const f of files){
    if(langMismatch(f)) issues.push(`Label bahasa ${f.lang} tidak cocok dengan isi ${f.path}.`);
    if(/\/\/\s*\.\.\.\s*(sisanya|rest)|<!--\s*\.\.\./i.test(f.content)) issues.push(`Placeholder kosong pada ${f.path}.`);
    if(f.content.trim().length<40) issues.push(`Isi ${f.path} terlalu pendek/snippet.`);
  }
  if(kind==='game_2d'){
    if(!/<canvas|createElement\(['"]canvas|getContext\(/.test(all)) issues.push('Game belum punya canvas/arena.');
    if(!/requestAnimationFrame|setInterval/.test(all)) issues.push('Game belum punya game loop.');
    if(!/addEventListener\(['"](keydown|touch|click|pointer)|onkeydown|ontouch/.test(all)) issues.push('Game belum punya kontrol input.');
    if(!/score|skor/i.test(all)) issues.push('Game belum punya skor.');
  }
  if(['web_app','landing_page','dashboard'].includes(kind)&&!files.some(f=>/index\.html$/i.test(f.path)||/\.(tsx|jsx)$/i.test(f.path))) issues.push('Belum ada entry index.html/komponen utama.');
  if(kind==='react_pwa'&&!/export\s+(default\s+)?(function|const|class)|function\s+[A-Z]/.test(all)) issues.push('Komponen React utama belum lengkap.');
  if(kind==='android_kotlin'&&!/fun\s+[A-Z]|@Composable|class\s+\w+/.test(all)) issues.push('Struktur Kotlin/Compose belum lengkap.');
  if(kind==='backend_api'&&!/(app|router)\.(get|post|put|delete|patch)|export\s+(async\s+)?function\s+(GET|POST|PUT|DELETE)/.test(all)) issues.push('Endpoint/handler API belum utuh.');
  const braces=(all.match(/{/g)||[]).length-(all.match(/}/g)||[]).length;
  if(Math.abs(braces)>2) issues.push('Kurung kurawal tidak seimbang.');
  return [...new Set(issues)];
}
