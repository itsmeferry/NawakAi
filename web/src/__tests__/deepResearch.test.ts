import assert from 'node:assert/strict';
import test from 'node:test';
import { isDeepResearchPlanValid, moveDeepResearchStep } from '../services/deepResearch.ts';

const step = (title: string, query: string) => ({ id: title, title, query });

test('P2 klien: rencana sah 1-8 langkah judul+pencarian terisi', () => {
  assert.equal(isDeepResearchPlanValid([step('Harga', 'harga panel')]), true);
  assert.equal(isDeepResearchPlanValid([]), false);
  assert.equal(isDeepResearchPlanValid([step('', 'harga panel')]), false);
  assert.equal(isDeepResearchPlanValid([step('Harga', 'ab')]), false);
  assert.equal(
    isDeepResearchPlanValid(Array.from({ length: 9 }, (_, i) => step(`S${i}`, 'abc'))),
    false
  );
});

test('P2 klien: geser langkah bertukar urutan, tepi tidak berubah', () => {
  const steps = [step('A', 'aaa'), step('B', 'bbb')];
  assert.deepEqual(moveDeepResearchStep(steps, 0, 1).map((s) => s.title), ['B', 'A']);
  assert.deepEqual(moveDeepResearchStep(steps, 0, -1).map((s) => s.title), ['A', 'B']);
});
