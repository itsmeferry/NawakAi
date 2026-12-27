import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  MENTION_GOLDEN_CASES,
  SKILL_GOLDEN_CASES,
  SKILL_SURFACES,
  compareToBaseline,
  runGoldenBacktest,
} from '../backtestGolden.ts';
import { candidateFromFailure } from '../backtestCandidates.ts';
import { heuristicPlan, scoreTemplateForQuery } from '../reasoningEngine.ts';
import { CURATED_SEED_TEMPLATES } from '../promptEngine.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('fase 4: 22 permukaan skill/submode, masing-masing 2 kasus golden lulus', () => {
  assert.equal(SKILL_SURFACES.length, 22);
  assert.equal(new Set(SKILL_SURFACES.map((s) => s.skillId)).size, 22);
  assert.equal(SKILL_GOLDEN_CASES.length, 44);
  const report = runGoldenBacktest();
  assert.equal(report.passed, report.total);
  assert.equal(Object.keys(report.bySkill).length, 22);
  for (const surface of SKILL_SURFACES) {
    const bucket = report.bySkill[surface.skillId];
    assert.ok(bucket, surface.skillId);
    assert.equal(bucket.total, 2, surface.skillId);
    assert.equal(bucket.scorePercent, 100, surface.skillId);
  }
});

test('fase 4: metadata skill tidak drift dari registry web', () => {
  const registry = fs.readFileSync(
    path.join(repoRoot, 'web/src/data/skillRegistry.ts'),
    'utf8'
  );
  for (const surface of SKILL_SURFACES.slice(0, 16)) {
    assert.ok(registry.includes(`'${surface.skillId}'`), surface.skillId);
    assert.ok(
      registry.includes(`reasoningIntent: '${surface.intent}'`),
      `${surface.skillId} intent`
    );
    if (surface.templateSlug) {
      assert.ok(
        registry.includes(`templateSlug: '${surface.templateSlug}'`),
        `${surface.skillId} template`
      );
    }
  }
});

test('fase 4: regresi per skill terdeteksi dari baseline', () => {
  const report = runGoldenBacktest();
  const baseline = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'server/backtest-baseline.json'), 'utf8')
  );
  assert.equal(Object.keys(baseline.bySkill).length, 22);
  assert.equal(compareToBaseline(report, baseline).regressed, false);
  const dropped = {
    ...report,
    bySkill: {
      ...report.bySkill,
      'skill-copywriter': { label: 'Copywriter', passed: 1, total: 2, scorePercent: 50 },
    },
  };
  const cmp = compareToBaseline(dropped, baseline);
  assert.equal(cmp.regressed, true);
  assert.deepEqual(cmp.regressedSkills, ['skill-copywriter']);
});

test('fase 4: kegagalan skill menjadi kandidat berkategori skill:<id>', () => {
  const c = candidateFromFailure({
    source: 'golden_failure',
    category: 'skill:skill-copywriter',
    prompt: 'tulis caption instagram',
    expected: 'Kasus golden lulus',
    actual: 'intent=chat (harap canvas)',
    reasons: ['intent salah'],
  });
  assert.equal(c.category, 'skill:skill-copywriter');
  assert.equal(c.status, 'pending');
  assert.match(c.suggestedAction, /skill/i);
});

test('fase 4: routing natural skill yang dulu jatuh ke chat', () => {
  assert.equal(heuristicPlan({ prompt: 'tulis caption instagram untuk produk' }).intent, 'canvas');
  assert.equal(heuristicPlan({ prompt: 'buatkan tabel perbandingan paket' }).intent, 'canvas');
  assert.equal(heuristicPlan({ prompt: 'bangun website toko online kopi' }).intent, 'studio');
  assert.equal(heuristicPlan({ prompt: 'debug error navigasi di kode ini' }).intent, 'studio');
  assert.equal(heuristicPlan({ prompt: 'susun rencana tugas peluncuran MVP' }).intent, 'task_plan');
  assert.equal(heuristicPlan({ prompt: '@BuatPrompt prompt untuk guru membuat kuis' }).intent, 'canvas');
  assert.equal(heuristicPlan({ prompt: 'buatkan prompt gambar kucing untuk generator gambar' }).intent, 'canvas');
  assert.equal(heuristicPlan({ prompt: 'buatkan gambar kucing di pantai' }).intent, 'image');
  // Tahap 4: submode Validasi Ide Bisnis masuk riset, bukan chat/canvas.
  assert.equal(heuristicPlan({ prompt: 'validasi ide bisnis kedai kopi dekat kampus' }).intent, 'research');
  assert.equal(heuristicPlan({ prompt: 'peluang usaha laundry kiloan di Malang' }).intent, 'research');
  assert.equal(heuristicPlan({ prompt: '@RisetWeb validasi ide bisnis kedai kopi' }).intent, 'research');
  // Tahap 5: submode Audit Aksesibilitas masuk Studio, bukan chat/canvas.
  assert.equal(heuristicPlan({ prompt: 'audit aksesibilitas website toko online ini' }).intent, 'studio');
  assert.equal(heuristicPlan({ prompt: 'cek aksesibilitas aplikasi android saya' }).intent, 'studio');
  assert.equal(heuristicPlan({ prompt: '@StudioBuilder audit aksesibilitas halaman login' }).intent, 'studio');
  // Chat ringan tidak ikut terseret.
  assert.equal(heuristicPlan({ prompt: 'Halo apa kabar' }).intent, 'chat');
  // Template audit aksesibilitas menang atas audit kode generik.
  const bySlug = new Map(CURATED_SEED_TEMPLATES.map((t) => [t.slug, t]));
  const q = 'audit aksesibilitas website toko online ini';
  assert.ok(
    scoreTemplateForQuery(bySlug.get('nawak-audit-aksesibilitas')!, q, 'studio') >
      scoreTemplateForQuery(bySlug.get('nawak-audit-kode')!, q, 'studio')
  );
});

test('fase 4 eksplisit: 10 @skill + Images/Video/Voice tercakup', () => {
  assert.equal(MENTION_GOLDEN_CASES.length, 10);
  const tags = ['Berpikir', 'RisetWeb', 'BuatGambar', 'BuatVideo', 'BuatPDF', 'RingkasDokumen', 'StudioBuilder', 'RencanaTugas', 'BuatPrompt', 'Wawancara'];
  for (const tag of tags) {
    assert.ok(MENTION_GOLDEN_CASES.some((c) => c.prompt.startsWith(`@${tag} `)), tag);
  }
  // Images + Video sebagai permukaan skill juga ada.
  assert.ok(SKILL_SURFACES.some((s) => s.intent === 'image'));
  assert.ok(SKILL_SURFACES.some((s) => s.skillId === 'buat-video' && s.intent === 'video'));
  // Voice: permukaan suara + kasus voice_task untuk gambar/video/dokumen/studio.
  assert.ok(SKILL_SURFACES.some((s) => s.skillId === 'skill-voice-command'));
  assert.ok(SKILL_SURFACES.some((s) => s.skillId === 'skill-read-aloud'));
  const report = runGoldenBacktest();
  assert.ok(report.byCategory.voice_task.total >= 7);
  assert.ok(report.byCategory.skill_mention.total >= 12);
  assert.equal(report.passed, report.total);
});

test('template skill: ke-16 skill katalog punya template kurasi nyata', () => {
  const catalog = SKILL_SURFACES.slice(0, 16);
  const slugs = new Set(CURATED_SEED_TEMPLATES.map((t) => t.slug));
  for (const surface of catalog) {
    assert.ok(surface.templateSlug, `${surface.skillId} templateSlug tidak boleh null`);
    assert.ok(slugs.has(surface.templateSlug), `${surface.skillId} slug ${surface.templateSlug} ada di promptEngine`);
  }
  const seven = [
    'skill-nawak-clone', 'skill-doc-writer', 'skill-image-concept',
    'skill-android-scaffold', 'skill-data-matrix', 'skill-voice-command',
    'skill-read-aloud',
  ];
  for (const id of seven) {
    const surface = catalog.find((s) => s.skillId === id);
    assert.ok(surface?.templateSlug, id);
  }
});
