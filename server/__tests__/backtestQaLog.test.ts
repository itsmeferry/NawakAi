import assert from 'node:assert/strict';
import test from 'node:test';
import { buildQaLogSection, safeReportText } from '../scripts/runBacktest.ts';

test('log tanya-jawab mencatat kasus lulus dan gagal', () => {
  const out = buildQaLogSection([
    {
      id: 'bt-lulus', label: 'Lulus', prompt: 'buatkan gambar kucing',
      normalizedPrompt: 'buatkan gambar kucing', outputPreview: 'Gambar kucing dibuat.', passed: true,
    },
    {
      id: 'bt-gagal', label: 'Gagal', prompt: 'gawekno gambar kera ngalam',
      normalizedPrompt: 'buatkan gambar kera malang', outputPreview: 'Jawaban chat biasa.', passed: false,
    },
  ]);
  assert.match(out, /bt-lulus.*PASS/);
  assert.match(out, /Pertanyaan:\*\* buatkan gambar kucing/);
  assert.match(out, /Jawaban NawakAi:\*\* Gambar kucing dibuat\./);
  assert.match(out, /bt-gagal.*FAIL/);
  assert.match(out, /Ternormalisasi:\*\* buatkan gambar kera malang/);
});

test('log tanya-jawab meredaksi rahasia dan PII', () => {
  const secret = 'ghp_' + 'A'.repeat(20);
  const out = buildQaLogSection([
    {
      id: 'bt-aman', label: 'Aman',
      prompt: `email saya a@b.com telp 081234567890 token ${secret}`,
      normalizedPrompt: '', outputPreview: `hubungi a@b.com atau 081234567890 ${secret}`, passed: true,
    },
  ]);
  assert.ok(!out.includes('a@b.com'));
  assert.ok(!out.includes('081234567890'));
  assert.ok(!out.includes(secret));
  assert.match(out, /\[email\]/);
  assert.match(out, /\[telepon\]/);
  assert.match(out, /\[REDACTED\]/);
});

test('teks laporan aman untuk markdown', () => {
  const out = safeReportText('a | b `kode` c');
  assert.ok(!out.includes('`'));
  assert.match(out, /a \\\| b/);
});

test('log tanya-jawab kosong rapi', () => {
  assert.equal(buildQaLogSection([]), '_Belum ada kasus Live pada run ini._');
});
