import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorkspace, resetStudioWorkspaceForTest, codingQuotaStatus } from '../studioWorkspace.ts';
import {
  claimStudioJob, completeStudioJob, enqueueStudioJob, reportStudioJobEvent,
  resetStudioWorkerForTest, sweepStudioJobTimeouts, verifyWorkerToken,
  WORKER_STEP_COMMANDS,
} from '../studioWorker.ts';

const seed = async () => {
  resetStudioWorkspaceForTest(); resetStudioWorkerForTest();
  delete process.env.STUDIO_WORKER_TOKEN;
  const out = await createWorkspace({
    userId: 'user-1', name: 'Web',
    files: [{ path: 'index.html', language: 'html', content: '<h1>Halo</h1>' }],
  });
  assert.equal(out.ok, true);
  if (!out.ok) throw new Error('seed gagal');
  return out.value.workspace.id;
};

test('C3a: tanpa worker job waiting_worker jujur, kuota tidak dipotong, tamu ditolak', async () => {
  const id = await seed();
  const before = codingQuotaStatus('user-1').used;
  const out = await enqueueStudioJob('user-1', id);
  assert.equal(out.ok, true);
  if (out.ok) {
    assert.equal(out.value.job.status, 'waiting_worker');
    assert.equal(out.value.charged, false);
    assert.deepEqual(out.value.job.steps, ['install', 'typecheck', 'test', 'build']);
  }
  assert.equal(codingQuotaStatus('user-1').used, before);
  assert.equal((await enqueueStudioJob('guest-1', id)).ok, false);
  assert.equal(claimStudioJob('w1'), null);
});

test('C3a: worker terpasang job queued, diklaim, event, selesai; token timing-safe', async () => {
  const id = await seed();
  process.env.STUDIO_WORKER_TOKEN = 'token-uji';
  try {
    assert.equal(verifyWorkerToken('token-uji'), true);
    assert.equal(verifyWorkerToken('salah'), false);
    const out = await enqueueStudioJob('user-1', id, ['build', 'rm -rf /']);
    assert.equal(out.ok, true);
    if (!out.ok) return;
    assert.equal(out.value.job.status, 'queued');
    assert.deepEqual(out.value.job.steps, ['build']);
    assert.equal(out.value.charged, true);
    const claimed = claimStudioJob('oracle-1');
    assert.equal(claimed?.id, out.value.job.id);
    assert.equal(claimed?.status, 'running');
    reportStudioJobEvent(out.value.job.id, { step: 'build', status: 'building', message: 'vite build' });
    const done = completeStudioJob(out.value.job.id, true);
    assert.equal(done?.status, 'completed');
    assert.equal(WORKER_STEP_COMMANDS.build, 'npm run build');
  } finally { delete process.env.STUDIO_WORKER_TOKEN; }
});

test('C3a: satu job aktif per pengguna dan timeout 5 menit ditandai failed', async () => {
  const id = await seed();
  process.env.STUDIO_WORKER_TOKEN = 'token-uji';
  try {
    const first = await enqueueStudioJob('user-1', id);
    assert.equal(first.ok, true);
    assert.equal((await enqueueStudioJob('user-1', id)).ok, false);
    if (!first.ok) return;
    claimStudioJob('oracle-1');
    assert.equal(sweepStudioJobTimeouts(Date.now() + 6 * 60 * 1000), 1);
    assert.equal(completeStudioJob(first.value.job.id, true), null);
  } finally { delete process.env.STUDIO_WORKER_TOKEN; }
});
