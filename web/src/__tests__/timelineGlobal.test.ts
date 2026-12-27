import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyNgobrolTimelineTier, dedupeTimelineEvents, shouldSkipNgobrolTimeline, timelineEventsFromThinkingSteps, validateStudioOutput } from '../services/timeline';
import type { TimelineEvent } from '../types/timeline';
import { resolveTimelineEyeExpr } from '../services/timelineEyes';

describe('timeline global', () => {
  it('Tier 0 skips pure greetings only', () => {
    for (const g of ['hai','hi','halo','selamat pagi','makasih','oke']) assert.equal(shouldSkipNgobrolTimeline({prompt:g,attachmentsCount:0}), true, g);
    assert.equal(classifyNgobrolTimelineTier({prompt:'Hai, rangkum teks ini',attachmentsCount:1}), 2);
    assert.equal(classifyNgobrolTimelineTier({prompt:'Apa itu fotosintesis?',attachmentsCount:0}), 1);
    assert.equal(classifyNgobrolTimelineTier({prompt:'@RisetWeb tren EV',attachmentsCount:0,hasSkillMention:true}), 2);
  });
  it('events end with Selesai and reveal 1-by-1', () => {
    const steps=[{id:'a',kind:'intent' as const,title:'Memahami',detail:'x'},{id:'b',kind:'compose' as const,title:'Menyusun',detail:'y'}];
    assert.equal(timelineEventsFromThinkingSteps(steps,{activeIndex:0}).filter(e=>e.type==='action').length,1);
    const done=timelineEventsFromThinkingSteps(steps,{complete:true,durationMs:1200});
    assert.equal(done[done.length-1].type,'done');
  });
  it('tidak ada node thought duplikat saat detail sama dengan judul', () => {
    // Kasus screenshot Ferry: summarize dengan detail = judul step pertama.
    const steps=[
      {id:'a',kind:'intent' as const,title:'Membaca konteks & lampiran dokumen...',detail:'Membaca konteks & lampiran dokumen...'},
      {id:'b',kind:'compose' as const,title:'Menyaring poin utama & tindak lanjut...',detail:'Menyaring poin utama & tindak lanjut...'},
    ];
    const events=timelineEventsFromThinkingSteps(steps,{complete:true,durationMs:1968});
    assert.equal(events.filter(e=>e.type==='thought').length,0);
    const labels=events.filter(e=>e.type==='action').map(e=>e.type==='action'?e.label:'');
    assert.equal(new Set(labels).size,labels.length);
    for (const e of events) if(e.type==='action') assert.equal(e.detail,undefined);
  });
  it('dedupe membuang thought lama yang sama dengan label action', () => {
    const legacy:TimelineEvent[]=[
      {id:'a-thought',type:'thought',text:'Membaca konteks & lampiran dokumen...',timestamp:1},
      {id:'a',type:'action',icon:'file',label:'Membaca konteks & lampiran dokumen',status:'done',timestamp:2},
      {id:'b-thought',type:'thought',text:'Catatan berbeda',timestamp:3},
      {id:'a',type:'action',icon:'file',label:'Duplikat id',status:'done',timestamp:4},
    ];
    const clean=dedupeTimelineEvents(legacy);
    assert.deepEqual(clean.map(e=>e.id),['a','b-thought']);
  });
  it('komponen timeline tanpa icon per node, chevron satu-satunya icon', () => {
    const src=readFileSync(new URL('../components/UnifiedThoughtTimeline.tsx',import.meta.url),'utf8');
    assert.ok(src.includes("import { ChevronDown } from 'lucide-react'"));
    for (const icon of ['CheckCircle2','FileCode2','Wrench','Search','Terminal','Film','ImageIcon','Monitor']) {
      assert.ok(!src.includes(icon), icon);
    }
    assert.ok(src.includes('nawak-tl-dot'));
    // Antrean reveal: node diungkap bertahap, bukan tampil sekaligus.
    assert.ok(src.includes('setRevealed'));
  });
  it('resolver mata 18px: 12 ekspresi dari teks/status/mode', () => {
    assert.equal(resolveTimelineEyeExpr('Memahami tujuan permintaan'),'intent');
    assert.equal(resolveTimelineEyeExpr('Menyusun jawaban'),'thought');
    assert.equal(resolveTimelineEyeExpr('Mencari sumber terbaru di web'),'search');
    assert.equal(resolveTimelineEyeExpr('Membaca konteks & lampiran dokumen...'),'file');
    assert.equal(resolveTimelineEyeExpr('Menulis screen Material 3 & state','running','studio'),'thought');
    assert.equal(resolveTimelineEyeExpr('Merancang arsitektur Jetpack Compose'),'thought');
    assert.equal(resolveTimelineEyeExpr('Membangun aplikasi Android'),'code');
    assert.equal(resolveTimelineEyeExpr('Files (1)','running','studio'),'creative');
    assert.equal(resolveTimelineEyeExpr('Membuat gambar logo'),'creative');
    assert.equal(resolveTimelineEyeExpr('Mendengarkan suara kamu'),'voice');
    assert.equal(resolveTimelineEyeExpr('Langkah apa pun','running','voice'),'voice');
    assert.equal(resolveTimelineEyeExpr('Memeriksa struktur & kerapian'),'validate');
    assert.equal(resolveTimelineEyeExpr('Memperbaiki hasil validasi'),'repair');
    assert.equal(resolveTimelineEyeExpr('Halo, siap membantu'),'greeting');
    assert.equal(resolveTimelineEyeExpr('Selesai','done'),'done');
    assert.equal(resolveTimelineEyeExpr('Gagal total','error'),'error');
    assert.equal(resolveTimelineEyeExpr('Perlu perbaikan','warning'),'repair');
    // Status menang atas teks.
    assert.equal(resolveTimelineEyeExpr('Mencari sumber','done'),'done');
  });
  it('mata header SVG 18px: slot 18x18, gap 10, garis sejajar 8.25px', () => {
    const loader=readFileSync(new URL('../components/TimelineEyesLoader.tsx',import.meta.url),'utf8');
    const css=readFileSync(new URL('../styles/nawak-timeline-eyes.css',import.meta.url),'utf8');
    const unified=readFileSync(new URL('../components/UnifiedThoughtTimeline.tsx',import.meta.url),'utf8');
    // SVG vektor, bukan sprite WebP lebar.
    assert.ok(loader.includes('viewBox="0 0 40 22"'));
    assert.ok(loader.includes('size = 18'));
    assert.ok(!loader.includes('.webp'));
    assert.ok(!loader.includes('eyes-thinking'));
    assert.ok(loader.includes('currentColor'));
    // Ukuran terkunci + geometri presisi.
    assert.ok(css.includes('width: 18px'));
    assert.ok(css.includes('height: 18px'));
    assert.ok(css.includes('gap: 10px'));
    assert.ok(css.includes('margin-left: 8.25px'));
    assert.ok(css.includes('padding-left: 16px'));
    // Gelap/terang + aksen voice/repair/error.
    assert.ok(css.includes('color: #ffffff'));
    assert.ok(css.includes('#1b1416'));
    assert.ok(css.includes('#ffb2be'));
    assert.ok(css.includes('#e69aa7'));
    // Reduced-motion tiga jalur: media query, dataset root, prop komponen.
    assert.ok(css.includes('prefers-reduced-motion: reduce'));
    assert.ok(css.includes('data-reduced-motion="true"'));
    assert.ok(css.includes('nwk-tl-reduced-motion'));
    // Zero fungsi campur CSS / ikon bintang empat di file baru.
    const banned=['color','mix'].join('-')+'(';
    for (const src of [loader,css]) {
      assert.ok(!src.includes(banned));
      assert.ok(!/sparkle/i.test(src));
    }
    // Terpasang di komponen bersama dengan mode per permukaan.
    assert.ok(unified.includes('size={18}'));
    assert.ok(unified.includes('nwk-tl-header'));
    assert.ok(unified.includes('nwk-tl-body'));
    const ngobrol=readFileSync(new URL('../components/NgobrolView.tsx',import.meta.url),'utf8');
    const studio=readFileSync(new URL('../components/StudioWorkspaceView.tsx',import.meta.url),'utf8');
    assert.equal(ngobrol.split('mode="ngobrol"').length-1,2);
    assert.equal(studio.split('mode="studio"').length-1,2);
  });
  it('validates studio game and language labels', () => {
    const bad=validateStudioOutput('game_2d',[{path:'index.html',lang:'html',content:'export const gameConfig = { speed: 1 };'}]);
    assert.ok(bad.length>=3);
    const good=validateStudioOutput('game_2d',[{path:'index.html',lang:'html',content:'<!doctype html><html><body><canvas id="c"></canvas><script>let score=0;const ctx=document.getElementById("c").getContext("2d");addEventListener("keydown",()=>score++);function loop(){requestAnimationFrame(loop)}loop();</script></body></html>'}]);
    assert.deepEqual(good,[]);
  });
});
