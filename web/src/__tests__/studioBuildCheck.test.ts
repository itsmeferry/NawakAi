import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runStudioBuildCheck } from '../services/studioBuildCheck';

const html = {
  path: 'index.html',
  language: 'html',
  content:
    '<!doctype html><html><body><main><h1>Halo Nawak</h1><button>Pesan</button></main></body></html>',
};

describe('studio build check nyata', () => {
  it('proyek tanpa berkas gagal, bukan selalu sukses', () => {
    const r = runStudioBuildCheck({ type: 'web', goal: 'landing page', files: [] });
    assert.equal(r.ok, false);
    assert.match(r.issues.join(' '), /belum punya berkas/);
  });

  it('sintaks JS rusak terdeteksi', () => {
    const r = runStudioBuildCheck({
      type: 'web',
      goal: 'landing page',
      files: [html, { path: 'app.js', language: 'javascript', content: 'function rusak( { return 1;' }],
    });
    assert.equal(r.ok, false);
    assert.match(r.issues.join(' '), /Sintaks JavaScript app\.js/);
  });

  it('JSON tidak valid terdeteksi', () => {
    const r = runStudioBuildCheck({
      type: 'web',
      goal: 'landing page',
      files: [html, { path: 'data.json', language: 'json', content: '{bukan json' }],
    });
    assert.equal(r.ok, false);
    assert.match(r.issues.join(' '), /JSON data\.json tidak valid/);
  });

  it('proyek utuh lolos dengan ringkasan jujur bukan build penuh', () => {
    const r = runStudioBuildCheck({
      type: 'web',
      goal: 'landing page',
      files: [html, { path: 'app.js', language: 'javascript', content: 'const pesan = "Halo Nawak"; console.log(pesan); document.title = pesan;' }],
    });
    assert.equal(r.ok, true, r.issues.join('; '));
    assert.match(r.summary, /bukan build penuh/);
  });

  it('tidak ada lagi simulasi timer selalu sukses di AppContext', () => {
    const src = readFileSync(new URL('../state/AppContext.tsx', import.meta.url), 'utf8');
    assert.equal(src.includes('runSimulatedBuild'), false);
    assert.equal(src.includes('runStudioBuildCheck'), true);
  });
});
