# Next Focus Backlog — Sisa Pekerjaan NawakAi

Dokumen ini mencatat pekerjaan yang **belum selesai** per **v0.12.0-rc / Build 133** (2026-12-27), siklus RC 0.12 stabilisasi inti. Capaian yang sudah terverifikasi ada di [milestones.md](milestones.md). Item disusun dari yang paling berdampak ke pengguna.

## Status kini (terverifikasi produksi, 2026-12-27)

- Aplikasi Android/Web/PWA satu codebase klien web + Capacitor; BFF produksi di Render (`https://nawakai.onrender.com`) terhubung ke Supabase; CI merilis APK + OTA updater.
- Mesin penalaran bertingkat aktif: `fast_agent` (Mode Cepat), `thinking_agent` (Mode Berpikir, `@Berpikir`), `agentic_full` (Mode Agentik), dengan skill registry tunggal, verifier terstruktur, dan eval per intent/mode.
- Memori pribadi **opt-in** aktif (toggle Privasi, mati secara bawaan); migrasi Supabase `005_user_memory.sql` sudah dijalankan owner.
- Gambar aktif via Cloudflare Workers AI (fallback Gemini/OpenAI); riset web aktif dengan sitasi (fallback Bing RSS locale Indonesia).
- Routing chat otomatis **Groq → Gemini → OpenRouter → Requesty → Cloudflare → OpenAI** dengan circuit breaker (Requesty free-only, aktif setelah `REQUESTY_API_KEY` diisi di server; Cloudflare Workers AI memakai kredensial NawakImage, kuota 10.000 Neurons/hari berbagi dengan gambar, tetap Workers Free agar tidak ada tagihan); OmniRoute nonaktif kecuali `OMNIROUTE_ENABLED=true`.
- Harness tahap 1–3: registry tool server satu pintu (`server/toolRegistry.ts`), loop tool Tier 3 Agentik intent riset saja (`server/toolLoop.ts`, model memanggil `riset-web` maks 3 kali, fallback riset deterministik bila provider tidak mendukung tool calling), dan compaction konteks ekstraktif untuk percakapan panjang (`server/contextCompaction.ts`, tanpa LLM tambahan). Lihat `docs/architecture/harness-registry-tool.md`.
- Login Firebase live di project `nawakai-app` (Email/Password, Google native, multi-akun, AppLock); katalog 16 skill + 10 `@skill`, backtest harian + golden dataset 81 kasus.
- `@BuatVideo` belum punya provider render (blueprint saja); adapter fal/Replicate siap, menunggu keputusan dana/provider owner.

## Sisa pekerjaan

### 1. Provider render video (@BuatVideo)

- **Masalah:** belum ada `VIDEO_API_BASE_URL` + `VIDEO_API_KEY` terkonfigurasi di produksi; `@BuatVideo` baru menghasilkan director blueprint. Mengaktifkan OmniRoute saja tidak cukup, kecuali provider video memang diarahkan ke endpoint video OmniRoute.
- **Keputusan yang dibutuhkan:** pilih provider render video (dan model/biayanya), lalu konfigurasi env di Render.
- **Kriteria selesai:** health menunjukkan `videoProviderConfigured: true` dan tes live generate → status → hasil video selesai atau gagal dengan pesan jujur.

### 2. Deploy `firestore.rules` terbaru

- **Masalah:** rules terbaru (sinkron cloud `avatarPreset` + `phoneNumber`) belum terkonfirmasi terdeploy; tanpa deploy, keduanya persisten lokal/cache dan sinkron cloud bisa ditolak server.
- **Kriteria selesai:** owner deploy rules ke project `nawakai-app` dan perubahan avatar/nomor terverifikasi tersimpan di Firestore.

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

### 7. Kebersihan branch & Dependabot

- Bersih-bersih repo bertahap 2026-12-27: 5 PR Dependabot era `prototype/phase-1-web` sudah ditutup; tersisa 13 PR Dependabot relevan (web/Gradle/Actions) untuk diproses per kelompok dan draft PR #13.
- **Keputusan yang dibutuhkan:** aktifkan "Automatically delete head branches" di Settings repo dan hapus 8 branch mati yang tidak bisa dihapus lewat tool (daftar di laporan cleanup tahap 1).
- Kunci penyimpanan lokal pengguna (`nawakai_vnext_phase1_v5`) adalah nama legacy internal dan **tidak** diganti tanpa migrasi eksplisit, agar data pengguna tidak hilang.
