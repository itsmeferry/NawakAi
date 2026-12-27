# Fase 4 — Backtest per Skill (18 Permukaan)

Backtest harian sekarang menilai **tiap skill**, bukan hanya routing umum.
Skill tidak upgrade sendiri: skor per skill + kandidat kegagalan (Fase 3)
membuat upgrade-nya terukur dan masuk lewat PR yang di-ACC Ferry.

## Cakupan: 18 permukaan

- **14 skill katalog** (`web/src/data/skillRegistry.ts`): Nawak Clone,
  Social & Brand Copywriter, Bahasa Daerah & Walikan, Structured Document
  Drafter, PDF & File Summarizer, Topic & Market Explorer, Poster & Visual
  Concept, Daily Focus & Task Breakdown, Android Compose Scaffolder,
  Responsive Web Workspace, Multi-File Bug Investigator, Table & KPI
  Structurer, Voice-to-Workflow Router, Accessible Audio Summary.
- **4 permukaan di luar katalog**: @Berpikir, Kanvas, Belajar Terpandu,
  @BuatVideo.
- **Kedelapan @skill popover diuji eksplisit satu-satu**
  (`MENTION_GOLDEN_CASES`): @Berpikir, @RisetWeb, @BuatGambar (Images),
  @BuatVideo (Video), @BuatPDF, @RingkasDokumen, @StudioBuilder,
  @RencanaTugas — walau sebagian tumpang tindih katalog, tidak ada yang
  hanya diasumsikan tercakup.
- **Voice eksplisit**: permukaan Voice-to-Workflow Router + Accessible
  Audio Summary, plus kasus `voice_task` untuk perintah suara gambar,
  video, riset, rencana, ringkasan, PDF, dan Studio.
- 11 aspek Nawak Clone adalah panduan satu eksekusi, bukan 11 skill
  terpisah.

## Yang diuji harian (offline, tanpa kuota)

Tiap permukaan 2 kasus golden di `server/backtestGolden.ts`
(`SKILL_SURFACES` + `SKILL_GOLDEN_CASES`, total golden 71 kasus):

1. **Dispatch** — skill aktif meneruskan intent yang benar dan slug
   template-nya terdaftar di `server/promptEngine.ts` (atau memang `null`).
2. **Natural** — prompt tanpa skill aktif dikenali routing sendiri
   (untuk Bahasa Daerah/Walikan + Voice Router: normalisasi daerah dan
   perintah suara dieksekusi sebagai tugas; untuk @Berpikir: modenya).

Skor per skill tampil di laporan `backtest-latest.md` (bagian
"Skor per Skill") dan dibandingkan ke `bySkill` di
`server/backtest-baseline.json`; turun = regresi, run harian gagal.
Kegagalan menjadi kandidat Fase 3 berkategori `skill:<id>`.

## Perbaikan routing dari fase ini

Kasus natural menemukan prompt skill yang dulu jatuh ke `chat`; diperbaiki
dengan kata kunci spesifik di `server/reasoningEngine.ts`: caption/tabel/
memo → `canvas`, rencana tugas → `task_plan`, bangun website / debug
error / perbaiki bug → `studio`.

## Batas jujur

- Yang harian adalah routing + dispatch + integritas template, termasuk
  @BuatGambar/@BuatVideo/voice_task di level routing. Kualitas keluaran
  live tetap rotasi/manual: generate gambar berkuota (live maks 1/hari di
  workflow), render video belum ada provider (hasilnya blueprint —
  yang diuji harian routing + kejujurannya), STT/TTS + tempo suara wajib
  tes HP, Studio penuh/preview manual.
- 7 dari 14 skill katalog belum punya template prompt (`templateSlug:
  null`); perilakunya bergantung intent saja — kandidat upgrade berikutnya.
- Metadata `SKILL_SURFACES` adalah cermin registry web; test fase 4
  menjaga keduanya tidak drift, tapi menambah skill tetap harus
  memperbarui keduanya.

## Log tanya-jawab Live

Laporan `docs/reports/backtest-latest.md` (artifact workflow) kini memuat
bagian **Log Tanya-Jawab Live** untuk semua kasus Live, lulus maupun gagal:
prompt terpilih, prompt ternormalisasi bila berbeda, dan ringkasan jawaban
NawakAi (`outputPreview`). Sebelumnya prompt + jawaban hanya tercatat untuk
kasus gagal, sehingga run yang lulus penuh tidak menyisakan bahan review.

Prompt dan jawaban dilewatkan redaksi yang sama dengan kandidat dataset
(`redactCandidateText`: token/JWT, email, nomor telepon, angka panjang)
plus escape markdown. Log ini bahan review/memory untuk manusia — ia tidak
mengubah prompt/routing otomatis; perbaikan tetap lewat kandidat dataset
dan PR yang di-ACC.
