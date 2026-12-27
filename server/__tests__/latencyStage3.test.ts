import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { PLANNER_TIMEOUTS_MS, PLANNER_TOTAL_BUDGET_MS } from '../reasoningEngine.ts';

describe('latensi tahap 3', () => {
  it('timeout planner per provider terbatasi', () => {
    for (const ms of Object.values(PLANNER_TIMEOUTS_MS)) assert.ok(ms <= 6000);
    assert.ok(PLANNER_TOTAL_BUDGET_MS <= 6000);
  });
  it('template dan memory retrieval paralel di orchestrator', () => {
    const src = readFileSync(new URL('../orchestrator.ts', import.meta.url), 'utf8');
    assert.ok(src.indexOf('const memoryPromise = buildOptInMemoryBlock') < src.indexOf('await pickBestAutoTemplate'));
    assert.ok(src.includes('const memory = await memoryPromise;'));
  });
  it('anggaran total planner menghentikan rantai fallback', () => {
    const src = readFileSync(new URL('../reasoningEngine.ts', import.meta.url), 'utf8');
    assert.ok(src.includes('planner:BUDGET_EXCEEDED'));
  });
});
