import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTaskExecutionPrompt, buildTaskPlan, sanitizeTaskPlanSteps } from '../taskPlanner.ts';

test('T3: rencana awal 6 langkah dari tujuan, tujuan kosong ditolak', () => {
  const plan = buildTaskPlan('  rilis   aplikasi minggu ini ');
  assert.equal(plan?.goal, 'rilis aplikasi minggu ini');
  assert.equal(plan?.steps.length, 6);
  assert.match(plan!.steps[0].detail, /rilis aplikasi/);
  assert.equal(buildTaskPlan('ab'), null);
});
test('T3: langkah editan divalidasi 1-10 judul+rincian', () => {
  assert.equal(sanitizeTaskPlanSteps([{ title: 'Mulai', detail: 'kerjakan dulu' }])?.length, 1);
  assert.equal(sanitizeTaskPlanSteps([]), null);
  assert.equal(sanitizeTaskPlanSteps([{ title: '', detail: 'abc' }]), null);
  assert.equal(sanitizeTaskPlanSteps(Array.from({ length: 11 }, () => ({ title: 'X', detail: 'abc' }))), null);
});
test('T3: prompt eksekusi memakai urutan yang disetujui persis', () => {
  const prompt = buildTaskExecutionPrompt('Pindahan', [
    { id: 'langkah-1', title: 'Kemasi', detail: 'kotak dapur' },
    { id: 'langkah-2', title: 'Angkut', detail: 'sewa mobil' },
  ]);
  assert.match(prompt, /1\. Kemasi — kotak dapur/);
  assert.match(prompt, /2\. Angkut — sewa mobil/);
  assert.match(prompt, /Jangan menambah langkah baru/);
});
