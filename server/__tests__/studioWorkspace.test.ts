import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CODING_DAILY_QUOTA,
  consumeCodingQuota,
  createWorkspace,
  diffWorkspaceFiles,
  getWorkspace,
  listWorkspaceSnapshots,
  resetStudioWorkspaceForTest,
  rollbackWorkspace,
  sanitizeWorkspaceFiles,
  saveWorkspaceRevision,
} from '../studioWorkspace.ts';

const files = (content: string) => [
  { path: 'index.html', language: 'html', content },
  { path: 'src/main.ts', language: 'typescript', content: 'console.log(1)' },
];

test('C1: buat workspace + snapshot awal, buka lagi berkas sama', async () => {
  resetStudioWorkspaceForTest();
  const out = await createWorkspace({ userId: 'user-1', name: 'Portofolio', files: files('<h1>Halo</h1>') });
  assert.equal(out.ok, true);
  if (!out.ok) return;
  assert.equal(out.value.snapshot.label, 'Versi awal');
  const again = await getWorkspace('user-1', out.value.workspace.id);
  assert.equal(again?.files[0].content, '<h1>Halo</h1>');
  // Pengguna lain tidak bisa membuka workspace ini.
  assert.equal(await getWorkspace('user-2', out.value.workspace.id), null);
});

test('C1: tamu tidak bisa, path traversal dan berkas rusak ditolak', async () => {
  resetStudioWorkspaceForTest();
  const guest = await createWorkspace({ userId: 'guest-1', name: 'X', files: files('a') });
  assert.deepEqual([guest.ok, !guest.ok && guest.status], [false, 403]);
  assert.equal(sanitizeWorkspaceFiles([{ path: '../rahasia.txt', content: 'x' }]), null);
  assert.equal(sanitizeWorkspaceFiles([{ path: '/etc/passwd', content: 'x' }]), null);
  assert.equal(sanitizeWorkspaceFiles([{ path: 'a//b.ts', content: 'x' }]), null);
  assert.equal(sanitizeWorkspaceFiles([]), null);
  assert.equal(sanitizeWorkspaceFiles([{ path: 'a.ts', content: 'x' }, { path: 'a.ts', content: 'y' }]), null);
});

test('C1: revisi membuat snapshot + diff, rollback mengembalikan berkas', async () => {
  resetStudioWorkspaceForTest();
  const created = await createWorkspace({ userId: 'user-1', name: 'Web', files: files('v1') });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const id = created.value.workspace.id;
  const revised = await saveWorkspaceRevision({
    userId: 'user-1', id, label: 'Revisi judul',
    files: [
      { path: 'index.html', language: 'html', content: 'v2' },
      { path: 'src/baru.ts', language: 'typescript', content: 'baru' },
    ],
  });
  assert.equal(revised.ok, true);
  if (!revised.ok) return;
  assert.deepEqual(revised.value.diff, { added: ['src/baru.ts'], removed: ['src/main.ts'], changed: ['index.html'] });
  const snaps = await listWorkspaceSnapshots('user-1', id);
  assert.equal(snaps?.length, 2);
  const rolled = await rollbackWorkspace({ userId: 'user-1', id, snapshotId: created.value.snapshot.id });
  assert.equal(rolled.ok, true);
  if (!rolled.ok) return;
  assert.equal(rolled.value.workspace.files[0].content, 'v1');
});

test('C1: impor proyek lama tanpa eksekusi, kuota coding 5/hari', async () => {
  resetStudioWorkspaceForTest();
  const imported = await createWorkspace({ userId: 'user-9', name: 'Lama', files: files('lama'), imported: true });
  assert.equal(imported.ok, true);
  if (!imported.ok) return;
  assert.equal(imported.value.workspace.template, 'import');
  assert.equal(imported.value.snapshot.label, 'Impor proyek lama');
  // 1 aksi terpakai impor; 4 berikutnya boleh, ke-6 ditolak.
  for (let i = 0; i < CODING_DAILY_QUOTA - 1; i += 1) {
    assert.equal(consumeCodingQuota('user-9').allowed, true);
  }
  assert.equal(consumeCodingQuota('user-9').allowed, false);
  assert.equal(consumeCodingQuota('guest-1').allowed, false);
});

test('C1: diff murni added/removed/changed', () => {
  const d = diffWorkspaceFiles(
    [{ path: 'a', language: 'text', content: '1' }, { path: 'b', language: 'text', content: '2' }],
    [{ path: 'a', language: 'text', content: '1' }, { path: 'c', language: 'text', content: '3' }]
  );
  assert.deepEqual(d, { added: ['c'], removed: ['b'], changed: [] });
});
