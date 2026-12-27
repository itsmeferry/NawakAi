import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseWhatsNewBullet,
  parseWhatsNewNotes,
  whatsNewPlainText,
} from '../services/whatsNew.ts';

const settings = readFileSync(new URL('../components/SettingsViews.tsx', import.meta.url), 'utf8');

// Empat bullet persis screenshot Tentang NawakAi v0.12.1-rc Ferry.
const SCREENSHOT_BULLETS = [
  'Tagline resmi “Satu Nawak, Sejuta Solusi.” (EN: “One Nawak, Endless Solutions.”) dan deskripsi singkat/panjang resmi diterapkan seragam di Tentang NawakAi (mobile & desktop), judul/meta web, README, dan header changelog.',
  'README dan 13 banner SVG diperbarui ke tema Deep Burgundy resmi; wordmark “Ai” di Tentang mengikuti warna tema aktif.',
  'Timeline berpikir global satu komponen untuk NawakNgobrol dan NawakStudio: sapaan singkat tanpa timeline, node muncul dari milestone nyata, penutup “Selesai”, validasi output Studio dengan satu perbaikan otomatis.',
  'Asset mata terpusat satu lokasi resmi 111 file, duplikat dihapus.',
];

describe('Apa yang Baru bersegmen highlight', () => {
  it('deskripsi utuh tidak berubah, hanya kata kunci yang di-highlight', () => {
    for (const bullet of SCREENSHOT_BULLETS) {
      const segments = parseWhatsNewBullet(`- ${bullet}`);
      assert.equal(whatsNewPlainText(segments), bullet);
      assert.ok(segments.some((s) => s.highlight), bullet);
    }
    const first = parseWhatsNewBullet(`- ${SCREENSHOT_BULLETS[0]}`);
    assert.ok(first.some((s) => s.highlight && s.text === 'Tagline resmi'));
    assert.ok(first.some((s) => s.highlight && s.text === '“Satu Nawak, Sejuta Solusi.”'));
  });

  it('bold/kode markdown jadi highlight tanpa mengubah bunyi teks', () => {
    const segments = parseWhatsNewBullet('- Skill baru **@BuatPrompt** dan `zod` dideklarasikan.');
    assert.equal(whatsNewPlainText(segments), 'Skill baru @BuatPrompt dan zod dideklarasikan.');
    assert.ok(segments.some((s) => s.highlight && s.text === '@BuatPrompt'));
    assert.ok(segments.some((s) => s.highlight && s.text === 'zod'));
  });

  it('catatan rilis mentah diparse maks 4 bullet', () => {
    const notes = SCREENSHOT_BULLETS.map((b) => `- ${b}`).join('\n') + '\n- Bullet kelima.';
    const parsed = parseWhatsNewNotes(notes);
    assert.equal(parsed.length, 4);
    assert.equal(whatsNewPlainText(parsed[3]), SCREENSHOT_BULLETS[3]);
  });

  it('kartu memakai aksen token tema aktif dan badge BARU', () => {
    assert.ok(settings.includes("parseWhatsNewNotes(rawNotes)"));
    assert.ok(settings.includes("{isEn ? 'NEW' : 'BARU'}"));
    assert.ok(settings.includes('linear-gradient(90deg, var(--md-primary), var(--md-tertiary))'));
    assert.ok(settings.includes("boxShadow: 'inset 0 0 0 1.5px var(--md-primary)'"));
    assert.ok(!settings.includes('Compact Checklist Box'));
  });
});
