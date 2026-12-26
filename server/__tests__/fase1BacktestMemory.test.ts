import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN_DATASET, compareToBaseline, runGoldenBacktest } from '../backtestGolden.ts';
import { buildFatalBacktestReport } from '../scripts/runBacktest.ts';
import {
  consolidateMemories,
  extractMemoryCandidates,
  type ConsolidatableMemory,
} from '../memoryConsolidation.ts';

test('golden dataset: 5 kategori, semua lulus, regresi terdeteksi', () => {
  const report = runGoldenBacktest();
  assert.equal(report.passed, report.total);
  for (const cat of ['routing', 'skill_mention', 'berpikir', 'voice_task', 'jawaban']) {
    assert.ok(report.byCategory[cat]?.total >= 2, cat);
  }
  assert.ok(GOLDEN_DATASET.length >= 20);
  const cmp = compareToBaseline(
    { ...report, scorePercent: 90, byCategory: { routing: { passed: 9, total: 10, scorePercent: 90 } } },
    { scorePercent: 100, byCategory: { routing: { scorePercent: 100 } } }
  );
  assert.equal(cmp.regressed, true);
  assert.deepEqual(cmp.regressedCategories, ['routing']);
});

const base = (over: Partial<ConsolidatableMemory>): ConsolidatableMemory => ({
  id: 'm1',
  content: 'Pengguna suka kopi tubruk',
  category: 'preference',
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  ...over,
});

test('consolidation: dedupe, konflik terbaru menang, episodik kedaluwarsa', () => {
  const now = new Date('2026-12-26T00:00:00Z');
  const report = consolidateMemories(
    [
      base({ id: 'a' }),
      base({ id: 'b', updatedAt: '2026-12-20T00:00:00Z' }),
      base({ id: 'c', content: 'Pengguna tidak suka kopi tubruk', updatedAt: '2026-12-25T00:00:00Z' }),
      base({
        id: 'd',
        content: 'Kemarin pergi ke Batu',
        category: 'project',
        kind: 'episodic',
        createdAt: '2026-08-01T00:00:00Z',
        updatedAt: '2026-08-01T00:00:00Z',
      }),
      base({ id: 'e', content: 'Selalu jawab singkat', category: 'workflow' }),
    ],
    now
  );
  assert.ok(report.removedIds.includes('d'), 'episodik >90 hari expired');
  assert.equal(report.expired, 1);
  assert.ok(report.conflictsResolved >= 1);
  const keptIds = report.kept.map((k) => k.id);
  assert.ok(keptIds.includes('c'), 'preferensi terbaru menang');
  assert.ok(keptIds.includes('e'));
  assert.equal(report.kept.find((k) => k.id === 'e')?.kind, 'procedural');
  for (const k of report.kept) {
    assert.ok((k.confidence ?? 0) >= 0 && (k.confidence ?? 0) <= 1);
  }
});

test('ekstraksi hanya pola eksplisit user', () => {
  const cands = extractMemoryCandidates([
    { role: 'user', content: 'Ingat bahwa saya alergi udang' },
    { role: 'assistant', content: 'Ingat bahwa ini dari asisten' },
    { role: 'user', content: 'saya suka kopi tubruk' },
    { role: 'user', content: 'halo apa kabar' },
  ]);
  assert.equal(cands.length, 2);
  assert.equal(cands[0].confidence, 0.95);
  assert.equal(cands[1].kind, 'semantic');
});

test('laporan fatal tetap memuat baris Skor/Golden/Latensi untuk Telegram', () => {
  const md = buildFatalBacktestReport(new Error('boom | pipe'), '2026-12-26T14:20:00.000Z');
  assert.match(md, /Skor Golden Dataset:/);
  assert.match(md, /Skor Live Backtest:.*0\/0 \(0%\)/);
  assert.match(md, /Rata-rata Latensi Live:.*0 ms/);
  assert.match(md, /boom/);
});
