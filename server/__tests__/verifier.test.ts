import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hasSecretLeak, verifyOutput } from '../verifier.ts';

describe('NawakAi verifier QA Reviewer', () => {
  it('approves a complete, structured answer', () => {
    const result = verifyOutput({
      output:
        'Kesimpulannya, opsi pertama lebih hemat untuk jangka panjang karena biaya awalnya lebih rendah dan risikonya lebih kecil.',
      intent: 'ngobrol',
      executionMode: 'thinking_agent',
    });
    assert.equal(result.approved, true);
    assert.deepEqual(result.issues, []);
  });

  it('rejects empty or too-short output', () => {
    const result = verifyOutput({ output: 'Siap.', intent: 'ngobrol' });
    assert.equal(result.approved, false);
    assert.equal(result.issues[0]?.code, 'output_too_short');
  });

  it('rejects secret-leak patterns', () => {
    const leaked = 'Berikut tokennya: ' + 'ghp_' + '1234567890'.repeat(3);
    assert.equal(hasSecretLeak(leaked), true);
    const result = verifyOutput({ output: leaked, intent: 'ngobrol' });
    assert.equal(result.approved, false);
    assert.ok(result.issues.some((issue) => issue.code === 'secret_leak'));
  });

  it('rejects unfinished placeholders', () => {
    const result = verifyOutput({
      output: 'Berikut drafnya: [insert nama produk] dengan keunggulan utama yang menarik.',
      intent: 'ngobrol',
    });
    assert.equal(result.approved, false);
    assert.ok(result.issues.some((issue) => issue.code === 'placeholder_unfinished'));
  });

  it('rejects internal server term leakage', () => {
    const result = verifyOutput({
      output: 'Konfigurasi layanannya memakai SOME_SERVICE_API_KEY di server produksi.',
      intent: 'ngobrol',
    });
    assert.equal(result.approved, false);
    assert.ok(result.issues.some((issue) => issue.code === 'internal_term_leak'));
  });

  it('keeps the Studio structure requirement', () => {
    const weak = verifyOutput({
      output: 'Aplikasinya sudah jadi dan siap dipakai untuk kebutuhan toko kamu.',
      intent: 'studio',
      executionMode: 'agentic_full',
    });
    assert.equal(weak.approved, false);
    assert.ok(weak.issues.some((issue) => issue.code === 'studio_structure_missing'));

    const structured = verifyOutput({
      output: 'Struktur file proyek:\n```html\n<html><body>Halo</body></html>\n```',
      intent: 'studio',
      executionMode: 'agentic_full',
    });
    assert.equal(structured.approved, true);
  });

  it('flags research output without citations as a warning by default', () => {
    const result = verifyOutput({
      output:
        'Tren pembayaran digital naik tajam tahun ini dan adopsi di kota kecil ikut meningkat pesat.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [],
    });
    assert.equal(result.approved, true);
    const issue = result.issues.find((item) => item.code === 'research_citations_missing');
    assert.equal(issue?.severity, 'warning');
  });

  it('treats missing research citations as an error when expected', () => {
    const result = verifyOutput({
      output:
        'Tren pembayaran digital naik tajam tahun ini dan adopsi di kota kecil ikut meningkat pesat.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [],
      expectCitations: true,
    });
    assert.equal(result.approved, false);
  });

  it('accepts research output that carries citations', () => {
    const result = verifyOutput({
      output:
        'Adopsi pembayaran digital meningkat menurut laporan resmi yang dirujuk pada daftar sumber.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [{ title: 'Laporan resmi', url: 'https://example.com/laporan' }],
    });
    assert.equal(result.approved, true);
    assert.deepEqual(result.issues, []);
  });

  it('warns when Mode Berpikir output lacks analysis structure', () => {
    const weak = verifyOutput({
      output: 'Pilihan itu bagus dan langsung dijalankan saja mulai besok pagi tanpa menunggu lagi.',
      intent: 'ngobrol',
      executionMode: 'thinking_agent',
    });
    assert.equal(weak.approved, true);
    const issue = weak.issues.find((item) => item.code === 'thinking_structure_weak');
    assert.equal(issue?.severity, 'warning');
  });

  it('does not flag normal chat for missing citations or structure', () => {
    const result = verifyOutput({
      output: 'Halo nawak, kabar baik. Hari ini mau dibantu apa untuk kedai kopinya?',
      intent: 'ngobrol',
      executionMode: 'fast_agent',
    });
    assert.equal(result.approved, true);
    assert.deepEqual(result.issues, []);
  });
});
