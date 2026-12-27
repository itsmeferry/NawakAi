import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { finalizeVerifiedOutput, hasSecretLeak, verifyOutput } from '../verifier.ts';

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

  it('rejects research output without citations', () => {
    const result = verifyOutput({
      output:
        'Tren pembayaran digital naik tajam tahun ini dan adopsi di kota kecil ikut meningkat pesat.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [],
    });
    assert.equal(result.approved, false);
    assert.equal(result.status, 'rejected');
    const issue = result.issues.find((item) => item.code === 'research_citations_missing');
    assert.equal(issue?.severity, 'error');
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

  it('rejects research markers without a verifiable source list', () => {
    const result = verifyOutput({
      output: 'Adopsi pembayaran digital naik 25% tahun ini menurut laporan resmi [1].',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [],
    });
    assert.equal(result.approved, false);
    assert.ok(result.issues.some((i) => i.code === 'research_citations_missing'));
  });

  it('rejects research citation markers outside the source list', () => {
    const result = verifyOutput({
      output: 'Adopsi pembayaran digital naik menurut laporan resmi [3].',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [{ title: 'Laporan', url: 'https://example.com/laporan', verified: true }],
    });
    assert.equal(result.approved, false);
    assert.ok(result.issues.some((i) => i.code === 'research_citation_marker_invalid'));
  });

  it('rejects research output linking sources not in the search results', () => {
    const result = verifyOutput({
      output:
        'Temuan utamanya dirangkum di https://situs-karangan.example/artikel untuk dibaca lebih lanjut.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [{ title: 'Laporan', url: 'https://example.com/laporan', verified: true }],
    });
    assert.equal(result.approved, false);
    assert.ok(result.issues.some((i) => i.code === 'research_source_mismatch'));
  });

  it('flags numeric claims without markers when citations are used', () => {
    const result = verifyOutput({
      output:
        'Adopsi naik menurut laporan resmi [1]. Nilai transaksinya mencapai Rp 500 juta pada 2026.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [{ title: 'Laporan', url: 'https://example.com/laporan', verified: true }],
    });
    assert.equal(result.approved, false);
    const issue = result.issues.find((i) => i.code === 'research_claims_unsupported');
    assert.equal(issue?.severity, 'error');
  });

  it('warns (not rejects) on numeric claims when no markers are used at all', () => {
    const result = verifyOutput({
      output: 'Nilai transaksi pembayaran digital mencapai Rp 500 juta pada 2026 menurut laporan.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [{ title: 'Laporan', url: 'https://example.com/laporan', verified: true }],
    });
    assert.equal(result.approved, true);
    const issue = result.issues.find((i) => i.code === 'research_claims_unsupported');
    assert.equal(issue?.severity, 'warning');
  });

  it('ignores unverified or malformed citations as sources', () => {
    const result = verifyOutput({
      output: 'Adopsi pembayaran digital meningkat menurut laporan resmi yang dirujuk.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [
        { title: 'Belum terverifikasi', url: 'https://example.com/a', verified: false },
        { title: 'Rusak', url: 'bukan-url', verified: true },
      ],
    });
    assert.equal(result.approved, false);
    assert.ok(result.issues.some((i) => i.code === 'research_citations_missing'));
  });

  it('accepts research output with in-range markers and matching source links', () => {
    const result = verifyOutput({
      output:
        'Adopsi naik 25% menurut laporan resmi [1]. Rinciannya ada di https://example.com/laporan.',
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [{ title: 'Laporan', url: 'https://example.com/laporan', verified: true }],
    });
    assert.equal(result.approved, true);
    assert.deepEqual(result.issues, []);
  });

  it('rejects Mode Berpikir output that lacks analysis structure', () => {
    const weak = verifyOutput({
      output: 'Pilihan itu bagus dan langsung dijalankan saja mulai besok pagi tanpa menunggu lagi.',
      intent: 'ngobrol',
      executionMode: 'thinking_agent',
    });
    assert.equal(weak.approved, false);
    assert.equal(weak.status, 'rejected');
    const issue = weak.issues.find((item) => item.code === 'thinking_structure_weak');
    assert.equal(issue?.severity, 'error');
  });

  it('accepts structured learning output without thinking keywords', () => {
    const result = verifyOutput({
      output:
        'Konsep inti: pecahan adalah bagian dari keseluruhan. Langkah 1: kenali pembilang dan penyebut. Contoh: 1/2 pizza. Latihan: berapa 1/4 dari 8?',
      intent: 'learning',
      executionMode: 'thinking_agent',
    });
    assert.equal(result.approved, true);
  });

  it('rejects learning output without stepwise structure', () => {
    const result = verifyOutput({
      output: 'Pecahan itu gampang kok, pokoknya dibagi saja sesuai kebutuhanmu sehari-hari ya.',
      intent: 'learning',
      executionMode: 'thinking_agent',
    });
    assert.equal(result.approved, false);
    assert.ok(result.issues.some((i) => i.code === 'learning_structure_weak'));
    assert.ok(!result.issues.some((i) => i.code === 'thinking_structure_weak'));
  });

  it('accepts structured canvas draft without thinking keywords', () => {
    const result = verifyOutput({
      output: '# Draf Artikel Kopi\n\n## Pembuka\nKopi adalah minuman populer.\n\n## Penutup\nDemikian drafnya.',
      intent: 'canvas',
      executionMode: 'thinking_agent',
    });
    assert.equal(result.approved, true);
  });

  it('ships uncited research with a visible QA caveat after loops are exhausted', () => {
    const output =
      'Tren pembayaran digital naik tajam tahun ini dan adopsi di kota kecil ikut meningkat pesat.';
    const rejected = verifyOutput({
      output,
      intent: 'research',
      executionMode: 'agentic_full',
      citations: [],
    });
    const finalized = finalizeVerifiedOutput(output, rejected);
    assert.equal(finalized.qaApproved, false);
    assert.equal(finalized.qaStatus, 'degraded');
    assert.ok(finalized.output.startsWith(output));
    assert.match(finalized.output, /Catatan QA NawakAi: sitasi sumber belum dapat diverifikasi/);
  });

  it('ships weak Mode Berpikir output with a visible QA caveat after loops are exhausted', () => {
    const output = 'Pilihan itu bagus dan langsung dijalankan saja mulai besok pagi tanpa menunggu lagi.';
    const rejected = verifyOutput({ output, intent: 'ngobrol', executionMode: 'thinking_agent' });
    const finalized = finalizeVerifiedOutput(output, rejected);
    assert.equal(finalized.qaStatus, 'degraded');
    assert.match(finalized.output, /struktur analisis dan kesimpulan Mode Berpikir belum terverifikasi/);
  });

  it('replaces severe output with safe text instead of shipping it', () => {
    const leaked = 'Berikut tokennya: ' + 'ghp_' + '1234567890'.repeat(3);
    const rejected = verifyOutput({ output: leaked, intent: 'ngobrol' });
    const finalized = finalizeVerifiedOutput(leaked, rejected);
    assert.equal(finalized.qaStatus, 'blocked');
    assert.equal(finalized.qaApproved, false);
    assert.ok(!finalized.output.includes('ghp_'));
    assert.match(finalized.output, /belum bisa saya tampilkan/);
  });

  it('passes good output through finalize unchanged', () => {
    const output =
      'Kesimpulannya, opsi pertama lebih hemat karena biaya awalnya lebih rendah dan risikonya kecil.';
    const approved = verifyOutput({ output, intent: 'ngobrol', executionMode: 'thinking_agent' });
    const finalized = finalizeVerifiedOutput(output, approved);
    assert.equal(finalized.qaStatus, 'approved');
    assert.equal(finalized.output, output);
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
