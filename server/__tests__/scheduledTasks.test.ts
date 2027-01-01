import assert from 'node:assert/strict';
import test from 'node:test';
import {
  _resetScheduledTasksForTest, claimScheduledTask, completeScheduledTask,
  createScheduledTask, deleteScheduledTask, listScheduledTasks,
  nextOccurrence, updateScheduledTask, validateScheduledTask,
} from '../scheduledTasks.ts';

const future = () => new Date(Date.now() + 3_600_000).toISOString();

test('P4: CRUD pemilik, jeda/lanjut, hapus', async () => {
  _resetScheduledTasksForTest();
  const created = await createScheduledTask('user-1', {
    title: 'Ringkasan pagi', prompt: 'Ringkas berita teknologi hari ini.',
    recurrence: 'daily', timezone: 'Asia/Jakarta', nextRunAt: future(),
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal((await listScheduledTasks('user-1')).items.length, 1);
  assert.equal((await listScheduledTasks('user-2')).items.length, 0);

  const paused = await updateScheduledTask('user-1', created.value.id, { enabled: false });
  assert.equal(paused.ok && paused.value.enabled, false);
  const claimPaused = await claimScheduledTask('user-1', created.value.id, false, new Date(Date.now() + 7_200_000));
  assert.equal(claimPaused.ok, false);
  if (!claimPaused.ok) assert.equal(claimPaused.error, 'TASK_PAUSED');

  const resumed = await updateScheduledTask('user-1', created.value.id, { enabled: true });
  assert.equal(resumed.ok && resumed.value.enabled, true);
  assert.equal((await deleteScheduledTask('user-2', created.value.id)).deleted, false);
  assert.equal((await deleteScheduledTask('user-1', created.value.id)).deleted, true);
});

test('P4: klaim jatuh tempo memajukan jadwal dan hasil tersimpan', async () => {
  _resetScheduledTasksForTest();
  const dueAt = new Date(Date.now() + 60_000);
  const created = await createScheduledTask('user-1', {
    title: 'Harian', prompt: 'Buat daftar fokus hari ini.',
    recurrence: 'daily', timezone: 'Asia/Jakarta', nextRunAt: dueAt.toISOString(),
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const early = await claimScheduledTask('user-1', created.value.id, false, new Date());
  assert.equal(early.ok, false);
  const claimed = await claimScheduledTask(
    'user-1', created.value.id, false, new Date(dueAt.getTime() + 1000));
  assert.equal(claimed.ok, true);
  if (!claimed.ok) return;
  assert.equal(claimed.value.lastStatus, 'running');
  assert.equal(claimed.value.runCount, 1);
  assert.ok(claimed.value.nextRunAt &&
    new Date(claimed.value.nextRunAt).getTime() > dueAt.getTime() + 86_000_000);
  const again = await claimScheduledTask(
    'user-1', created.value.id, true, new Date(dueAt.getTime() + 2000));
  assert.equal(again.ok, false);
  const done = await completeScheduledTask('user-1', created.value.id, 'completed', 'Fokus: rilis.');
  assert.equal(done.ok && done.value.lastResult, 'Fokus: rilis.');
});

test('P4: sekali selesai tidak dijadwalkan ulang; validasi pagar', async () => {
  _resetScheduledTasksForTest();
  assert.equal(validateScheduledTask({
    title: 'X', prompt: 'Simpan password saya', recurrence: 'once', nextRunAt: future(),
  }).ok, false);
  assert.equal(validateScheduledTask({
    title: 'X', prompt: 'Y', recurrence: 'once',
    nextRunAt: new Date(Date.now() - 3_600_000).toISOString(),
  }).ok, false);
  assert.equal(nextOccurrence('2027-01-01T01:00:00.000Z', 'weekly',
    new Date('2027-01-20T00:00:00.000Z')), '2027-01-22T01:00:00.000Z');
  const created = await createScheduledTask('user-1', {
    title: 'Sekali', prompt: 'Ingatkan rapat.', recurrence: 'once',
    timezone: 'Asia/Jakarta', nextRunAt: future(),
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const claimed = await claimScheduledTask('user-1', created.value.id, true);
  assert.equal(claimed.ok, true);
  if (!claimed.ok) return;
  assert.equal(claimed.value.nextRunAt, created.value.nextRunAt);
});
