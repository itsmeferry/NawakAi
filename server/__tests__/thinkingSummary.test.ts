import assert from 'node:assert/strict';
import test from 'node:test';
import { buildThinkingSummary } from '../thinkingSummary.ts';

test('T5 ringkasan dari trace nyata, skipped dibuang, judul bahasa sehari-hari', () => {
  const out = buildThinkingSummary({
    tierLabel: 'Tier 3 Agentik',
    trace: [
      { agent: 'Intent Analyst', action: 'Intent riset terdeteksi.', status: 'done' },
      { agent: 'Research Agent', action: 'Tool riset-web dijalankan, 4 sumber relevan.', status: 'done' },
      { agent: 'Planner', action: 'Tidak dipakai.', status: 'skipped' },
      { agent: 'QA Reviewer', action: 'Pemeriksa jawaban lolos.', status: 'done' },
    ],
    qaApproved: true,
    qaNotes: ['Pemeriksa jawaban lolos.'],
    citationsCount: 4,
  });
  assert.equal(out.steps.length, 4);
  assert.equal(out.steps[0].title, 'Memahami permintaan');
  assert.ok(out.steps.some((s) => s.title === 'Merujuk sumber terverifikasi'));
  assert.ok(!out.steps.some((s) => s.detail.includes('Tidak dipakai')));
  assert.match(out.summary, /Tier 3 Agentik · 4 langkah nyata/);
});

test('T5 catatan gagal jujur tampil, memori/skill hanya bila benar dipakai', () => {
  const out = buildThinkingSummary({
    tierLabel: 'Tier 2 Berpikir',
    trace: [{ agent: 'QA Reviewer', action: 'Pemeriksa tidak tersedia, draf dikirim apa adanya.', status: 'retried' }],
    qaApproved: false,
    usedMemoryCount: 2,
    appliedSkillName: 'Gaya Santai',
  });
  assert.ok(out.steps.some((s) => s.detail.includes('tidak tersedia')));
  assert.ok(out.steps.some((s) => s.title === 'Memakai memori pribadi'));
  assert.ok(out.steps.some((s) => s.detail.includes('Gaya Santai')));
  assert.match(out.summary, /catatan pemeriksaan/);
  const kosong = buildThinkingSummary({ tierLabel: 'Tier 1 Cepat' });
  assert.equal(kosong.steps.length, 1);
  assert.ok(!kosong.steps[0].detail.includes('memori'));
});
