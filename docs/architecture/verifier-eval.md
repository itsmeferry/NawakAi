# Verifier & Eval NawakAi

Dokumen ini menjelaskan pemeriksa QA Reviewer dan cakupan evaluasi
luring NawakAi. Istilah mode mengikuti repo: Mode Cepat (`fast_agent`),
Mode Berpikir (`thinking_agent`), Mode Agentik (`agentic_full`), dan
pipeline Studio (`nawak_clone_11_stage`).

## Verifier QA Reviewer

Implementasi: `server/verifier.ts`, dipakai `server/orchestrator.ts`
pada jalur cepat maupun jalur multi-agen. Bentuk hasil orkestrator tidak
berubah: `qaApproved` dan `qaNotes` tetap ada. Verifier mengembalikan
isu terstruktur (`code`, `severity`, `message`); `approved` hanya
`false` bila ada isu berlevel `error`. Isu `warning` dicatat sebagai
catatan agar keterbatasan output terlihat tanpa memblokir alur yang sah.

| Pemeriksaan | Kode isu | Level |
| --- | --- | --- |
| Output kosong / terlalu pendek | `output_too_short` | error |
| Pola kredensial sensitif | `secret_leak` | error |
| Penanda belum selesai (`[insert …]`, `{{…}}`, `TODO:`, lorem ipsum) | `placeholder_unfinished` | error |
| Nama variabel lingkungan / istilah internal server | `internal_term_leak` | error |
| Output NawakStudio tanpa struktur file/langkah teknis | `studio_structure_missing` | error |
| Output riset tanpa sitasi | `research_citations_missing` | warning, atau error bila `expectCitations` |
| Output Mode Berpikir tanpa struktur analisis/kesimpulan | `thinking_structure_weak` | warning |

Catatan perilaku:

- Riset tanpa sitasi secara bawaan adalah warning, bukan penolakan.
  Alasannya: saat pencarian langsung sedang memakai fallback lokal,
  mengulang pencarian yang sama di loop QA hanya membakar kuota tanpa
  menambah sitasi. Pemanggil yang mewajibkan sitasi dapat menyalakan
  `expectCitations`.
- Pemeriksaan istilah internal hanya menandai pola yang tidak ambigu
  (nama variabel lingkungan, `.env`, nama tabel internal). Kata umum
  tidak ditandai agar pembahasan teknis yang sah tidak terblokir.
  Scrubber di `server/reasoningEngine.ts` tetap menjadi lapisan pertama
  yang membersihkan teks sebelum verifier melihatnya.
- Semua pemeriksaan bersifat heuristik luring: tidak ada panggilan
  model atau jaringan, dan tidak ada klaim bahwa fakta sudah terverifikasi
  ke sumber primer. Verifier menandai risiko, bukan membuktikan kebenaran.

## Eval luring

Implementasi: `runAutomatedEvalSuite()` di `server/evalSuite.ts`.
Bentuk laporan tidak berubah (`total`, `passed`, `failed`,
`scorePercent`, `allGreen`, `cases`), sehingga konsumen yang ada —
endpoint BFF dan `server/scripts/runBacktest.ts` — tetap kompatibel.
Kategori kasus kini meliputi:

- `intent_routing` — kasus routing awal `rt-01` s.d. `rt-04`.
- `intent_coverage` — satu kasus untuk masing-masing dari 10 intent
  penalaran: `chat`, `research`, `image`, `video`, `pdf`, `summarize`,
  `studio`, `task_plan`, `canvas`, `learning`. Intent `canvas` dan
  `learning` dipilih lewat skill aktif, sesuai jalur registry skill;
  intent lain dikenali dari bunyi permintaannya oleh `heuristicPlan`.
- `mode_coverage` — satu kasus untuk tiap mode eksekusi:
  `fast_agent`, `thinking_agent`, `agentic_full`, memakai
  `detectModeLocally` orkestrator sebagai satu sumber keputusan.
- `verifier` — output baik lolos, kebocoran kredensial ditolak, riset
  tanpa sitasi ditandai, placeholder ditolak.
- Kategori lama tetap ada: `walikan_daerah`, `file_security`,
  `secret_guard`, `sandbox_policy`.

Backtest skenario (`BACKTEST_SCENARIO_BANK`) tidak diubah pada langkah
ini; kategori backtest tetap `typo_slang`, `walikan_daerah`, dan
`skill_mention`.

## Cara menjalankan

Dari root repo:

```bash
NODE_PATH=$PWD/prototype/phase-1-web/node_modules \
  prototype/phase-1-web/node_modules/.bin/tsx --test server/__tests__/*.test.ts
```

`NODE_PATH` diperlukan karena dependensi server saat ini terpasang di
`prototype/phase-1-web/node_modules`; repo belum punya `package.json`
di root. Suite eval yang sama juga dapat dipanggil lewat endpoint BFF
yang sudah ada, dan dijalankan bot backtest sebagai eval lokal.

Test klien:

```bash
cd prototype/phase-1-web
npm test
npm run lint
```

## Batas heuristik yang diketahui

- Deteksi intent dan mode berbasis pola kata; parafrase yang jauh dari
  pola dapat salah kelas. Kasus eval menjaga pola yang sudah dikenal,
  bukan menjamin semua rumusan bahasa.
- Verifier tidak memeriksa kebenaran faktual, hitungan, atau kesesuaian
  sitasi dengan klaimnya; itu tetap tugas riset bersumber dan peninjauan
  manusia untuk keputusan penting.
- Penanda struktur Mode Berpikir adalah daftar kata penanda
  (kesimpulan, rekomendasi, risiko, dan sejenisnya). Jawaban yang
  terstruktur tanpa kata-kata itu akan menerima warning, dan jawaban
  lemah yang kebetulan memakai kata itu dapat lolos tanpa warning.
