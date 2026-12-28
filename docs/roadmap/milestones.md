# Delivery Milestones — NawakAi

Dokumen ini mencatat capaian NawakAi yang sudah terverifikasi, per tahap. Pekerjaan yang belum selesai ada di [NEXT-FOCUS-BACKLOG.md](NEXT-FOCUS-BACKLOG.md); riwayat versi lengkap ada di [CHANGELOG.md](../../CHANGELOG.md).

Status saat dokumen ini diperbarui: **v0.12.0-rc / Build 133** (2026-12-27), siklus RC 0.12 (stabilisasi inti) berjalan; aturan siklus di [VERSIONING.md](../../VERSIONING.md).

## Fondasi (Phase 0–7, selesai)

- **Phase 0** — Audit repository & Parity Lock.
- **Phase 1** — Fondasi UI Material 3 Expressive, shell Android 17 (API 37), klien web/PWA/Capacitor satu codebase. Backlog historisnya diarsipkan di [implementation-backlog-2026-12.md](../archive/implementation-backlog-2026-12.md) (selesai di v0.10.13-beta).
- **Phase 2** — Backend foundation: BFF produksi di Render (`https://nawakai.onrender.com`), Supabase DB/Auth/Storage, gateway client.
- **Phase 3** — NawakNgobrol: chat, lampiran, skill `@mention`, dikte suara.
- **Phase 4** — NawakStudio: workspace project, builder, handoff.
- **Phase 5** — NawakVoice: streaming TTS, barge-in VAD, persona suara, kontrol Android 17 (di kode; uji HP fisik menyeluruh masih tersisa).
- **Phase 6** — Agen & Nawak Clone: orchestrator server, katalog skill/MCP.
- **Phase 7** — CI/CD: GitHub Actions membangun & merilis APK, OTA updater di aplikasi, versioning permanen ([VERSIONING.md](../../VERSIONING.md)).

Backend dan orkestrasi produksi (BFF Control Plane, dokumen/gambar/riset server-side, sandbox build Studio, approval gate, push FCM, audit keamanan) dibangun di atas fondasi ini dalam gelombang-gelombang berikutnya.

## Mesin penalaran & skill registry (2026-12-23, PR #25–#33)

- **Skill registry tunggal** (PR #25) — 14 skill bawaan satu sumber kebenaran dengan metadata intent/mode/template.
- **Mode Berpikir `thinking_agent`** (PR #26, #29) — mode penalaran di antara `fast_agent` dan `agentic_full`, terpicu `@Berpikir`/perbandingan/keputusan/hitungan, terhubung end-to-end dari NawakNgobrol ke orchestrator BFF.
- **Verifier + eval terstruktur** (PR #27, #28) — QA Reviewer memeriksa kredensial, placeholder, sitasi, dan struktur; eval mencakup 10 intent, 3 mode, dan kasus verifier.
- **Conditional planner + satu transport teks** (PR #30, #31) — chat ringan cukup 1 panggilan LLM; teks Ngobrol satu jalur lewat BFF `/chat/completions`.
- **Label tahap jujur + registry runtime** (PR #32) — "Gunakan Skill" benar-benar mengarahkan pesan berikutnya; label agen menampilkan tahap nyata.
- **Memori pribadi opt-in** (PR #33) — toggle Privasi mati secara bawaan, CRUD + hapus semua, migrasi Supabase `005_user_memory.sql` sudah dijalankan owner.
- Rilis **v0.11.44-beta / Build 77** (PR #34) dan **v0.11.45-beta / Build 78** (PR #35, `@Berpikir` di popover `@mention`).

## Keandalan media & riset (2026-12-23, PR #36–#37)

- **Fallback gambar berantai** Cloudflare → OmniRoute → Gemini → OpenAI dengan pesan error jujur per provider (PR #36, v0.11.46-beta).
- **Akar masalah gambar Cloudflare diperbaiki** (PR #37, v0.11.47-beta): skema flux-1-schnell hanya menerima `prompt`/`steps`/`seed`. Terverifikasi live: generate gambar HTTP 201 via Cloudflare.
- **Fallback riset Bing RSS** tanpa kunci API dengan sitasi asli dan locale Indonesia (PR #36–#37). Terverifikasi live: `@RisetWeb` menjawab dengan 5 sitasi sumber Indonesia.
- Audit `@skill` produksi: 7 dari 8 sehat; hanya `@BuatVideo` yang belum punya provider render.

## Pengerasan mesin penalaran & perapihan repo (2026-12-23, PR #38–#51)

- **Perapihan repo** (PR #38–#41) — label prototype/demo/phase-1 dihapus dari dokumen aktif, `demoData.ts` menjadi `appData.ts`, dokumen lama diarsipkan ke `docs/archive/`, direktori klien direname menjadi `web/` (Render Build Command disesuaikan owner, deploy terverifikasi live).
- **Verifier benar-benar memblokir** (PR #47) — output berbahaya/placeholder/bocor istilah internal diganti teks aman; output terdegradasi (sitasi/struktur lemah) dikirim dengan catatan QA terlihat.
- **NawakVoice sebagian lewat BFF** (PR #48) — suara ringan tetap jalur cepat; perbandingan/riset masuk Mode Berpikir/riset BFF dengan ringkasan lisan dan fallback jujur.
- **Presedensi intent + canvas/learning** (PR #49) — satu urutan prioritas klien+server; heuristik canvas/learning terdeteksi tanpa skill aktif.
- **Chat ringan + memori opt-in** (PR #50) — `fast_agent` memakai memori hanya bila login, toggle opt-in menyala, dan consent server aktif.
- Rilis **v0.11.48-beta / Build 81** (PR #51). Verifikasi: klien 72/72, server 69/69, eval 38/38.

## Entry, akun & Firebase (2026-12-25–26)

- **Gate Splash → Login → Onboarding → Beranda** dengan splash morph final, onboarding bahasa (Bahasa Pintar AUTO, Bahasa Daerah di atas Bahasa Negara) + palet warna, 16 palet global dengan 3 Official Burgundy terpisah/berbadge, launcher 16 alias mengikuti palet.
- **Login Firebase live** di project terpisah `nawakai-app`: Email/Password + verifikasi, profil Firestore realtime, username unik, `@itsmefsw` dengan custom claim Developer, multi-akun tambah/beralih + logout, AppLock biometrik native + PIN 6 digit ter-hash, ubah/reset kata sandi.
- **Google Sign-In native Android** (Credential Manager) rilis v0.11.67-beta setelah SHA fingerprint + `app/google-services.json` terdaftar untuk `com.nawakai.fsw`.
- Catatan jujur: deploy `firestore.rules` terbaru untuk sinkron cloud `avatarPreset` + `phoneNumber` masih menunggu owner; tanpa itu keduanya persisten lokal/cache. Uji HP menyeluruh per rilis tetap di tangan owner (lihat backlog).

## NawakVoice, engine & skill (2026-12-24–27)

- **NawakVoice task engine**: perintah suara mengeksekusi tugas langsung (gambar, dokumen/PDF, riset, Studio, menu); video masih director blueprint tanpa provider render. Streaming Groq-first, TTS ElevenLabs suara desain owner (Nadia/Arga/Sena) dengan cache kalimat 3 lapis, normalisasi teks lisan agar tanda baca tidak dibacakan, subtitle sinkron audio.
- **Routing LLM** otomatis Groq → Gemini → OpenRouter → Requesty → Cloudflare → OpenAI dengan circuit breaker (Requesty free-only, aktif setelah `REQUESTY_API_KEY` diisi di server; Cloudflare Workers AI memakai kredensial NawakImage, kuota Neurons berbagi dengan gambar); OmniRoute nonaktif kecuali `OMNIROUTE_ENABLED=true`.
- **Engine fase 1–4**: backtest harian otomatis + laporan Telegram (skor Live + Golden Dataset), konsolidasi memori opt-in terjadwal (trigger aplikasi + sweep server, retrieval relevan, embedding hybrid opsional mati secara bawaan), kandidat belajar dari kegagalan backtest + koreksi 👎 untuk review manusia (tidak pernah mengubah prompt/routing otomatis), backtest per skill.
- **Katalog skill 16** (termasuk Buat Prompt + Karier & Wawancara dengan mode interview NawakVoice) dan submode Validasi Ide Bisnis + Audit Aksesibilitas; 10 `@skill` eksplisit, 22 permukaan backtest, golden dataset 81 kasus.
- **Timeline global** event-driven satu komponen untuk Ngobrol + semua mode Studio (sapaan murni tanpa timeline, node muncul saat tahap nyata berjalan, penutup Selesai), loader mata dari asset terpusat `web/public/assets/nawakai/eyes/` (111 file, folder duplikat lama dihapus).
- **Bersih-bersih repo bertahap** (2026-12-27): PR Dependabot usang ditutup, manifest dependensi dijujurkan, asset/config usang dan server legacy dihapus, guard bootstrap Developer menolak project Firebase selain `nawakai-app`.

## Urutan siklus rilis menuju v1.0.0

Bump pertama aturan ini sudah rilis sebagai **v0.12.0-rc / Build 133** (2026-12-27). NawakAi memakai aturan versioning baru yang di-ACC Ferry pada 2026-12-27: siklus minor 0.12 → 0.19, masing-masing `rc` (maks 5× bump) → stable (1×) + hotfix (maks 2×), lalu langsung `v1.0.0-rc` → `v1.0.0`. Fokus berurutan: stabilisasi inti, NawakVoice, memory, skill, media, akun & keamanan, polish & aksesibilitas, siap publik, rilis resmi. Detail aturan dan gerbang lolos tiap siklus: [VERSIONING.md](../../VERSIONING.md).

## Belum tercapai

Lihat [NEXT-FOCUS-BACKLOG.md](NEXT-FOCUS-BACKLOG.md): gerbang siklus RC 0.12 (uji HP stabilisasi inti), provider render video (menunggu dana/provider), deploy `firestore.rules` terbaru, migrasi 004 untuk share links permanen, dan Play Store signing/publikasi.
