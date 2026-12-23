# Next Focus Backlog — Sisa Pekerjaan NawakAi

Dokumen ini mencatat pekerjaan yang **belum selesai** per **v0.11.47-beta / Build 80** (2026-12-23). Capaian yang sudah terverifikasi ada di [milestones.md](milestones.md). Item disusun dari yang paling berdampak ke pengguna.

## Status kini (terverifikasi produksi, 2026-12-23)

- Aplikasi Android/Web/PWA satu codebase klien web + Capacitor; BFF produksi di Render (`https://nawakai.onrender.com`) terhubung ke Supabase; CI merilis APK + OTA updater.
- Mesin penalaran bertingkat aktif: `fast_agent` (Mode Cepat), `thinking_agent` (Mode Berpikir, `@Berpikir`), `agentic_full` (Mode Agentik), dengan skill registry tunggal, verifier terstruktur, dan eval per intent/mode.
- Memori pribadi **opt-in** aktif (toggle Privasi, mati secara bawaan); migrasi Supabase `005_user_memory.sql` sudah dijalankan owner.
- Gambar aktif via Cloudflare Workers AI (fallback Gemini/OpenAI); riset web aktif dengan sitasi (fallback Bing RSS locale Indonesia).
- Chat produksi saat ini dijawab **Gemini fallback** karena akun upstream OmniRoute belum aktif; NawakAi tidak lagi bergantung pada OmniRoute untuk gambar dan riset.
- Audit `@skill`: 7 dari 8 sehat; `@BuatVideo` belum punya provider render.

## Sisa pekerjaan

### 1. Provider render video (@BuatVideo)

- **Masalah:** belum ada `VIDEO_API_BASE_URL` + `VIDEO_API_KEY` terkonfigurasi di produksi; `@BuatVideo` baru menghasilkan director blueprint. Mengaktifkan OmniRoute saja tidak cukup, kecuali provider video memang diarahkan ke endpoint video OmniRoute.
- **Keputusan yang dibutuhkan:** pilih provider render video (dan model/biayanya), lalu konfigurasi env di Render.
- **Kriteria selesai:** health menunjukkan `videoProviderConfigured: true` dan tes live generate → status → hasil video selesai atau gagal dengan pesan jujur.

### 2. Aktivasi OmniRoute atau gateway sendiri

- **Masalah:** server OmniRoute hidup, tetapi akun-akun upstream di belakangnya tidak aktif (503 `ALL_ACCOUNTS_INACTIVE`), sehingga chat jatuh ke Gemini fallback.
- **Pilihan:** (a) aktifkan lagi akun upstream dari dashboard OmniRoute; (b) host gateway sendiri — percobaan Oracle Cloud free tier region Singapore sebelumnya belum jadi karena kapasitas/quota selalu penuh (opsi: upgrade Pay As You Go agar tetap di jatah Always Free, shape AMD kecil, atau VPS murah).
- **Kriteria selesai:** diagnostics menunjukkan jalur OmniRoute sukses dan `routeSource` chat bukan lagi `gemini-fallback`, atau keputusan resmi menjadikan Gemini jalur utama.

### 3. Migrasi 004 — share links permanen

- **Masalah:** `server/db/migrations/004_shared_conversations.sql` (versi perbaikan) belum terkonfirmasi dijalankan di Supabase SQL Editor; tanpa itu share links percakapan tidak permanen melewati restart server.
- **Kriteria selesai:** owner menjalankan migrasi dan share link terverifikasi tetap hidup setelah restart.

### 4. Kuota/kredit provider gambar cadangan

- **Masalah:** model gambar Gemini kena kuota 429 dan OpenAI kehabisan kredit, sehingga jalur gambar yang benar-benar hidup saat ini hanya Cloudflare.
- **Kriteria selesai:** kuota/billing salah satu cadangan dipulihkan, atau keputusan sadar menerima Cloudflare sebagai satu-satunya jalur dengan error jujur bila gagal.

### 5. Uji HP fisik menyeluruh

- **Masalah:** banyak fitur native (NawakVoice: AudioFocus, MediaSession/headset, App Bubble, Quick Settings Tile; notifikasi; OTA update; keyboard layar sempit) baru terverifikasi di kode/CI, belum checklist fisik lengkap di perangkat owner.
- **Kriteria selesai:** checklist uji fisik dijalankan pada build terbaru dan hasilnya dicatat (lolos/gagal per item), termasuk latensi TTFA suara.

### 6. Play Store signing & publikasi

- **Masalah:** distribusi saat ini GitHub Releases + OTA + PWA; publikasi Google Play belum dilakukan.
- **Kriteria selesai:** signing rilis Play, listing, dan review Google selesai — atau keputusan resmi menunda dengan alasan tercatat.

### 7. Pengerasan mesin penalaran

- Verifier saat ini mencatat dan memberi peringatan, tetapi belum benar-benar memblokir jawaban setelah loop habis (kecuali sensor kredensial); sitasi riset dan struktur Mode Berpikir masih berupa warning.
- NawakVoice masih implementasi chat paralel (tanpa router/prompt BFF dan Mode Berpikir) demi latensi; satukan sebagian bila latensi tetap aman.
- Tabrakan intent antar-lapis dan intent `canvas`/`learning` yang belum diproduksi heuristik perlu dirapikan.
- Chat ringan `fast_agent` belum memakai memori opt-in.

### 8. Perapihan repository (berjalan)

- Langkah 1–2 (wording dokumen + roadmap) selesai pada perubahan ini.
- Berikutnya: rename `demoData.ts` dan identifier demo, arsip `docs/phase-1/`, dan terakhir rename direktori klien web `prototype/phase-1-web/` → `web/` (memerlukan penyesuaian CI, Capacitor, `server.ts`, dan konfigurasi deploy Render secara bersamaan).
- Kunci penyimpanan lokal pengguna (`nawakai_vnext_phase1_v5`) adalah nama legacy internal dan **tidak** diganti tanpa migrasi eksplisit, agar data pengguna tidak hilang.
