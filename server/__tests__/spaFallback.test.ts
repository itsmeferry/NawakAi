import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import { registerSpaFallback } from '../spaFallback.ts';

// Regresi migrasi Express 5: pola app.get('*') melempar error saat start
// (path-to-regexp v8). Fallback wajib '/*splat', menyajikan index.html
// untuk rute SPA, dan tidak menelan /api/ maupun /hub/.
test('fallback SPA Express 5: rute web 200, /api/ dan /hub/ tidak tertelan', async () => {
  const distDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nawakai-dist-'));
  fs.writeFileSync(path.join(distDir, 'index.html'), '<h1>NawakAi</h1>');
  const app = express();
  app.get('/api/bff/v1/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.get('/hub/v1/health', (_req, res) => {
    res.json({ ok: true });
  });
  registerSpaFallback(app, distDir);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const base = `http://127.0.0.1:${address.port}`;
  try {
    const spa = await fetch(`${base}/ngobrol/123`);
    assert.equal(spa.status, 200);
    assert.match(await spa.text(), /NawakAi/);

    const api = await fetch(`${base}/api/bff/v1/health`);
    assert.equal(api.status, 200);
    assert.deepEqual(await api.json(), { ok: true });

    const hub = await fetch(`${base}/hub/v1/health`);
    assert.equal(hub.status, 200);
    assert.deepEqual(await hub.json(), { ok: true });

    const apiUnknown = await fetch(`${base}/api/tidak-ada`);
    assert.equal(apiUnknown.status, 404);
    assert.doesNotMatch(await apiUnknown.text(), /<h1>NawakAi<\/h1>/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    fs.rmSync(distDir, { recursive: true, force: true });
  }
});
