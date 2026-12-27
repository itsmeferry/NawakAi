import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { classifyNgobrolTimelineTier, shouldSkipNgobrolTimeline, timelineEventsFromThinkingSteps, validateStudioOutput } from '../services/timeline';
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
