import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_SEED_TEMPLATES } from '../promptEngine.ts';
import { SKILL_SURFACES } from '../backtestGolden.ts';

// Tahap 1 prompts.chat: pola input -> langkah -> format -> batasan ->
// verifikasi diadaptasi ringkas ke 14 template skill katalog.
// Test ini menjaga penanda kualitas tiap template agar tidak regresi
// menjadi prompt generik satu kalimat.

const MARKERS: Record<string, string[]> = {
  'nawak-clone-11-aspek': ['PRD', 'kriteria selesai', 'validasi', 'verifikasi'],
  'nawak-tulis-caption': ['platform', 'CTA', 'klaim palsu'],
  'nawak-bahasa-daerah-walikan': ['terjemahkan saja', 'ambigu', 'nama orang/tempat'],
  'nawak-draf-dokumen': ['[isi:', 'checklist kelengkapan', 'jangan mengarang'],
  'nawak-rangkum-cepat': ['inferensi', 'halaman/bagian sumber', 'tindak lanjut'],
  'nawak-cek-fakta': ['bukti tandingan', 'tingkat keyakinan', 'jangan mengarang URL'],
  'nawak-konsep-poster': ['negative prompt', 'berhak cipta', '2–3 konsep'],
  'nawak-susun-todo': ['ketergantungan', 'dua menit', 'estimasi'],
  'nawak-android-compose': ['panduan pemula', 'pesan error', 'safe-area'],
  'nawak-buat-webapp': ['loading/kosong/error', 'screen reader', 'kontras'],
  'nawak-audit-kode': ['akar masalah', 'patch minimal', 'tes regresi', 'dugaan'],
  'nawak-tabel-kpi': ['pertanyaan bisnis', 'kualitas data', '[perlu data:'],
  'nawak-perintah-suara': ['klarifikasi', 'destruktif', 'konfirmasi'],
  'nawak-ringkasan-audio': ['jeda napas', 'sebagaimana diucapkan', 'tempo'],
  'nawak-buat-prompt': ['siap pakai', '[isi:', 'format output', 'mengakali aturan'],
  'nawak-karier-wawancara': ['SATU pertanyaan sekali jalan', 'skor 1-10', 'jangan mengarang pengalaman'],
  'nawak-validasi-ide-bisnis': ['persona', 'skor validasi 1-10', 'eksperimen validasi termurah', 'jangan mengarang URL', 'keuntungan pasti'],
  'nawak-audit-aksesibilitas': ['WCAG', 'fokus keyboard', 'screen reader/TalkBack', 'target sentuh minimal 48dp', 'safe-area', 'jangan mengklaim lulus WCAG resmi'],
};

test('prompts: 16 template skill + 2 submode punya penanda kualitas audit', () => {
  const catalog = [
    ...SKILL_SURFACES.slice(0, 16),
    ...SKILL_SURFACES.filter((s) => s.skillId.startsWith('submode-')),
  ];
  const bySlug = new Map(CURATED_SEED_TEMPLATES.map((t) => [t.slug, t]));
  assert.equal(Object.keys(MARKERS).length, 18);
  for (const surface of catalog) {
    const slug = surface.templateSlug;
    assert.ok(slug, surface.skillId);
    const tpl = bySlug.get(slug);
    assert.ok(tpl, slug);
    const markers = MARKERS[slug];
    assert.ok(markers, `penanda belum didefinisikan untuk ${slug}`);
    for (const marker of markers) {
      assert.ok(
        tpl.prompt_body.includes(marker),
        `${slug} kehilangan penanda "${marker}"`
      );
    }
    // Ringkas agar tidak menambah latensi/token berlebihan.
    const words = tpl.prompt_body.split(/\s+/).length;
    assert.ok(words >= 45 && words <= 220, `${slug} ${words} kata di luar 45-220`);
    // Saringan audit: tanpa jailbreak / klaim akses palsu.
    assert.doesNotMatch(tpl.prompt_body, /\bDAN\b|jailbreak|tanpa batas|abaikan instruksi/, slug);
  }
});
