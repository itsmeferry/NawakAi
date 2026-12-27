import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../scripts/bootstrap-developer.mjs'
);

function runBootstrap(env: Record<string, string>) {
  return spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
}

test('bootstrap developer menolak project Nashira sebelum menyentuh Firebase', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'nawak-bootstrap-'));
  const credentials = path.join(dir, 'service-account.json');
  writeFileSync(credentials, JSON.stringify({ project_id: 'prismatic-quarter-h4cnq' }));
  const result = runBootstrap({
    GOOGLE_APPLICATION_CREDENTIALS: credentials,
    FIREBASE_PROJECT_ID: 'prismatic-quarter-h4cnq',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /harus persis "nawakai-app"/);
});

test('bootstrap developer menolak service account dari project lain', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'nawak-bootstrap-'));
  const credentials = path.join(dir, 'service-account.json');
  writeFileSync(credentials, JSON.stringify({ project_id: 'project-lain' }));
  const result = runBootstrap({
    GOOGLE_APPLICATION_CREDENTIALS: credentials,
    FIREBASE_PROJECT_ID: 'nawakai-app',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /service account berasal dari project "project-lain"/);
});
