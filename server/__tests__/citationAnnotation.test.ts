import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  annotateUnsupportedClaims,
  buildCitationRepairInstruction,
  finalizeChatOutput,
  stripUnsupportedClaims,
  verifyOutput,
} from '../verifier.ts';

const citations = [
  {
    title: 'Harga Emas Hari Ini',
    url: 'https://contoh.id/emas',
    domain: 'contoh.id',
    snippet: 'Harga emas 24K saat ini Rp2.160.694 per gram.',
    verified: true,
  },
  {
    title: 'Kurs Rupiah',
    url: 'https://contoh.id/kurs',
    domain: 'contoh.id',
    snippet: 'Rupiah ditutup di level 16.250 per dolar AS.',
    verified: true,
  },
];

describe('penandaan sitasi deterministik', () => {
  it('menandai klaim yang angkanya cocok unik ke satu sitasi', () => {
    const result = annotateUnsupportedClaims(
      'Harga emas hari ini Rp2.160.694 per gram. Kurs rupiah Rp16.250 per dolar.',
      citations
    );
    assert.equal(result.annotated, 2);
    assert.match(result.output, /Rp2\.160\.694 per gram \[1\]\./);
    assert.match(result.output, /16\.250 per dolar \[2\]\./);
    const qa = verifyOutput({ output: result.output, intent: 'research', citations });
    assert.equal(qa.approved, true);
  });

  it('tidak memaksa sitasi untuk angka yang tidak cocok', () => {
    const output = 'Harga emas hari ini Rp9.999.999 per gram [1]. Kenaikannya 7,5% dalam sepekan.';
    const result = annotateUnsupportedClaims(output, citations);
    assert.equal(result.annotated, 0);
    assert.equal(result.output, output);
  });

  it('tidak menandai bila cocok ambigu ke dua sitasi', () => {
    const ambiguous = [
      { ...citations[0], snippet: 'Naik 2,5% hari ini.' },
      { ...citations[1], snippet: 'Menguat 2,5% hari ini.' },
    ];
    const result = annotateUnsupportedClaims('Pasar bergerak 2,5% hari ini.', ambiguous);
    assert.equal(result.annotated, 0);
  });

  it('jawaban yang sudah tertandai tidak diubah', () => {
    const output = 'Harga emas Rp2.160.694 per gram [1].';
    const result = annotateUnsupportedClaims(output, citations);
    assert.equal(result.annotated, 0);
    assert.equal(result.output, output);
  });

  it('instruksi perbaikan menyebut klaim spesifik', () => {
    const qa = verifyOutput({
      output: 'Harga emas Rp2.160.694 per gram [1]. Kurs rupiah Rp16.250 per dolar.',
      intent: 'research',
      citations,
    });
    const issue = qa.issues.find((i) => i.code === 'research_claims_unsupported');
    assert.ok(issue?.claims?.some((claim) => claim.includes('16.250')));
    const instruction = buildCitationRepairInstruction(qa.issues);
    assert.match(instruction, /16\.250/);
    assert.match(instruction, /Dilarang mengarang sumber/);
  });

  it('finalizeChatOutput riset menandai sebelum QA', () => {
    const qa = finalizeChatOutput({
      output: 'Harga emas hari ini Rp2.160.694 per gram.',
      intent: 'research',
      citations,
    });
    assert.equal(qa.qaStatus, 'approved');
    assert.match(qa.output, /\[1\]/);
  });
});

describe('klaim angka hitungan', () => {
  it('klaim hitungan berpenanda sumber asal valid lolos QA', () => {
    const qa = verifyOutput({
      output:
        'Harga emas Rp2.160.694 per gram [1]. Setara sekitar Rp67.205.157 per ons (hasil hitungan dari harga per gram [1]).',
      intent: 'research',
      citations,
    });
    assert.equal(qa.approved, true);
    assert.equal(qa.issues.some((i) => i.code === 'research_claims_unsupported'), false);
  });

  it('klaim hitungan dengan penanda tidak valid tetap error', () => {
    const qa = verifyOutput({
      output:
        'Harga emas Rp2.160.694 per gram [1]. Setara sekitar Rp67.205.157 per ons (hasil hitungan dari harga per gram [9]).',
      intent: 'research',
      citations,
    });
    assert.equal(qa.approved, false);
    assert.equal(qa.issues.some((i) => i.code === 'research_citation_marker_invalid'), true);
  });

  it('angka bebas dan frasa hitungan tanpa penanda tetap error', () => {
    const qa = verifyOutput({
      output:
        'Harga emas Rp2.160.694 per gram [1]. Kenaikannya 7,5% dalam sepekan. Setara sekitar Rp67.205.157 per ons hasil hitungan dari harga per gram.',
      intent: 'research',
      citations,
    });
    assert.equal(qa.approved, false);
    const issue = qa.issues.find((i) => i.code === 'research_claims_unsupported');
    assert.ok(issue);
    assert.equal(issue.claims?.length, 2);
  });

  it('instruksi perbaikan memuat pilihan hitungan atau hapus', () => {
    const qa = verifyOutput({
      output: 'Harga emas Rp2.160.694 per gram [1]. Kenaikannya 7,5% dalam sepekan.',
      intent: 'research',
      citations,
    });
    const instruction = buildCitationRepairInstruction(qa.issues);
    assert.match(instruction, /hasil hitungan dari harga per ons \[1\]/);
    assert.match(instruction, /hapus angka\/tanggal itu/);
    assert.match(instruction, /menambah angka baru/);
  });
});

describe('penghapusan kalimat klaim tak tertandai', () => {
  it('klaim tak tertandai terhapus dan QA lolos tanpa degraded', () => {
    const output =
      'Harga emas hari ini Rp2.160.694 per gram [1]. Kenaikannya 7,5% dalam sepekan. ' +
      'Kurs rupiah berada di level 16.250 per dolar AS [2], dan pergerakan pasar dipantau pelaku pasar.';
    const result = stripUnsupportedClaims(output, citations);
    assert.equal(result.removed, 1);
    assert.equal(result.usedFallback, false);
    assert.doesNotMatch(result.output, /7,5%/);
    assert.match(result.output, /Rp2\.160\.694 per gram \[1\]/);
    const qa = verifyOutput({ output: result.output, intent: 'research', citations });
    assert.equal(qa.approved, true);
  });

  it('klaim tertandai valid dan klaim hitungan sah tidak ikut terhapus', () => {
    const output =
      'Harga emas Rp2.160.694 per gram [1]. Setara sekitar Rp67.205.157 per ons ' +
      '(hasil hitungan dari harga per gram [1]). Kenaikannya 7,5% dalam sepekan menurut kabar pasar.';
    const result = stripUnsupportedClaims(output, citations);
    assert.equal(result.removed, 1);
    assert.match(result.output, /hasil hitungan dari harga per gram \[1\]/);
    assert.doesNotMatch(result.output, /7,5%/);
  });

  it('bullet dan tabel tidak rusak, tanpa bullet kosong atau penanda yatim', () => {
    const output = [
      'Ringkasan harga dari sumber yang tersedia adalah sebagai berikut untuk hari ini.',
      '',
      '- Harga emas Rp2.160.694 per gram [1].',
      '- Kenaikan mencapai 7,5% dalam sepekan.',
      '- Kurs rupiah 16.250 per dolar AS [2].',
      '',
      '| Komoditas | Harga |',
      '| --- | --- |',
      '| Emas | Rp2.160.694 per gram [1] |',
      '| Perak | Rp18.500 per gram |',
      '',
      'Catatan tambahan tanpa angka tetap dipertahankan apa adanya di sini [9].',
    ].join('\n');
    const result = stripUnsupportedClaims(output, citations);
    assert.doesNotMatch(result.output, /7,5%/);
    assert.doesNotMatch(result.output, /Perak/);
    assert.doesNotMatch(result.output, /\[9\]/);
    assert.doesNotMatch(result.output, /^- $/m);
    assert.match(result.output, /\| Emas \| Rp2\.160\.694 per gram \[1\] \|/);
    const qa = verifyOutput({ output: result.output, intent: 'research', citations });
    assert.equal(qa.approved, true);
  });

  it('jawaban nyaris kosong diganti fallback ringkasan sumber tertandai', () => {
    const output = 'Harga emas naik 7,5% sepekan. Perak Rp18.500 per gram.';
    const result = stripUnsupportedClaims(output, citations);
    assert.equal(result.usedFallback, true);
    assert.match(result.output, /ringkasan dari sumber yang tersedia/);
    assert.match(result.output, /\[1\]/);
    assert.doesNotMatch(result.output, /7,5%|18\.500/);
    const qa = verifyOutput({ output: result.output, intent: 'research', citations });
    assert.equal(qa.approved, true);
  });

  it('finalizeChatOutput riset menghapus klaim tak tertandai, bukan degraded', () => {
    const qa = finalizeChatOutput({
      output:
        'Harga emas hari ini Rp2.160.694 per gram [1]. Kenaikannya 7,5% dalam sepekan. ' +
        'Kurs rupiah berada di level 16.250 per dolar AS [2] menurut sumber tersebut.',
      intent: 'research',
      citations,
    });
    assert.equal(qa.qaStatus, 'approved');
    assert.doesNotMatch(qa.output, /7,5%|Catatan QA/);
  });
});
