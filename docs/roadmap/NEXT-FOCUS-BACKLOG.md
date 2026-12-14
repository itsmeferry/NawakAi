# Next Focus Backlog — Item yang Belum Dikerjakan

Dokumen ini memisahkan seluruh pekerjaan yang **belum dikerjakan** (terutama infrastruktur backend produksi, *remote build worker*, serta verifikasi perangkat fisik dan rilis publik) setelah seluruh **Phase 0 – Phase 7** cakupan aplikasi Android/Web Hybrid & CI/CD diselesaikan pada **`v0.10.13-beta` (Build `30`)**.

---

## 1. Backend Produksi & Autentikasi *(Lanjutan Phase 2)*
- [ ] **Sistem Akun & Autentikasi Multi-Perangkat:** Login aman, sesi token berjangka pendek, dan sinkronisasi profil lintas perangkat.
- [ ] **Database & Object Storage Terpusat:** Penyimpanan server-side terpisah untuk percakapan, lampiran file, project Studio, dan artefak build.
- [ ] **Job Queue & Quota Control:** Antrean eksekusi tugas latar belakang persisten, rate limiting, logging/tracing, serta kontrol biaya API model.

## 2. Kemampuan Produksi NawakNgobrol *(Lanjutan Phase 3)*
- [ ] **Generator Dokumen & Gambar Server-Side:** Ekspor file biner nyata (PDF/DOCX/Spreadsheet) serta generasi/editing gambar melalui pipeline model terkonfigurasi.
- [ ] **Web Search & Sitasi Live:** Integrasi pencarian web real-time dengan verifikasi sumber/sitasi langsung pada respons Ngobrol.

## 3. Isolated Remote Build Worker NawakStudio *(Lanjutan Phase 4)*
- [ ] **Sandbox Worker Terisolasi:** Lingkungan kontainer terpisah di server untuk menjalankan build Android (Gradle), Web/PWA, game, serta unit/integration test.
- [ ] **Streaming Build Logs, Cancel & Rollback:** Pengiriman log build real-time ke klien Android/Web, pembatalan job aktif, penyimpanan artefak APK/Web tervalidasi, dan mekanisme rollback.

## 4. Uji Perangkat Fisik & Kalibrasi Runtime NawakVoice *(Lanjutan QA Phase 5)*
- [ ] **Pengujian Fisik Android 17:** Verifikasi nyata di perangkat Android untuk *AudioFocusRequest*, tombol headset Bluetooth (`MediaSession`), *App Bubble*, Quick Settings Tile (`NawakVoiceTileService`), serta perpindahan persona **Santai / Fokus / Malam**.
- [ ] **Optimasi Latensi & Jaringan Nyata:** Pengukuran *Time-to-First-Audio* (<800 ms) dan keandalan *barge-in* di berbagai kondisi jaringan seluler/Wi-Fi.

## 5. Orkestrator Agen, Memory & Evaluasi *(Lanjutan Phase 6)*
- [ ] **Runtime Multi-Agen Persisten:** Eksekusi planner, specialist agents, dan QA validator independen di backend dengan batas izin dan anggaran per run.
- [ ] **Memory Jangka Panjang Opt-In (Vector Retrieval):** Penyimpanan memori pengguna yang terpisah dari riwayat chat dengan kontrol lihat/edit/nonaktifkan/hapus penuh.
- [ ] **Automated Evaluation Suite:** Uji regresi kualitas routing, akurasi tool/MCP, dan keamanan artefak.

## 6. Integrasi Eksternal, Keamanan & Rilis Publik *(Lanjutan Phase 7)*
- [ ] **GitHub OAuth & Alur PR/Push Terkontrol:** Koneksi akun GitHub resmi dengan gerbang persetujuan eksplisit owner sebelum commit/push/deploy.
- [ ] **Push Notification Server (FCM) & Sync Latar Belakang:** Notifikasi status tugas jarak jauh yang aman.
- [ ] **Rilis Publik & Security Audit:** Penyimpanan *signing key* produksi permanen (Play Store), audit keamanan endpoint & egress backend, serta uji retensi/penghapusan akun penuh.
