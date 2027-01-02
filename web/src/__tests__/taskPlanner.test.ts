import assert from 'node:assert/strict';
import test from 'node:test';
import { isTaskPlanValid, moveTaskPlanStep } from '../services/taskPlanner.ts';
const step = (title: string, detail: string) => ({ id: title, title, detail });
test('T3 klien: rencana sah 1-10 langkah judul+rincian terisi', () => {
  assert.equal(isTaskPlanValid([step('Mulai', 'kerjakan')]), true);
  assert.equal(isTaskPlanValid([]), false);
  assert.equal(isTaskPlanValid([step('', 'kerjakan')]), false);
  assert.equal(isTaskPlanValid(Array.from({ length: 11 }, (_, i) => step(`S${i}`, 'abc'))), false);
});
test('T3 klien: geser langkah bertukar urutan, tepi tidak berubah', () => {
  const steps = [step('A', 'aaa'), step('B', 'bbb')];
  assert.deepEqual(moveTaskPlanStep(steps, 0, 1).map((s) => s.title), ['B', 'A']);
  assert.deepEqual(moveTaskPlanStep(steps, 0, -1).map((s) => s.title), ['A', 'B']);
});
