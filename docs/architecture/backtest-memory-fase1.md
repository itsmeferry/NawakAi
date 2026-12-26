# Backtest Harian + Memory Consolidation — Fase 1

## Backtest harian (sudah terjadwal, diperkuat)
- Workflow `.github/workflows/backtest-bot.yml` sudah jalan otomatis
  **setiap hari 08.00 WIB** (cron `0 1 * * *` UTC) + `workflow_dispatch`.
- Fase 1 menambah dataset emas offline `server/backtestGolden.ts`
  (23 kasus: routing, skill_mention, berpikir, voice_task, jawaban),
  skor per kategori, dan perbandingan ke `server/backtest-baseline.json`.
  Skor/kategori turun dari baseline = run gagal (regresi terlihat, bukan diam).
- Live scenario lama (typo/walikan/skill/image) tetap jalan seperti sebelumnya.
- Naikkan baseline hanya lewat PR yang di-ACC; kasus gagal baru ditambah
  jadi dataset setelah diperbaiki (fase 3).

## Memory consolidation (opt-in)
- `POST /api/bff/v1/memory/consolidate` (auth wajib, consent wajib).
  Body opsional `{ episodes: [{ role, content }] }`.
- Ekstraksi konservatif hanya pola eksplisit user ("ingat bahwa…",
  "saya suka…", "selalu jawab…"); bukan tebakan dari chat biasa.
- Jenis: episodic (kedaluwarsa 90 hari), semantic (fakta/preferensi,
  tanpa kedaluwarsa otomatis), procedural (workflow, 180 hari).
- Dedupe nyaris identik menaikkan `confidence` + `source_count`;
  konflik preferensi dimenangkan yang terbaru.
- Hasil tetap tampil di `GET /memory` (dengan kind/confidence/expiry)
  dan bisa diedit/dihapus user seperti biasa. Consent mati = tidak
  dibaca, tidak ditulis, tidak diekstrak.
- **Migration `008_memory_consolidation.sql` perlu dijalankan manual**
  di Supabase SQL Editor agar kind/confidence persisten. Sebelum itu
  BFF fallback in-process dan melaporkan `storage: "memory"` jujur.

## Batas jujur
- Konsolidasi belum terjadwal otomatis per user (endpoint siap; pemicu
  berkala dari client/server adalah langkah berikut).
- Ekstraksi berbasis aturan, belum LLM; sengaja konservatif.
- Tidak ada self-modifying code: perbaikan dari kegagalan backtest
  tetap lewat PR + ACC.

## Audit run historis (2026-12-26)
- Workflow yang sama dipakai, tidak ada scheduler baru. Telegram report
  yang ada tetap dipakai; laporan kini memuat baris `Skor Golden Dataset`.
- Run #19 (26 Des) gagal, #18 gagal, #17 sukses; mayoritas run historis
  gagal di step `Run NawakAi Automated Backtest Bot`.
- Akar: kriteria keluar lama = 1 skenario live gagal (LLM acak/kuota
  gambar) memerahkan seluruh run. Sekarang run gagal hanya bila skor
  live < 70%, golden/localEval regresi, health mati, atau kebocoran.
- Patch workflow untuk menyertakan baris Golden di Telegram: lihat
  `docs/architecture/backtest-telegram-golden.patch.md` bila push
  workflow ditolak permission GitHub App.
