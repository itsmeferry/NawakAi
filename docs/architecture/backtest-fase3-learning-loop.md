# Fase 3 — Belajar dari Kegagalan Backtest + Koreksi User

Loop belajar tanpa self-modifying: tidak ada prompt/routing yang berubah
otomatis. Kegagalan dan koreksi menjadi **kandidat dataset** berstatus
`pending` yang ditinjau manusia, lalu masuk golden dataset lewat PR ACC Ferry.

## Sumber kandidat

1. **Kegagalan golden + live** (`server/backtestCandidates.ts`): CLI backtest
   harian menulis `docs/reports/backtest-candidates.json` (dedupe per
   prompt+kategori, `occurrences` naik tiap terulang, status
   accepted/rejected tidak pernah direset) dan merangkumnya di laporan
   `backtest-latest.md` (artifact workflow + ringkasan Telegram tetap sama).
2. **Koreksi user** (`server/correctionStore.ts`): menekan 👎 di app mengirim
   prompt + jawaban ke `POST /feedback/corrections`. Syarat privasi: auth
   wajib **dan** consent memori opt-in aktif; teks diredaksi server
   (token/email/telepon/angka panjang) sebelum disimpan; user dapat melihat
   (`GET`) dan menghapus (`DELETE`) koreksinya sendiri.

## Penyimpanan

- Migration `010_user_corrections.sql` (manual Supabase) untuk persistensi;
  sebelum dijalankan koreksi in-process dengan `storage: 'memory'` jujur.
- Kandidat backtest hidup di repo sebagai JSON agar terlihat di diff/artifact.

## Cara meninjau

Lihat kandidat `pending` di laporan harian / JSON, perbaiki routing/prompt,
tambahkan prompt-nya sebagai kasus baru di `server/backtestGolden.ts`,
naikkan baseline bila perlu, lalu tandai kandidat `accepted` — semua lewat PR.

## Batas jujur

- 👎 tidak membawa teks koreksi bebas (belum ada UI-nya); `expected` berisi
  penanda kurang sesuai sampai ditinjau.
- Kandidat live bisa berisi kegagalan transien (kuota/cold-start);
  `occurrences` membantu membedakan pola nyata dari noise.
