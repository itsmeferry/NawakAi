import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  annotateUnsupportedClaims,
  buildCitationRepairInstruction,
  finalizeChatOutput,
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
