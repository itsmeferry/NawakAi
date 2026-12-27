# Tahap 2 prompts.chat — skill ke-15 Buat Prompt

Adaptasi pola `Prompt Generator for Language Models` dari prompts.chat
(dataset CC0; pola saja, tidak impor mentah), dipadatkan bahasa Indonesia.

- Katalog: `skill-buat-prompt` (Buat Prompt) di
  `web/src/data/skillRegistry.ts`, intent `canvas`, mode `fast_agent`,
  template `nawak-buat-prompt` di `server/promptEngine.ts`.
- `@BuatPrompt` di popover composer (`SkillMentionPopover.tsx`, tanpa
  toolMode seperti `@Berpikir`); router server membaca mention itu sebagai
  intent `canvas`.
- Routing natural: "buatkan prompt ..." (termasuk "buatkan prompt gambar
  ...") adalah tugas menulis prompt (`canvas`), bukan render media;
  "buatkan gambar ..." tetap `image`.
- Template menghasilkan satu prompt siap pakai dalam blok kode: peran,
  konteks, placeholder `[isi: ...]`, instruksi, format output, batasan,
  contoh singkat, dan verifikasi anti-mengakali-aturan/anti-klaim-akses-palsu.
- Backtest: permukaan skill 18 -> 19, @skill eksplisit 8 -> 9, golden
  71 -> 74 kasus; baseline per skill ditambah `skill-buat-prompt`.

Catatan rilis: menyentuh web client (katalog + popover), jadi efek di
aplikasi terasa setelah APK berikutnya; tanpa bump versi di PR ini.
