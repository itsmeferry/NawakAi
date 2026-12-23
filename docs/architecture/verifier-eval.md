# Verifier & Eval NawakAi

Dokumen ini menjelaskan pemeriksa QA Reviewer dan cakupan evaluasi
luring NawakAi. Istilah mode mengikuti repo: Mode Cepat (`fast_agent`),
Mode Berpikir (`thinking_agent`), Mode Agentik (`agentic_full`), dan
pipeline Studio (`nawak_clone_11_stage`).

## Verifier QA Reviewer

Implementasi: `server/verifier.ts`, dipakai `server/orchestrator.ts`
pada jalur cepat maupun jalur multi-agen. Hasil orkestrator membawa
`qaApproved`, `qaStatus` (`approved`/`degraded`/`blocked`), dan
`qaNotes`. Semua isu verifier berlevel `error`: `approved` `false`
berarti output **ditolak** dan loop perbaikan berjalan lagi. Bila loop
habis, `finalizeVerifiedOutput` menjadi gerbang akhir — output tidak
pernah dikirim diam-diam:

| Pemeriksaan | Kode isu | Level |
| --- | --- | --- |
| Output kosong / terlalu pendek | `output_too_short` | error |
| Pola kredensial sensitif | `secret_leak` | error |
| Penanda belum selesai (`[insert …]`, `{{…}}`, `TODO:`, lorem ipsum) | `placeholder_unfinished` | error |
| Nama variabel lingkungan / istilah internal server | `internal_term_leak` | error |
| Output NawakStudio tanpa struktur file/langkah teknis | `studio_structure_missing` | error |
| Output riset tanpa sitasi | `research_citations_missing` | error → degraded |
| Output Mode Berpikir tanpa struktur analisis/kesimpulan | `thinking_structure_weak` | error → degraded |

- **Blocked** (`output_too_short`, `secret_leak`,
  `placeholder_unfinished`, `internal_term_leak`): output diganti teks
  aman berbahasa Indonesia; isi aslinya tidak tampil sama sekali.
  Sensor kredensial tetap berlaku.
- **Degraded** (`research_citations_missing`,
  `thinking_structure_weak`, `studio_structure_missing`): output tetap
  dikirim setelah loop habis, tetapi ditempeli **Catatan QA NawakAi**
  yang terlihat pengguna (mis. sitasi belum terverifikasi ke sumber
  primer, struktur analisis belum terverifikasi), `qaApproved: false`,
  dan trace QA Reviewer berstatus `failed`.
- Jalur cepat `fast_agent` satu panggilan melewati gerbang yang sama.

Catatan perilaku:

- Riset tanpa sitasi ditolak dan memicu loop riset ulang. Pengecualian
  hemat kuota: hasil fallback lokal (`local-safe`) tidak diulang —
  pencarian yang sama tidak akan menambah sitasi — tetapi tetap
  dikirim sebagai `degraded` dengan catatan QA, bukan lolos bersih.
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
- `verifier` — output baik lolos utuh, kebocoran kredensial dan
  placeholder ditolak, riset tanpa sitasi dan Mode Berpikir tanpa
  struktur ditolak, loop habis menghasilkan `degraded` bercatatan QA
  atau `blocked` berteks aman.
- Kategori lama tetap ada: `walikan_daerah`, `file_security`,
  `secret_guard`, `sandbox_policy`.

Backtest skenario (`BACKTEST_SCENARIO_BANK`) tidak diubah pada langkah
ini; kategori backtest tetap `typo_slang`, `walikan_daerah`, dan
`skill_mention`.

## Cara menjalankan

Dari root repo:

```bash
NODE_PATH=$PWD/web/node_modules \
  web/node_modules/.bin/tsx --test server/__tests__/*.test.ts
```

`NODE_PATH` diperlukan karena dependensi server saat ini terpasang di
`web/node_modules`; repo belum punya `package.json`
di root. Suite eval yang sama juga dapat dipanggil lewat endpoint BFF
yang sudah ada, dan dijalankan bot backtest sebagai eval lokal.

Test klien:

```bash
cd web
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
  terstruktur tanpa kata-kata itu akan ditolak lalu dikirim `degraded`
  bercatatan QA setelah loop habis, dan jawaban lemah yang kebetulan
  memakai kata itu dapat lolos.


Catatan 2026-12-23: intent `learning`/`canvas` (lantai `thinking_agent`) dinilai dengan struktur sesuai intent (`learning_structure_weak`: langkah/contoh/latihan; `canvas_structure_weak`: judul/bagian), bukan kata kunci kesimpulan Mode Berpikir. Budget Gemini untuk tier terstruktur/builder diperpanjang (32 dtk) dan orkestrator melakukan satu percobaan ulang ringkas sebelum menyerah ke local-safe.
