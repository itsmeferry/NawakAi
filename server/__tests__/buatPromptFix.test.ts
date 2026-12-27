import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_SEED_TEMPLATES } from '../promptEngine.ts';
import {
  heuristicPlan,
  pickBestAutoTemplate,
  scoreTemplateForQuery,
} from '../reasoningEngine.ts';
import { verifyOutput } from '../verifier.ts';

// Regresi v0.11.98 (screenshot Ferry): "@BuatPrompt untuk ai studio
// pembuatan video hyper realistis spiderman" dijawab dokumen arsitektur
// workflow JSON + email panjang, bukan satu prompt siap salin.
const FERRY_PROMPT =
  '@BuatPrompt untuk ai studio pembuatan video hyper realistis spiderman';

test('buat-prompt: mention eksplisit memilih template nawak-buat-prompt', async () => {
  const tpl = await pickBestAutoTemplate({ prompt: FERRY_PROMPT, intent: 'canvas' });
  assert.equal(tpl?.slug, 'nawak-buat-prompt');
  const bySlug = new Map(CURATED_SEED_TEMPLATES.map((t) => [t.slug, t]));
  const q = FERRY_PROMPT.toLowerCase();
  assert.ok(
    scoreTemplateForQuery(bySlug.get('nawak-buat-prompt')!, q, 'canvas') >
      scoreTemplateForQuery(bySlug.get('nawak-draf-dokumen')!, q, 'canvas')
  );
  assert.equal(heuristicPlan({ prompt: FERRY_PROMPT }).intent, 'canvas');
});

test('buat-prompt: template membedakan Google AI Studio dan melarang bocor', () => {
  const tpl = CURATED_SEED_TEMPLATES.find((t) => t.slug === 'nawak-buat-prompt');
  assert.ok(tpl);
  assert.match(tpl.prompt_body, /Google AI Studio/);
  assert.match(tpl.prompt_body, /bukan Nawak Studio/);
  assert.match(tpl.prompt_body, /DILARANG menambah arsitektur, workflow, tabel, JSON/);
  assert.match(tpl.prompt_body, /berhak cipta/);
  assert.match(tpl.prompt_body, /SATU blok kode/);
});

test('verifier: output bocor arsitektur/email ditolak untuk Buat Prompt', () => {
  const leaked = [
    'Berikut prompt siap pakai.',
    '## Arsitektur Ringkas (Workflow)',
    '| Tahap | Komponen |',
    '```json',
    '{"workflow": []}',
    '```',
    'Contoh Pesan/Email: Subject: video selesai',
  ].join('\n');
  const result = verifyOutput({
    output: leaked,
    intent: 'canvas',
    executionMode: 'fast_agent',
    templateSlug: 'nawak-buat-prompt',
    userPrompt: FERRY_PROMPT,
  });
  assert.equal(result.approved, false);
  assert.ok(result.issues.some((i) => i.code === 'buat_prompt_leak'));
});

test('verifier: satu blok prompt ringkas lolos; yang diminta tidak ditandai', () => {
  const clean =
    'Ini prompt siap salin untuk Google AI Studio:\n\n```text\nBuat video 8 detik: pahlawan laba-laba generik berayun di kota saat senja, hyper-realistis, kamera mengikuti dari belakang.\n```\n\nCatatan: nama karakter resmi bisa ditolak alat tujuan.';
  const ok = verifyOutput({
    output: clean,
    intent: 'canvas',
    executionMode: 'fast_agent',
    templateSlug: 'nawak-buat-prompt',
    userPrompt: FERRY_PROMPT,
  });
  assert.equal(ok.approved, true, ok.notes.join('; '));

  const askedJson = verifyOutput({
    output: '```json\n{"prompt": "video kota senja"}\n```',
    intent: 'canvas',
    executionMode: 'fast_agent',
    templateSlug: 'nawak-buat-prompt',
    userPrompt: '@BuatPrompt dalam format JSON untuk video kota',
  });
  assert.equal(askedJson.approved, true, askedJson.notes.join('; '));
});
