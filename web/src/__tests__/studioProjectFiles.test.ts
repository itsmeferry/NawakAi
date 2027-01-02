import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import {
  diffStudioFiles,
  findAdoptableWorkspace,
  isStudioAuthBlockedError,
  isEmptyDiff,
  parseWorkspaceMap,
  studioFilesErrorMessage,
} from '../services/studioProjectFiles';
import type { StudioWorkspaceRecord } from '../services/bffClient';

const file = (path: string, content: string) => ({ path, language: 'text', content });

test('P1 diff lokal vs server: tambah, ubah, hapus terdeteksi', () => {
  const diff = diffStudioFiles(
    [file('a.ts', '1'), file('b.ts', '2'), file('c.ts', '3')],
    [file('a.ts', '1'), file('b.ts', 'berubah'), file('d.ts', '4')]
  );
  assert.deepEqual(diff, { added: ['d.ts'], removed: ['c.ts'], changed: ['b.ts'] });
  assert.equal(isEmptyDiff(diff), false);
  assert.equal(isEmptyDiff(diffStudioFiles([file('a.ts', '1')], [file('a.ts', '1')])), true);
});

test('P1 pemetaan workspace: parse aman dari data rusak', () => {
  assert.deepEqual(parseWorkspaceMap(null), {});
  assert.deepEqual(parseWorkspaceMap('bukan json'), {});
  assert.deepEqual(parseWorkspaceMap('{"p1":"ws-1","p2":3}'), { p1: 'ws-1' });
});

test('P1 adopsi workspace hanya bila nama dan path sama persis dan unik', () => {
  const ws = (id: string, name: string, paths: string[]): StudioWorkspaceRecord => ({
    id,
    userId: 'u1',
    name,
    template: 'import',
    files: paths.map((p) => file(p, 'x')),
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
  });
  const local = [file('index.html', 'a'), file('src/main.ts', 'b')];
  assert.equal(
    findAdoptableWorkspace([ws('ws-1', 'Kopi Kita', ['index.html', 'src/main.ts'])], 'Kopi Kita', local)?.id,
    'ws-1'
  );
  assert.equal(
    findAdoptableWorkspace([ws('ws-1', 'Kopi Kita', ['index.html'])], 'Kopi Kita', local),
    null
  );
  assert.equal(
    findAdoptableWorkspace(
      [
        ws('ws-1', 'Kopi Kita', ['index.html', 'src/main.ts']),
        ws('ws-2', 'Kopi Kita', ['index.html', 'src/main.ts']),
      ],
      'Kopi Kita',
      local
    ),
    null
  );
});

test('P1 pesan error jujur: tamu, kuota, konflik patch', () => {
  assert.match(studioFilesErrorMessage(new Error('GUEST_NOT_ALLOWED')), /akun terdaftar/);
  assert.ok(!studioFilesErrorMessage(new Error('AUTH_REQUIRED')).includes('workspace'));
  assert.equal(isStudioAuthBlockedError(new Error('AUTH_REQUIRED')), true);
  assert.equal(isStudioAuthBlockedError(new Error('GUEST_NOT_ALLOWED')), true);
  assert.equal(isStudioAuthBlockedError(new Error('CODING_QUOTA_EXCEEDED')), false);
  assert.match(studioFilesErrorMessage(new Error('CODING_QUOTA_EXCEEDED')), /Kuota coding/);
  assert.match(studioFilesErrorMessage(new Error('PATCH_CONFLICT')), /persis satu kali/);
});

test('P1 sheet terhubung route nyata, bukan gimmick', () => {
  const sheet = readFileSync(
    fileURLToPath(new URL('../components/StudioProjectFilesSheet.tsx', import.meta.url)),
    'utf8'
  );
  for (const needle of [
    'importStudioWorkspace',
    'saveStudioWorkspaceRevision',
    'listStudioWorkspaceSnapshots',
    'rollbackStudioWorkspace',
    'previewStudioPatch',
    'applyStudioPatch',
    'repairStudioJob',
    'enqueueStudioJob',
    'cancelStudioJob',
    'searchStudioWorkspace',
    'Menunggu worker',
    'kuota tidak dipotong',
  ]) {
    assert.ok(sheet.includes(needle), `sheet wajib memakai ${needle}`);
  }
  // Fix wording: tamu diajak masuk tanpa tombol simpan yang bertentangan,
  // akun terdaftar tombolnya bahasa sehari-hari, tanpa kata workspace.
  assert.ok(sheet.includes('Simpan proyek ke server NawakAi'));
  assert.ok(sheet.includes('Masuk dengan akun terdaftar dulu untuk menyimpan proyek ini'));
  assert.ok(!sheet.includes('Hubungkan ke server'));
  assert.ok(!sheet.toLowerCase().includes('workspace server'));
  assert.ok(!sheet.includes('Sparkles'));
  assert.ok(!sheet.includes('color-mix'));
  const client = readFileSync(
    fileURLToPath(new URL('../services/bffClient.ts', import.meta.url)),
    'utf8'
  );
  for (const route of [
    '/studio/workspaces/import',
    '/snapshots',
    '/patch/preview',
    '/jobs',
    '/repair',
    '/search?q=',
  ]) {
    assert.ok(client.includes(route), `bffClient wajib route ${route}`);
  }
});
