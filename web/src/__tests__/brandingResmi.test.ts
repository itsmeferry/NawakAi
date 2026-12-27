import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const settings = readFileSync(new URL('../components/SettingsViews.tsx', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

describe('branding resmi NawakAi', () => {
  it('Tentang mobile dan desktop memakai tagline serta deskripsi resmi ID/EN', () => {
    assert.equal(settings.split('Satu Nawak, Sejuta Solusi.').length - 1, 2);
    assert.equal(settings.split('One Nawak, Endless Solutions.').length - 1, 2);
    assert.equal(settings.split('Terinspirasi dari kata Nawak (kawan)').length - 1, 2);
    assert.equal(settings.split('Inspired by the Malang word Nawak (companion)').length - 1, 2);
    assert.ok(!settings.includes('Asisten AI pribadi dan ruang kreasi'));
  });

  it('wordmark Ai mengikuti warna tema aktif di kedua blok Tentang', () => {
    assert.equal(
      settings.split("Nawak<span style={{ color: 'var(--md-primary)' }}>Ai</span>").length - 1,
      2,
    );
  });

  it('judul dan meta web memakai branding resmi, bukan tagline lama', () => {
    assert.ok(indexHtml.includes('<title>NawakAi — Satu Nawak, Sejuta Solusi</title>'));
    assert.ok(indexHtml.includes('og:title" content="NawakAi — Satu Nawak, Sejuta Solusi"'));
    assert.ok(!indexHtml.includes('Personal AI Work OS'));
  });
});
