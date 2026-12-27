import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { classifyNgobrolTimelineTier, dedupeTimelineEvents, shouldSkipNgobrolTimeline, timelineEventsFromThinkingSteps, validateStudioOutput } from '../services/timeline';
import type { TimelineEvent } from '../types/timeline';
import { TIMELINE_EYE_FILES } from '../components/TimelineEyesLoader';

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
  it('mata loader proporsional dan berlayer gaze/blink/crossfade', () => {
    const src=readFileSync(new URL('../components/TimelineEyesLoader.tsx',import.meta.url),'utf8');
    // Tinggi gambar dikunci, lebar mengikuti rasio asli dibatasi wadah 48x36.
    assert.ok(src.includes('height:imgH'));
    assert.ok(src.includes('maxWidth:boxW'));
    assert.ok(src.includes("size==='md'?56:48"));
    // Gaze spring rAF + blink wrapper terpisah + dua layer crossfade.
    assert.ok(src.includes('requestAnimationFrame'));
    assert.ok(src.includes('scaleY(0.12)'));
    assert.ok(src.includes('layers.show'));
  });
  it('validates studio game and language labels', () => {
    const bad=validateStudioOutput('game_2d',[{path:'index.html',lang:'html',content:'export const gameConfig = { speed: 1 };'}]);
    assert.ok(bad.length>=3);
    const good=validateStudioOutput('game_2d',[{path:'index.html',lang:'html',content:'<!doctype html><html><body><canvas id="c"></canvas><script>let score=0;const ctx=document.getElementById("c").getContext("2d");addEventListener("keydown",()=>score++);function loop(){requestAnimationFrame(loop)}loop();</script></body></html>'}]);
    assert.deepEqual(good,[]);
  });
  it('eyes loader uses central asset location, no eyes-thinking folder', () => {
    const src=readFileSync(new URL('../components/TimelineEyesLoader.tsx',import.meta.url),'utf8');
    assert.ok(src.includes('/assets/nawakai/eyes/'));
    assert.ok(!src.includes('eyes-thinking'));
    for (const f of new Set(Object.values(TIMELINE_EYE_FILES))) {
      assert.ok(existsSync(new URL(`../../public/assets/nawakai/eyes/webp-white/${f}`,import.meta.url)), f);
      assert.ok(existsSync(new URL(`../../public/assets/nawakai/eyes/webp-navy/${f}`,import.meta.url)), f);
    }
  });
});
