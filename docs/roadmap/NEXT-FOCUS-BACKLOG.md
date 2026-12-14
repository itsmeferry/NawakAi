# Next Focus Backlog — Daftar Pengerjaan Sisa (Urutan 1 per 1)

Dokumen ini mencatat seluruh **sisa pengerjaan yang belum selesai** setelah cakupan aplikasi Android/Web Hybrid, gateway AI lokal, dan CI/CD (`v0.10.13-beta` / Build `30`) rampung. Seluruh item disusun berurutan **#1 sampai #18** agar fokus pengerjaan berikutnya berjalan terstruktur satu per satu.

**Progres Saat Ini:** `0 / 18` tugas lanjutan selesai *(siap mulai dari **Task #1**)*.

---

## Ringkasan Sisa Pengerjaan per Gelombang

| Gelombang | Sisa Cakupan Phase | Rentang Task | Status |
|---|---|---|---|
| **Gelombang 1** | Backend Produksi & Autentikasi *(Sisa Phase 2)* | Task **#1 – #4** | Belum Dikerjakan |
| **Gelombang 2** | Kemampuan Produksi NawakNgobrol *(Sisa Phase 3)* | Task **#5 – #7** | Belum Dikerjakan |
| **Gelombang 3** | Isolated Remote Build Worker NawakStudio *(Sisa Phase 4)* | Task **#8 – #10** | Belum Dikerjakan |
| **Gelombang 4** | Uji Perangkat Fisik & Kalibrasi NawakVoice *(Sisa Uji Phase 5)* | Task **#11 – #12** | Belum Dikerjakan |
| **Gelombang 5** | Orkestrator Agen, Memory & Evaluasi *(Sisa Phase 6)* | Task **#13 – #15** | Belum Dikerjakan |
| **Gelombang 6** | Integrasi Eksternal, Keamanan & Rilis Publik *(Sisa Phase 7)* | Task **#16 – #18** | Belum Dikerjakan |

---

## Daftar Pengerjaan 1 per 1 (Sequential Execution Checklist)

### Gelombang 1 — Backend Produksi & Autentikasi *(Sisa Phase 2)*

- [ ] **1. Task #1 — Backend API Gateway & Database Schema Produksi**
  - **Fokus:** Membangun backend terpusat & database server-side untuk menyimpan profil, percakapan, lampiran, project Studio, dan artefak lintas perangkat.
  - **Kriteria Selesai:** Skema database tervalidasi, API CRUD percakapan & project sinkron antar-perangkat, serta zero credential di sisi klien.

- [ ] **2. Task #2 — Sistem Autentikasi Akun & Manajemen Sesi**
  - **Fokus:** Mengaktifkan login/registrasi pengguna (token berjangka pendek, refresh aman, dan isolasi mode tamu) terhubung ke menu Akun & Pengaturan.
  - **Kriteria Selesai:** Pengguna dapat masuk di Android APK maupun Web PWA dengan workspace yang tersinkronisasi aman.

- [ ] **3. Task #3 — Object Storage Lampiran & Artefak**
  - **Fokus:** Menyediakan penyimpanan berkas server-side untuk foto, kamera, PDF/DOCX, file kode, dan artefak hasil build dengan validasi MIME, batas ukuran, dan URL akses scoped.
  - **Kriteria Selesai:** Lampiran dari tombol `+` tersimpan permanen di server dan dapat dibuka kembali dari perangkat lain.

- [ ] **4. Task #4 — Job Queue Persisten, Rate Limit & Quota Control**
  - **Fokus:** Menjalankan antrean tugas server (`queued → running → validating → completed/failed/cancelled`) dengan proteksi retry idempoten, kuota pemakaian, dan log audit model.
  - **Kriteria Selesai:** Tugas panjang tetap berjalan di server meski aplikasi ditutup dan progresnya terbaca di menu **Tasks**.

---

### Gelombang 2 — Kemampuan Produksi NawakNgobrol *(Sisa Phase 3)*

- [ ] **5. Task #5 — Generator Dokumen Biner Server-Side (PDF, DOCX, Spreadsheet)**
  - **Fokus:** Menghubungkan Ngobrol ke generator dokumen nyata di server untuk menghasilkan file PDF, DOCX, dan CSV/XLSX siap unduh dan bagikan.
  - **Kriteria Selesai:** Berkas hasil ekspor valid dibuka di viewer Android/desktop dan muncul sebagai kartu artefak di chat.

- [ ] **6. Task #6 — Pipeline Generasi & Editing Gambar Terkonfigurasi**
  - **Fokus:** Mengaktifkan pembuatan dan penyuntingan gambar nyata dari mode *Buat Gambar* melalui gateway server dan menyimpannya ke Object Storage serta Library.
  - **Kriteria Selesai:** Prompt menghasilkan aset gambar asli yang dapat dipratinjau, diunduh, dan disimpan ke Library.

- [ ] **7. Task #7 — Live Web Search & Sitasi Sumber Terverifikasi**
  - **Fokus:** Mengintegrasikan pencarian web real-time (khususnya mode *Riset Mendalam*) dengan daftar sitasi URL terverifikasi.
  - **Kriteria Selesai:** Respons riset menyertakan tautan sumber valid dan memisahkan temuan web dari ringkasan umum.

---

### Gelombang 3 — Isolated Remote Build Worker NawakStudio *(Sisa Phase 4)*

- [ ] **8. Task #8 — Sandbox Kontainer Worker Terisolasi untuk Studio**
  - **Fokus:** Menyiapkan lingkungan kontainer sandbox terpisah per user/project dengan pembatasan CPU/RAM/timeout dan kontrol akses jaringan.
  - **Kriteria Selesai:** Eksekusi proyek Studio berjalan terisolasi penuh di server tanpa menyentuh perangkat pengguna maupun workspace lain.

- [ ] **9. Task #9 — Pipeline Build Web, Game & Gradle APK Jarak Jauh**
  - **Fokus:** Menghubungkan worker Studio ke pipeline kompilasi nyata (`npm run build` / `lint` / test Web & `:app:assembleDebug` Android) serta menyimpan output artefak ke Object Storage.
  - **Kriteria Selesai:** Minimal satu alur penuh di NawakStudio berhasil membuat kode, membuild artefak nyata, dan menyediakan unduhan/pratinjau hasil build.

- [ ] **10. Task #10 — Streaming Build Logs, Cancel Job & Rollback Artefak**
  - **Fokus:** Mengalirkan log kompilasi dan hasil tes secara real-time (SSE/WebSocket) ke panel Studio dengan kontrol batal (*cancel*), *retry* aman, dan *rollback* versi file.
  - **Kriteria Selesai:** Pengguna bisa memantau log build langsung, membatalkan job berjalan, dan mengembalikan snapshot proyek sebelumnya.

---

### Gelombang 4 — Uji Perangkat Fisik & Kalibrasi NawakVoice *(Sisa Uji Phase 5)*

- [ ] **11. Task #11 — Pengujian Fisik NawakVoice di Perangkat Android 17**
  - **Fokus:** Melakukan QA menyeluruh langsung di HP Android untuk `AudioFocusRequest`, tombol headset Bluetooth (`MediaSession`), *App Bubble*, *Quick Settings Tile* (`NawakVoiceTileService`), dan 3 persona (`Santai`, `Fokus`, `Malam`).
  - **Kriteria Selesai:** Seluruh kontrol hardware dan antarmuka Android 17 terverifikasi berjalan stabil dengan bukti tangkapan layar/rekaman uji.

- [ ] **12. Task #12 — Kalibrasi Latensi Streaming TTS (<800 ms) & Barge-In**
  - **Fokus:** Mengukur *Time-to-First-Audio*, ketepatan threshold *barge-in* VAD pada kondisi bising, serta pemulihan stream saat jaringan seluler/Wi-Fi tidak stabil.
  - **Kriteria Selesai:** TTFA stabil <800 ms pada jaringan standar dan interupsi suara bebas *false trigger*.

---

### Gelombang 5 — Orkestrator Agen, Memory & Evaluasi *(Sisa Phase 6)*

- [ ] **13. Task #13 — Runtime Orkestrator Multi-Agen & QA Validator Independen**
  - **Fokus:** Mengaktifkan eksekusi planner, specialist agents (Android/Web/Research/File), serta agen QA independen di server dengan kontrak skema dan anggaran per tugas.
  - **Kriteria Selesai:** Setiap output tugas kompleks melewati validasi agen QA sebelum berstatus `completed`.

- [ ] **14. Task #14 — Memory Jangka Panjang Opt-In (Vector Retrieval)**
  - **Fokus:** Mengimplementasikan penyimpanan memory jangka panjang berbasis vector search yang terpisah dari riwayat percakapan, dilengkapi kontrol lihat/edit/nonaktifkan/hapus penuh.
  - **Kriteria Selesai:** Memory hanya aktif atas persetujuan eksplisit pengguna dan langsung berhenti digunakan saat dihapus.

- [ ] **15. Task #15 — Automated Evaluation & Regression Suite**
  - **Fokus:** Membangun suite uji otomatis untuk akurasi *intent routing* (`Ngobrol` vs `Studio`), ketepatan pemanggilan 25 MCP tools, validasi keamanan file, dan kualitas keluaran.
  - **Kriteria Selesai:** Evaluasi otomatis berjalan di CI dan menjadi gerbang wajib sebelum rilis *Release Candidate*.

---

### Gelombang 6 — Integrasi Eksternal, Keamanan & Rilis Publik *(Sisa Phase 7)*

- [ ] **16. Task #16 — Integrasi GitHub OAuth & Gerbang Persetujuan Push/PR**
  - **Fokus:** Menghubungkan NawakStudio dengan akun GitHub melalui OAuth resmi sehingga pembuatan branch, commit, push, dan PR hanya berjalan setelah persetujuan eksplisit owner.
  - **Kriteria Selesai:** Seluruh operasi tulis ke repositori melewati dialog konfirmasi persetujuan pengguna.

- [ ] **17. Task #17 — Push Notification Server (FCM) & Sinkronisasi Latar Belakang**
  - **Fokus:** Mengintegrasikan FCM dan `WorkManager` Android agar notifikasi penyelesaian build Studio maupun tugas panjang tetap masuk saat aplikasi di latar belakang.
  - **Kriteria Selesai:** Notifikasi terkirim tepat waktu dan mengetuk notifikasi langsung mengarahkan ke tugas atau artefak terkait.

- [ ] **18. Task #18 — Audit Keamanan Produksi, Signing Key Permanen & Rilis `1.0.1-rc` → `1.1.0`**
  - **Fokus:** Melakukan audit keamanan endpoint & egress backend, memverifikasi alur ekspor & hapus akun permanen, memasang *signing keystore* Play Store di GitHub Secrets, serta menuntaskan rilis `1.0.1-rc` hingga `1.1.0` stabil.
  - **Kriteria Selesai:** Tidak ada temuan keamanan kritis, APK/AAB bertanda tangan produksi siap distribusi, dan rilis publik `1.1.0` tervalidasi.
