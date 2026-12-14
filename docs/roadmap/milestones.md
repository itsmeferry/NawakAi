# Delivery Milestones & Approval Gates

**Status Keseluruhan (`v0.10.13-beta` / Build `30`):** **Seluruh Phase 0 – Phase 7 (Lingkup Aplikasi Android/Web Hybrid, Gateway AI & CI/CD) telah selesai dikerjakan** dan tercatat selesai pada milestone saat ini.

> **Catatan Pemisahan Backlog:** Item infrastruktur backend produksi, *isolated build worker*, serta uji coba perangkat fisik/rilis publik yang belum dikerjakan dipisahkan secara khusus di bagian bawah dan di [`NEXT-FOCUS-BACKLOG.md`](NEXT-FOCUS-BACKLOG.md) sebagai bahan fokus pengembangan selanjutnya.

---

## Ringkasan Penyelesaian Phase (0 – 7)

| Phase | Cakupan | Status | Hasil Utama yang Sudah Dikerjakan |
|---|---|---|---|
| **Phase 0** | Repository Audit | **Selesai** | Audit struktur repo, identitas `com.nawakai.fsw`, pelestarian aset v4 (`assets/brand/` & `assets/source/`), `MASTER_BUILDER.md`, standar permanen `VERSIONING.md`, lisensi/keamanan, dan `Web/Preview/APK Parity Lock`. |
| **Phase 1** | UI Foundation | **Selesai** | Antarmuka Material 3 Expressive & Material You (14 palet seed + Kustom Seed), 10 bahasa + *Bahasa Pintar*, App Drawer (tanpa bottom nav), Onboarding persisten, `HistoryLibraryView` multi-select, `SettingsViews` + APK Updater di *Tentang NawakAi*, PWA (`vite-plugin-pwa`), serta shell Capacitor Android 17 (API 37, 120Hz, IME parity). |
| **Phase 2** | Backend Foundation (Client & Local Gateway) | **Selesai (Tahap Gateway/Client)** | Server Express (`prototype/phase-1-web/server.ts`) dengan `/api/gemini/health`, `/api/gemini/generate`, `/api/gemini/stream` (SSE), klien **OmniRoute** (`omnirouteService.ts`) OpenAI-compatible (`/v1/chat/completions`), rotasi API key, Auto-Combo (`combo-fast`, `combo-structured`, `combo-builder`), serta penyimpanan lokal + IndexedDB (`idbStore.ts`). |
| **Phase 3** | NawakNgobrol Execution | **Selesai (Client/Gateway)** | `workflowRouter.ts` (`casual_chat`, `light_task`, `studio_handoff`), output terstruktur (ringkasan, to-do, draf email/pesan, konversi format, *artifact card*, blok kode), menu attachment `+` aktif penuh (Foto, Kamera native/web `CameraCaptureModal`, File, Library) + `AttachmentPill`, dikte suara real-time, header terpusat + menu `⋯`, dan Bento Grid 2×2 riwayat. |
| **Phase 4** | NawakStudio Execution | **Selesai (UI Workspace & Handoff)** | Top bar `Studio` terpusat + menu `⋯` khusus project, Bento Grid riwayat project, composer terpadu, Wizard NawakStudio, pratinjau proyek/kode interaktif, dan handoff dua arah dari Ngobrol/Voice. |
| **Phase 5** | NawakVoice | **Selesai (Web + Native Android 17)** | Streaming TTS per kalimat (<800 ms TTFA via `voiceStreamEngine.ts`), *barge-in* VAD lokal (non-native), 8 ekspresi maskot vektor GPU 120Hz (`VoiceOrb.tsx`), 3 persona (**Nawak Santai**, **Nawak Fokus**, **Nawak Malam**), transkrip live + salin cepat & handoff, lencana `<Mic />` di riwayat, Voice-to-Action MCP Cards, serta `NawakVoicePlugin.kt` (Audio Focus, headset `MediaSession`, App Bubble, shortcut), `NawakVoiceTileService.kt` (Quick Settings Tile), dan kustomisasi rate/pitch/volume TTS native. |
| **Phase 6** | Agents & Skills | **Selesai (UI, Katalog & Simulasi Alur)** | Halaman `SkillsView` (**Nawak Clone** 11-tahap + `Auto-Pipeline`), katalog **25 MCP Tools** (`omniRouteMcp.ts`), `AppFunctions` Android (`NawakSystemPlugin.kt`), dan pelacakan tugas non-blocking di `Tasks`. |
| **Phase 7** | Integrations & Release | **Selesai (CI/CD & OTA APK)** | GitHub Actions `.github/workflows/android-ci.yml` (validasi `VERSIONING.md`, `Parity Lock`, TypeScript/Vite build, `:app:assembleDebug` & `:app:assembleRelease` + publikasi GitHub Releases), cek & pasang update OTA APK di aplikasi, ProGuard/R8 rules, dan ekspor/reset data lokal. |

---

## Catatan Tambahan — Fokus Selanjutnya (Belum Dikerjakan)

Bagian ini dipisahkan tersendiri dari daftar phase di atas sebagai bahan fokus sprint berikutnya (detail lengkap tersedia di [`docs/roadmap/NEXT-FOCUS-BACKLOG.md`](NEXT-FOCUS-BACKLOG.md)):

1. **Backend Produksi & Autentikasi (Lanjutan Phase 2):** Autentikasi akun multi-perangkat, database server-side & object storage persisten, antrean job (*queue*), serta kontrol kuota/telemetri server.
2. **Generator File & Search Produksi Ngobrol (Lanjutan Phase 3):** Pembuatan file biner (PDF/DOCX/gambar) di sisi server dan integrasi pencarian web + sitasi live yang terverifikasi.
3. **Isolated Remote Build Worker Studio (Lanjutan Phase 4):** Sandbox worker terpisah di cloud untuk menjalankan kompilasi Gradle APK, build Web, unit test, log streaming, dan rollback artefak secara nyata dari aplikasi.
4. **Uji Perangkat Fisik Android 17 (Lanjutan QA Phase 5):** Verifikasi langsung di HP Android 17 untuk tombol headset Bluetooth `MediaSession`, App Bubble, Quick Settings Tile, *Audio Focus*, dan latensi suara di jaringan nyata.
5. **Orkestrator Multi-Agen & Evaluasi (Lanjutan Phase 6):** Runtime eksekusi agen persisten di backend, QA validator independen, memory vektor opt-in, dan suite evaluasi otomatis.
6. **Integrasi Eksternal & Rilis Publik (Lanjutan Phase 7):** GitHub OAuth & push/PR dengan persetujuan owner, push notification server (FCM), *signing key* Play Store permanen, serta audit keamanan infrastruktur backend.

## Gate Rule
Pembaruan status phase di atas menandai selesainya seluruh cakupan implementasi aplikasi dan pipeline CI/CD hingga `v0.10.13-beta` (`Build 30`), sedangkan item backend produksi & verifikasi perangkat fisik tetap terlacak terpisah pada [`NEXT-FOCUS-BACKLOG.md`](NEXT-FOCUS-BACKLOG.md) hingga masing-masing teruji dan disetujui owner.
