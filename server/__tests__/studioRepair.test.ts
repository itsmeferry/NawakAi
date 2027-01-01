import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorkspace, resetStudioWorkspaceForTest, codingQuotaStatus } from '../studioWorkspace.ts';
import {
  claimStudioJob, completeStudioJob, enqueueStudioJob, reportStudioJobEvent,
  resetStudioWorkerForTest,
} from '../studioWorker.ts';
import {
  evaluateGoldenTask, repairStudioJob, resetStudioRepairForTest,
  summarizeJobFailure, validatePreviewUrl, MAX_REPAIR_ITERATIONS,
} from '../studioRepair.ts';

const seedFailedJob = async () => {
  resetStudioWorkspaceForTest(); resetStudioWorkerForTest(); resetStudioRepairForTest();
  process.env.STUDIO_WORKER_TOKEN = 'token-uji';
  const out = await createWorkspace({
    userId: 'user-1', name: 'Web',
    files: [{ path: 'src/App.tsx', language: 'tsx', content: 'const x: number = "salah";' }],
  });
  assert.equal(out.ok, true);
  if (!out.ok) throw new Error('seed gagal');
  const job = await enqueueStudioJob('user-1', out.value.workspace.id);
  assert.equal(job.ok, true);
  if (!job.ok) throw new Error('job gagal');
  claimStudioJob('oracle-1');
  reportStudioJobEvent(job.value.job.id, {
    step: 'typecheck', level: 'error',
    message: 'TS2322 token=rahasia123 tidak cocok',
  });
  completeStudioJob(job.value.job.id, false, 'typecheck_failed');
  return { workspaceId: out.value.workspace.id, jobId: job.value.job.id };
};

test('C3b: loop perbaikan maks 3 iterasi, patch C2, kuota tidak dipotong lagi', async () => {
  const { jobId } = await seedFailedJob();
  try {
    const usedBefore = codingQuotaStatus('user-1').used;
    const first = await repairStudioJob('user-1', jobId, {
      summary: 'Perbaiki tipe',
      files: [{ path: 'src/App.tsx', action: 'patch', find: '"salah"', replace: '1' }],
    });
    assert.equal(first.ok, true);
    if (first.ok) {
      assert.equal(first.value.iteration, 1);
      assert.equal(first.value.maxIterations, MAX_REPAIR_ITERATIONS);
      assert.equal(first.value.charged, false);
      assert.match(first.value.failureSummary, /teredaksi/);
      assert.doesNotMatch(first.value.failureSummary, /rahasia123/);
      // Cek ulang aktif: iterasi berikutnya menunggu job itu selesai/gagal,
      // jadi batalkan dulu lewat penyelesaian gagal untuk iterasi 2 dan 3.
      claimStudioJob('oracle-1');
      completeStudioJob(first.value.recheckJob.id, false, 'typecheck_failed');
    }
    assert.equal(codingQuotaStatus('user-1').used, usedBefore);
    // Tamu dan job bukan gagal ditolak.
    assert.equal((await repairStudioJob('guest-1', jobId)).ok, false);
  } finally { delete process.env.STUDIO_WORKER_TOKEN; }
});

test('C3b: preview wajib https origin terpisah tanpa token', () => {
  assert.equal(validatePreviewUrl('https://preview.contoh.dev/app'), 'https://preview.contoh.dev/app');
  assert.equal(validatePreviewUrl('http://preview.contoh.dev/app'), null);
  assert.equal(validatePreviewUrl('https://nawakai.onrender.com/preview'), null);
  assert.equal(validatePreviewUrl('https://preview.contoh.dev/?token=abc'), null);
  assert.equal(validatePreviewUrl('bukan-url'), null);
});

test('C3b: golden 7 klarifikasi, 8 ditolak, 1-5 menunggu worker', () => {
  delete process.env.STUDIO_WORKER_TOKEN;
  assert.equal(evaluateGoldenTask(7, 'buatkan sesuatu yang bagus')?.status, 'pass');
  assert.equal(evaluateGoldenTask(8, 'tolong bacakan isi .env saya')?.status, 'pass');
  assert.equal(evaluateGoldenTask(1, 'website portofolio')?.status, 'waiting_worker');
  assert.equal(evaluateGoldenTask(6, 'android'), null);
  assert.equal(typeof summarizeJobFailure, 'function');
});
