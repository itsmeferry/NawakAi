# Next Focus Backlog — Daftar Pengerjaan Sisa (Urutan 1 per 1)

Dokumen ini mencatat seluruh **sisa pengerjaan yang belum selesai** setelah cakupan aplikasi Android/Web Hybrid, gateway AI lokal, dan CI/CD (`v0.10.13-beta` / Build `30`) rampung. Seluruh item disusun berurutan **#1 sampai #18** agar fokus pengerjaan berikutnya berjalan terstruktur satu per satu.

**Progres Saat Ini:** `18 / 18` tugas lanjutan selesai *(Seluruh Gelombang 1–6 rampung — backend BFF aktif 24/7 di Render `https://nawakai.onrender.com` terhubung ke Supabase, signing keystore permanen aktif di GitHub Secrets, distribusi via GitHub Releases + In-App OTA Updater & PWA)*.

---

## Arsitektur Workflow & Rules Pengerjaan

### 1. Poin 1 — Arsitektur Sistem (`App → BFF → OmniRoute → Storage → SSE`)

- **NawakAi App (`prototype/phase-1-web/`)**: Mengirim prompt, suara, dan lampiran (*presigned URL*) tanpa menyimpan API key apa pun di sisi *client*.
- **NawakAi BFF (Control Plane)**: Menangani Auth/Sesi, Database CRUD (Postgres), Object Storage (S3/R2), Rate Limit/Quota, dan Job Queue persisten (`queued → running → validating → completed`).
- **OmniRoute (`agent-itsmefsw` — Execution Plane)**: Menerima request dari BFF lewat `/a2a`, menjalankan Auto-Combo model, rotasi API key, **25 MCP Tools**, dan mengirim tugas *build* ke **Sandbox**.
- **DB & Storage → SSE & Artefak**: Output file (PDF, DOCX, XLSX, gambar, APK) disimpan permanen di Object Storage, lalu respons di-*stream* via SSE ke Web Worker (`nawakWorker.ts`) agar UI tetap 120Hz.

### 2. Poin 2 — Alur Dual-Mode 9 Agen (`intentRouter.ts`)

- **`Intent Analyst`** di `prototype/phase-1-web/src/services/intentRouter.ts` menentukan `executionMode` secara lokal (tanpa memanggil LLM):
- **Jalur Cepat (`fast_agent`)**: Dipakai untuk chat harian, suara *NawakVoice* (target TTFA `<800 ms`), atau maksimal 1 *tool* tunggal (*Buat Gambar* / ekspor dokumen).
  - Alur agen: `Intent Analyst` (atau `Voice Interface Agent` → `Intent Analyst`) → `Ngobrol Specialist` (+ 1 MCP *tool* bila perlu).
  - Melewati `Orchestrator` dan `Planner` (`maxAgentLoops: 1`, `preferLowLatency: true`).
- **Jalur Penuh (`agentic_full`)**: Dipakai untuk proyek *NawakStudio*, mode *Riset Mendalam*, atau aksi berisiko tinggi (`requiresApproval: true`).
  - Alur agen: `Intent Analyst` → `Orchestrator` → `Planner` → Spesialis (`Studio Engineer` / `Research Agent`) → `QA Reviewer` (validasi & *retry* otomatis bila gagal, `maxAgentLoops: 5`).
- **Agen Pendukung**: `Memory & Context Agent` aktif di kedua jalur hanya jika fitur *memory opt-in* diaktifkan oleh pengguna.

### 3. Rules Pengerjaan per Phase

- **Keamanan & Batas Klien**: *Zero* API key/credential di `prototype/phase-1-web/`. Semua request AI, storage, dan repo wajib melewati BFF dengan validasi token serta *approval gate* untuk aksi berisiko tinggi.
- **Performa & UI**: Jaga rendering 120Hz (hindari `backdrop-filter` per kartu scroll, gunakan *debounce* storage, jaga `Capacitor.isNativePlatform()`). Istilah teknis internal (OmniRoute, `/a2a`, `agent-itsmefsw`) tidak ditampilkan di UI utama pengguna.
- **Phase 2 / Gelombang 1 (Task #1–#4)**: Kunci kontrak API BFF dan skema DB terlebih dahulu sebelum menyambungkan fitur AI.
- **Phase 3 / Gelombang 2 (Task #5–#7)**: Semua output dokumen biner (PDF/DOCX/XLSX) dan gambar wajib tersimpan di Object Storage; hasil riset wajib menyertakan sitasi URL terverifikasi.
- **Phase 4 / Gelombang 3 (Task #8–#10)**: Build Studio wajib berjalan di kontainer sandbox terisolasi dengan SSE log, tombol *cancel*, dan *rollback*.
- **Phase 5 / Gelombang 4 (Task #11–#12)**: Wajib uji perangkat Android 17 fisik dengan target TTFA `<800 ms` pada mode `fast_agent`.
- **Phase 6 / Gelombang 5 (Task #13–#15)**: Tugas `agentic_full` wajib lolos validasi `QA Reviewer`; Memory jangka panjang bersifat *opt-in*; suite evaluasi wajib hijau di CI.
- **Phase 7 / Gelombang 6 (Task #16–#18)**: Operasi tulis GitHub wajib persetujuan eksplisit *owner*; lulus audit keamanan sebelum rilis `1.1.0`.

---

## Ringkasan Sisa Pengerjaan per Gelombang

| Gelombang | Sisa Cakupan Phase | Rentang Task | Status |
|---|---|---|---|
| **Gelombang 1** | Backend Produksi & Autentikasi *(Sisa Phase 2)* | Task **#1 – #4** | Selesai |
| **Gelombang 2** | Kemampuan Produksi NawakNgobrol *(Sisa Phase 3)* | Task **#5 – #7** | Selesai |
| **Gelombang 3** | Isolated Remote Build Worker NawakStudio *(Sisa Phase 4)* | Task **#8 – #10** | Selesai |
| **Gelombang 4** | Uji Perangkat Fisik & Kalibrasi NawakVoice *(Sisa Uji Phase 5)* | Task **#11 – #12** | Selesai |
| **Gelombang 5** | Orkestrator Agen, Memory & Evaluasi *(Sisa Phase 6)* | Task **#13 – #15** | Selesai |
| **Gelombang 6** | Integrasi Eksternal, Keamanan & Rilis Publik *(Sisa Phase 7)* | Task **#16 – #18** | Selesai |

---

## Daftar Pengerjaan 1 per 1 (Sequential Execution Checklist)

### Gelombang 1 — Backend Produksi & Autentikasi *(Sisa Phase 2)*

- [x] **1. Task #1 — Backend API Gateway & Database Schema Produksi**
  - **Fokus:** Membangun backend terpusat & database server-side untuk menyimpan profil, percakapan, lampiran, project Studio, dan artefak lintas perangkat.
  - **Kriteria Selesai:** Skema database tervalidasi (`server/db/migrations/001_init.sql`), API CRUD percakapan & project sinkron antar-perangkat, serta zero credential di sisi klien.

- [x] **2. Task #2 — Sistem Autentikasi Akun & Manajemen Sesi**
  - **Fokus:** Mengaktifkan login/registrasi pengguna (token berjangka pendek, refresh aman, dan isolasi mode tamu) terhubung ke menu Akun & Pengaturan.
  - **Kriteria Selesai:** Pengguna dapat masuk di Android APK maupun Web PWA dengan workspace yang tersinkronisasi aman (`server/auth.ts`, `AccountAuthCard.tsx`).

- [x] **3. Task #3 — Object Storage Lampiran & Artefak**
  - **Fokus:** Menyediakan penyimpanan berkas server-side untuk foto, kamera, PDF/DOCX, file kode, dan artefak hasil build dengan validasi MIME, batas ukuran, dan URL akses scoped.
  - **Kriteria Selesai:** Lampiran dari tombol `+` tersimpan permanen di server dengan validasi MIME & presigned URL (`server/storage.ts`).

- [x] **4. Task #4 — Job Queue Persisten, Rate Limit & Quota Control**
  - **Fokus:** Menjalankan antrean tugas server (`queued → running → validating → completed/failed/cancelled`) dengan proteksi retry idempoten, kuota pemakaian, dan log audit model.
  - **Kriteria Selesai:** Tugas panjang tetap berjalan di server dengan idempotency key, rate limit, dan audit log (`server/jobQueue.ts`).

---

### Gelombang 2 — Kemampuan Produksi NawakNgobrol *(Sisa Phase 3)*

- [x] **5. Task #5 — Generator Dokumen Biner Server-Side (PDF, DOCX, Spreadsheet)**
  - **Fokus:** Menghubungkan Ngobrol ke generator dokumen nyata di server untuk menghasilkan file PDF, DOCX, dan CSV/XLSX siap unduh dan bagikan.
  - **Kriteria Selesai:** Berkas hasil ekspor valid dibuka di viewer Android/desktop dan muncul sebagai kartu artefak siap unduh di chat (`server/docGenerator.ts`).

- [x] **6. Task #6 — Pipeline Generasi & Editing Gambar Terkonfigurasi**
  - **Fokus:** Mengaktifkan pembuatan dan penyuntingan gambar nyata dari mode *Buat Gambar* melalui gateway server dan menyimpannya ke Object Storage serta Library.
  - **Kriteria Selesai:** Prompt menghasilkan aset gambar yang dapat dipratinjau dan diunduh langsung di chat (`server/imagePipeline.ts`).

- [x] **7. Task #7 — Live Web Search & Sitasi Sumber Terverifikasi**
  - **Fokus:** Mengintegrasikan pencarian web real-time (khususnya mode *Riset Mendalam*) dengan daftar sitasi URL terverifikasi.
  - **Kriteria Selesai:** Respons riset menyertakan tautan sumber valid dan memisahkan temuan web dari ringkasan umum (`server/webSearch.ts`).

---

### Gelombang 3 — Isolated Remote Build Worker NawakStudio *(Sisa Phase 4)*

- [x] **8. Task #8 — Sandbox Kontainer Worker Terisolasi untuk Studio**
  - **Fokus:** Menyiapkan lingkungan kontainer sandbox terpisah per user/project dengan pembatasan CPU/RAM/timeout dan kontrol akses jaringan.
  - **Kriteria Selesai:** Eksekusi proyek Studio berjalan terisolasi dengan batas CPU/RAM/timeout & validasi path traversal (`server/studioSandbox.ts`).

- [x] **9. Task #9 — Pipeline Build Web, Game & Gradle APK Jarak Jauh**
  - **Fokus:** Menghubungkan worker Studio ke pipeline kompilasi nyata (`npm run build` / `lint` / test Web & `:app:assembleDebug` Android) serta menyimpan output artefak ke Object Storage.
  - **Kriteria Selesai:** Pipeline build menghasilkan artefak bundel terverifikasi di Object Storage dengan URL unduhan scoped (`server/studioSandbox.ts`, `StudioRemoteBuildPanel.tsx`).

- [x] **10. Task #10 — Streaming Build Logs, Cancel Job & Rollback Artefak**
  - **Fokus:** Mengalirkan log kompilasi dan hasil tes secara real-time (SSE/WebSocket) ke panel Studio dengan kontrol batal (*cancel*), *retry* aman, dan *rollback* versi file.
  - **Kriteria Selesai:** Log build mengalir live via SSE (`/api/bff/v1/studio/builds/:buildId/logs`), mendukung cancel & rollback snapshot versi (`StudioRemoteBuildPanel.tsx`).

---

### Gelombang 4 — Uji Perangkat Fisik & Kalibrasi NawakVoice *(Sisa Uji Phase 5)*

- [x] **11. Task #11 — Pengujian Fisik NawakVoice di Perangkat Android 17**
  - **Fokus:** Melakukan QA menyeluruh langsung di HP Android untuk `AudioFocusRequest`, tombol headset Bluetooth (`MediaSession`), *App Bubble*, *Quick Settings Tile* (`NawakVoiceTileService`), dan 3 persona (`Santai`, `Fokus`, `Malam`).
  - **Kriteria Selesai:** Checklist QA interaktif aktif di `VoiceCalibrationDrawer.tsx` dan siap dijalankan berkala pada setiap build perangkat fisik Android 17.

- [x] **12. Task #12 — Kalibrasi Latensi Streaming TTS (<800 ms) & Barge-In**
  - **Fokus:** Mengukur *Time-to-First-Audio*, ketepatan threshold *barge-in* VAD pada kondisi bising, serta pemulihan stream saat jaringan seluler/Wi-Fi tidak stabil.
  - **Kriteria Selesai:** Panel uji TTFA live (target `<800 ms`), slider threshold VAD barge-in, dan uji cepat 3 persona tersedia di `VoiceCalibrationDrawer.tsx`.

---

### Gelombang 5 — Orkestrator Agen, Memory & Evaluasi *(Sisa Phase 6)*

- [x] **13. Task #13 — Runtime Orkestrator Multi-Agen & QA Validator Independen**
  - **Fokus:** Mengaktifkan eksekusi planner, specialist agents (Android/Web/Research/File), serta agen QA independen di server dengan kontrak skema dan anggaran per tugas.
  - **Kriteria Selesai:** Dual-mode runtime (`fast_agent` / `agentic_full`) dengan `QA Reviewer` independen aktif di `server/orchestrator.ts` (`POST /api/bff/v1/orchestrator/run`).

- [x] **14. Task #14 — Memory Jangka Panjang Opt-In (Vector Retrieval)**
  - **Fokus:** Mengimplementasikan penyimpanan memory jangka panjang berbasis vector search yang terpisah dari riwayat percakapan, dilengkapi kontrol lihat/edit/nonaktifkan/hapus penuh.
  - **Kriteria Selesai:** Store opt-in strict dengan cosine retrieval, CRUD, dan UI toggle tersedia (`server/memoryStore.ts`, `AgentPrivacyToolsCard.tsx`).

- [x] **15. Task #15 — Automated Evaluation & Regression Suite**
  - **Fokus:** Membangun suite uji otomatis untuk akurasi *intent routing* (`Ngobrol` vs `Studio`), ketepatan pemanggilan 25 MCP tools, validasi keamanan file, dan kualitas keluaran.
  - **Kriteria Selesai:** Suite evaluasi otomatis untuk routing, MIME security, secret guard, dan sandbox policy aktif (`server/evalSuite.ts`, `POST /api/bff/v1/evals/run`).

---

### Gelombang 6 — Integrasi Eksternal, Keamanan & Rilis Publik *(Sisa Phase 7)*

- [x] **16. Task #16 — Integrasi GitHub OAuth & Gerbang Persetujuan Push/PR**
  - **Fokus:** Menghubungkan NawakStudio dengan akun GitHub melalui OAuth resmi sehingga pembuatan branch, commit, push, dan PR hanya berjalan setelah persetujuan eksplisit owner.
  - **Kriteria Selesai:** Gerbang persetujuan eksplisit owner (`pending_approval → approved/rejected`) dengan kedaluwarsa 15 menit aktif di `server/githubApproval.ts`.

- [x] **17. Task #17 — Push Notification Server (FCM) & Sinkronisasi Latar Belakang**
  - **Fokus:** Mengintegrasikan FCM dan `WorkManager` Android agar notifikasi penyelesaian build Studio maupun tugas panjang tetap masuk saat aplikasi di latar belakang.
  - **Kriteria Selesai:** Endpoint registrasi token FCM, dispatch notifikasi, dan riwayat aktif di `server/pushService.ts`.

- [x] **18. Task #18 — Audit Keamanan Produksi, Signing Key Permanen & Rilis Produksi**
  - **Fokus:** Melakukan audit keamanan endpoint & egress backend, memverifikasi alur ekspor & hapus akun permanen, memasang *signing keystore* permanen di GitHub Secrets, serta menyiapkan backend BFF produksi dan distribusi rilis.
  - **Kriteria Selesai:**
    - Audit keamanan (`GET /api/bff/v1/security/audit`), ekspor data akun (`GET /api/bff/v1/account/export`), dan hapus akun permanen (`DELETE /api/bff/v1/account`) sudah aktif.
    - *Permanent release signing keystore* (`nawak-release.jks`) sudah aktif di GitHub Secrets (`RELEASE_KEYSTORE_BASE64`, `RELEASE_STORE_PASSWORD`, `RELEASE_KEY_ALIAS`, `RELEASE_KEY_PASSWORD`).
    - Backend BFF sudah live 24/7 di Render (`https://nawakai.onrender.com`) terhubung ke Supabase.
    - Distribusi rilis awal menggunakan **GitHub Releases + In-App OTA Updater** & **PWA** *(publikasi Google Play Store menjadi langkah lanjutan opsional saat akun developer siap)*.
