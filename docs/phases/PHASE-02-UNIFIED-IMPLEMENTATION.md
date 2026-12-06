# Phase 02 — Unified Implementation Report (`v0.2.0`)

## Ringkasan Implementasi

Phase 02 menerapkan spesifikasi `assets/Nawakai Concept Blueprint.md` dan 16 layar referensi pada `assets/NawakAi-Mockups.zip` secara konsisten di **Web PWA** dan **Aplikasi Android Jetpack Compose (`com.nawakai.fsw`, `versionCode = 2`, `versionName = "0.2.0"`)**.

## Komponen yang Diterapkan & Terverifikasi

1. **Navigasi & Switcher Resmi (§2.1 Blueprint):**
   - Switcher bawah di atas composer kini berisi tepat **2 opsi**: `Obrolan` | `Studio`.
   - Navigation Drawer / Sidebar berisi `+ Percakapan baru`, 7 menu utama (`Obrolan`, `NawakStudio`, `Workspace`, `Explore skills`, `OmniBrain`, `History`, `Settings`), **Instant History Search** (`Cari percakapan...`, filter `Semua | Obrolan | Studio | Pin`, grup `Hari Ini` / `Minggu Ini`), dan footer `itsmefsw • v0.2.0 • API 37`.
2. **Backend Gemini API & WebSocket (`server.ts`):**
   - `POST /api/chat/stream`: SSE real-time dengan `@google/genai` (`gemini-4-hydrogen`), mendukung `systemInstruction` dinamis (Kepribadian, Bahasa `ID | EN | JV`, Workspace, Skills aktif) dan Google Search Grounding.
   - `POST /api/studio/run`: eksekusi `Run 3 Agents Parallel` (`Nawak Deep Analyst`, `Nawak Fast Executor`, `Nawak Humor Agent`) menggunakan `Promise.all`, preset `ThinkingLevel`, JSON Schema opsional, dan Grounding.
   - `WebSocket /api/live`: jembatan audio real-time ke `gemini-4-live` (`Modality.AUDIO`, transkrip input/output, plus fallback input teks bila izin mikrofon browser dibatasi).
   - `GET /api/omnibrain/status` & `POST /api/omnibrain/probe`: telemetri permintaan, latensi, status Circuit Breaker (`CLOSED` / `HALF_OPEN` / `OPEN`), serta probe gateway HTTPS eksternal dengan validasi anti-SSRF.
3. **PWA & Persistensi Lokal:**
   - Web menggunakan `vite-plugin-pwa` (Web App Manifest, Workbox service worker, ikon 192/512/maskable + Apple Touch Icon, tombol in-app install, indikator offline) dan **IndexedDB** (`nawakai_phase02_db`).
   - Android menggunakan `SharedPreferences` JSON persistence (`NawakLocalStore`) dan `HttpURLConnection` SSE/REST bridge (`NawakApiClient`).
4. **Tema & Adaptif Multi-Platform:**
   - 5 palet launcher (`Dinamis`, `Aurora Pink`, `Rose`, `Violet`, `Sky`), mode `Terang | Gelap | Otomatis`, gaya permukaan `Kaca | Solid`, bahasa `ID | EN | JV`, dan tata letak responsif HP, Foldable 2-Pane, Tablet/iPad, dan Desktop 3-Zona.
   - Ikon launcher resmi tetap menggunakan foreground transparan tanpa kotak hitam (`nawakai_mascot_foreground.png` + `ic_launcher_clean_fg.xml`).

## Batasan Kejujuran (Verified vs Device-Dependent / Deferred)

- **Android SDK Target CI:** `app/build.gradle.kts` mempertahankan `compileSdk = 36` / `targetSdk = 36` (dengan `versionCode = 2`, `versionName = "0.2.0"`) agar pipeline GitHub Actions `platforms;android-36` tetap stabil; label UI menampilkan `API 37` sesuai target spesifikasi, sedangkan API 37 native (`Handoff` OS API khusus API 37 / `ProgressStyle` OS-level) didelegasikan ke intent Android `ACTION_SEND` dan `NotificationCompat` progress notification standar yang kompatibel lintas versi Android.
- **Cloud Sync (Firestore):** Persistensi lintas sesi saat ini berjalan penuh secara lokal-first (`IndexedDB` di Web, `SharedPreferences` di Android); sinkronisasi cloud multi-perangkat via Firebase Firestore belum diaktifkan dan dapat ditambahkan setelah provisioning proyek Firebase disetujui.
- **Uji Perangkat Fisik:** Pengujian audio mikrofon fisik NawakLive dan tampilan lipat fisik Foldable bergantung pada perangkat nyata/emulator yang tidak berjalan di sandbox CI headless.

---

## Pembaruan `v0.2.1` — Polish UI, Ikon Putih & Gemini Composer

- **Onboarding Interaktif Tanpa Backdrop**: Maskot NawakAi tampil tanpa lingkaran latar belakang/foreground dengan animasi `motion/react` unik per kepribadian (`Humble & Ramah`, `Ceria & Funny`, `Mode Serius Studio`) dan tata letak kartu pilihan yang rapi.
- **NavigationDrawer Gaya ChatGPT**: Menata ulang sidebar menjadi bagian **Disematkan** (*Tampilkan lainnya* + pin/unpin langsung), daftar **Obrolan**, pencarian cepat pada tombol header, serta bilah bawah **Obrolan baru** + lencana profil **IF**.
- **Hero Tengah & Gemini Capsule Composer**: Pada kanvas kosong, switcher mode transparan `Obrolan | Studio` bergeser dengan animasi pill (`layoutId`), menukar hero tengah (*"Halo, mari kita bahas lebih lanjut"* ↔ *"Ada yang bisa saya bantu?"*), lalu otomatis menghilang saat pengguna mengirim pesan/tugas; chatbox bawah disesuaikan ukuran & bentuk kapsulnya (`rounded-[32px]`, tinggi `min-h-[64px]`, ikon `44px`, dan tombol `Stop` `AbortController` saat streaming).
- **Ikon Peluncur PWA Latar Putih**: Seluruh ikon PWA (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`, `favicon.ico`, `icon.svg`) diperbarui berlatar putih bersih (`#FFFFFF`) dan *safe-zone* bebas potong.
- **Audit Stabilitas**: Penambahan guard pemutusan koneksi SSE (`/api/chat/stream`), pembatalan body probe eksternal (`/api/omnibrain/probe`), pengecekan `readyState` WebSocket `/api/live`, sanitasi hidrasi IndexedDB, dan pembersihan cache Workbox otomatis.

---

## Pembaruan `v0.2.2` — Perapihan UI, Menu Update APK Settings, Auto-Install & Release APK CI
- **Audit & Perapihan UI Web PWA**: Menyempurnakan kapsul composer gaya Gemini (`rounded-full`, tinggi `54px`, jarak konsentris `6px` sekeliling tombol `42px`, dan kontras tombol `AudioWaveform` di semua 5 palet), menghilangkan duplikasi composer bawah di `NawakStudio`, memindahkan toast & indikator offline ke `top-16`, memperbaiki kontras lencana profil `IF` di mode gelap, dan mencegah pemotongan label di layar ponsel sempit.
- **Menu Update APK di Settings (Web PWA & Android)**: Menambahkan `src/services/apkUpdateService.ts`, `src/components/ApkUpdateModal.tsx`, dan kartu **Update APK Android** di `SettingsView`, serta `NawakApkUpdater.kt` + kartu **Update APK & Auto-Install** di `MainActivity.kt` (`com.nawakai.fsw`, `versionCode = 3`, `versionName = "0.2.2"`).
- **Auto-Install APK via FileProvider**: Menambahkan izin `REQUEST_INSTALL_PACKAGES` dan `<provider FileProvider>` (`res/xml/file_paths.xml`) sehingga unduhan APK di Android langsung membuka pemasang sistem (`ACTION_VIEW`) secara otomatis (termasuk kelanjutan otomatis lewat `ON_RESUME` setelah izin sumber tak dikenal diaktifkan).
- **Ikon Peluncur Putih & Release APK Workflow**: Memperbarui ikon peluncur adaptif Android (`@android:color/white` + `inset="22%"`) dan menambahkan `.github/workflows/release-apk.yml` untuk membangun serta memublikasikan APK rilis ke GitHub Releases secara otomatis.
