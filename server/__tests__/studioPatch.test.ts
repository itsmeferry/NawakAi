import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPatchToFiles,
  applyWorkspacePatch,
  listWorkspaceFiles,
  previewWorkspacePatch,
  readWorkspaceFile,
  searchWorkspaceText,
  validateStructuredPatch,
} from '../studioPatch.ts';
import { createWorkspace, getWorkspace, resetStudioWorkspaceForTest } from '../studioWorkspace.ts';
import { executeTool } from '../toolRegistry.ts';

const seed = async () => {
  resetStudioWorkspaceForTest();
  const out = await createWorkspace({
    userId: 'user-1', name: 'Web',
    files: [
      { path: 'index.html', language: 'html', content: '<h1>Halo</h1>' },
      { path: 'src/main.ts', language: 'typescript', content: 'const judul = "Halo";\nconsole.log(judul);' },
      { path: '.env', language: 'text', content: 'RAHASIA=1' },
    ],
  });
  assert.equal(out.ok, true);
  if (!out.ok) throw new Error('seed gagal');
  return out.value.workspace.id;
};

test('C2: tool berkas daftar/baca/cari, berkas sensitif tidak terlihat', async () => {
  const id = await seed();
  const list = await listWorkspaceFiles('user-1', id);
  assert.equal(list.ok, true);
  if (list.ok) assert.deepEqual(list.value.files.map((f) => f.path), ['index.html', 'src/main.ts']);
  const read = await readWorkspaceFile('user-1', id, 'src/main.ts');
  assert.equal(read.ok && read.value.file.content.includes('judul'), true);
  assert.equal((await readWorkspaceFile('user-1', id, '.env')).ok, false);
  assert.equal((await readWorkspaceFile('user-2', id, 'index.html')).ok, false);
  assert.equal((await listWorkspaceFiles('guest-1', id)).ok, false);
  const search = await searchWorkspaceText('user-1', id, 'judul');
  assert.equal(search.ok && search.value.hits.length, 2);
  const secret = await searchWorkspaceText('user-1', id, 'RAHASIA');
  assert.equal(secret.ok && secret.value.hits.length, 0);
});

test('C2: preview diff tanpa mengubah workspace, terapkan membuat snapshot', async () => {
  const id = await seed();
  const patch = {
    summary: 'Ganti judul',
    files: [
      { path: 'index.html', action: 'patch', find: '<h1>Halo</h1>', replace: '<h1>Selamat datang</h1>' },
      { path: 'src/baru.ts', action: 'create', content: 'export const x = 1;' },
    ],
    commands: ['npm run build'],
  };
  const preview = await previewWorkspacePatch('user-1', id, patch);
  assert.equal(preview.ok, true);
  if (preview.ok) {
    assert.deepEqual(preview.value.diff, { added: ['src/baru.ts'], removed: [], changed: ['index.html'] });
    assert.equal(preview.value.commandsExecuted, false);
  }
  const before = await getWorkspace('user-1', id);
  assert.equal(before?.files[0].content, '<h1>Halo</h1>');
  const applied = await applyWorkspacePatch('user-1', id, patch);
  assert.equal(applied.ok, true);
  if (applied.ok) assert.match(applied.value.snapshot.label, /Patch: Ganti judul/);
  const after = await getWorkspace('user-1', id);
  assert.equal(after?.files.find((f) => f.path === 'index.html')?.content, '<h1>Selamat datang</h1>');
});

test('C2: patch tidak valid/konflik ditolak atomik, perintah liar ditolak', async () => {
  const id = await seed();
  const cases: unknown[] = [
    { summary: 'x', files: [{ path: '.env', action: 'patch', find: 'a', replace: 'b' }] },
    { summary: 'x', files: [{ path: '../keluar.ts', action: 'create', content: 'x' }] },
    { summary: 'x', files: [{ path: 'index.html', action: 'create', content: 'timpa' }] },
    { summary: 'x', files: [{ path: 'tidak-ada.ts', action: 'delete' }] },
    { summary: 'x', files: [{ path: 'src/main.ts', action: 'patch', find: 'judul', replace: 'nama' }] },
    { summary: 'x', files: [{ path: 'index.html', action: 'patch', find: 'Halo', replace: 'Hai' }], commands: ['rm -rf /'] },
    { files: [{ path: 'index.html', action: 'delete' }] },
  ];
  for (const c of cases) {
    assert.equal((await applyWorkspacePatch('user-1', id, c)).ok, false);
  }
  const ws = await getWorkspace('user-1', id);
  assert.equal(ws?.files.length, 3);
  assert.equal(ws?.files[0].content, '<h1>Halo</h1>');
  assert.equal(validateStructuredPatch({ summary: 'x', files: [] }).ok, false);
  const pure = applyPatchToFiles(
    [{ path: 'a.txt', language: 'text', content: 'satu' }],
    { summary: 'x', files: [{ path: 'a.txt', action: 'delete' }], commands: [], notes: '' }
  );
  assert.equal(pure.ok, false); // workspace tidak boleh kosong
});

test('C2: tool registry baca allow, apply-patch ask dan tamu ditolak', async () => {
  const id = await seed();
  const list = await executeTool('studio-list-files', { workspaceId: id }, { userId: 'user-1' });
  assert.equal(list.ok, true);
  const patch = { summary: 'Judul', files: [{ path: 'index.html', action: 'patch', find: 'Halo', replace: 'Hai' }] };
  const ask = await executeTool('studio-apply-patch', { workspaceId: id, patch }, { userId: 'user-1' });
  assert.equal(ask.ok, false);
  if (!ask.ok) assert.equal(ask.error.code, 'TOOL_APPROVAL_REQUIRED');
  const guest = await executeTool('studio-apply-patch', { workspaceId: id, patch },
    { userId: 'guest-1', approved: true, permission: { role: 'guest' } });
  assert.equal(guest.ok, false);
  if (!guest.ok) assert.equal(guest.error.code, 'TOOL_PERMISSION_DENIED');
  const approved = await executeTool('studio-apply-patch', { workspaceId: id, patch },
    { userId: 'user-1', approved: true });
  assert.equal(approved.ok, true);
});
