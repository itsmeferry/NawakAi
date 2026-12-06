# Changelog

Seluruh perubahan penting pada proyek **NawakAi** dicatat dalam berkas ini.
Format mengacu pada [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan menggunakan [Semantic Versioning](https://semver.org/).

---

## [0.2.1] - 2026-12-06

### Changed
- **Onboarding Interaktif Tanpa Latar Maskot**:
  - Menghapus lingkaran latar belakang/foreground di belakang maskot NawakAi agar ikon mengambang bersih.
  - Merapikan 3 pilihan karakter awal (`Humble & Ramah`, `Ceria & Funny`, `Mode Serius Studio`) menjadi kartu seragam yang rapi dan sejajar.
  - Menambahkan animasi gerak (`motion/react`) yang berbeda dan ekspresif untuk setiap karakter yang dipilih (menghormati preferensi `prefers-reduced-motion`).
- **Sidebar Navigasi Gaya ChatGPT (`NavigationDrawer`)**:
  - Menata ulang daftar percakapan menjadi bagian **Disematkan** (maksimal 4 item awal dengan tombol **Tampilkan lainnya** serta aksi semat/lepas langsung) dan bagian **Obrolan** di bawahnya.
  - Memindahkan pencarian riwayat instan ke tombol kaca pembesar di header dan menyematkan bilah bawah khusus dengan tombol pill **Obrolan baru**, pengalih tema, serta lencana profil **IF**.
- **Composer Gaya Gemini & Switcher Mode Auto-Hide**:
  - Mengubah switcher `Obrolan | Studio` menjadi ukuran lebih ringkas dan transparan dengan animasi pill geser (*sliding `layoutId`*) yang menukar hero tengah (**"Halo, mari kita bahas lebih lanjut"** ↔ **"Ada yang bisa saya bantu?"**) beserta chip cepat `JSON Schema` & `Google Search` saat memilih `Studio`, lalu otomatis menghilang begitu pengguna mengirim pesan atau masuk ke obrolan/studio aktif.
  - Menyesuaikan ukuran dan bentuk kapsul chatbox bawah (`rounded-[32px]`, tinggi lega `min-h-[64px]`, ikon `44px`, tipografi `15.5px–16px`, dan tombol `AudioWaveform` → `ArrowUp` → `Square` Stop dengan pembatalan stream `AbortController`) agar proporsinya identik dengan Google Gemini.
- **Ikon Peluncur PWA Latar Putih Utuh**:
  - Membangun ulang seluruh ikon PWA (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`, `favicon.ico`, dan `icon.svg`) menggunakan latar putih bersih (`#FFFFFF`) serta proporsi *safe-zone* (~58% pada *maskable*) agar maskot tampil utuh tanpa terpotong di launcher Android/One UI.

### Fixed
- Menambahkan deteksi pemutusan koneksi klien (`req.on('close')`) pada endpoint SSE `/api/chat/stream` agar tidak menulis ke respons yang sudah ditutup.
- Membatalkan stream body yang tidak terpakai pada `/api/omnibrain/probe` serta menambahkan pengecekan `readyState === OPEN` sebelum mengirim frame WebSocket `/api/live`.
- Memperketat sanitasi hidrasi state dari IndexedDB/`localStorage` pada `nawakStore.ts` serta membersihkan pemanggil `SpeechRecognition` & `speechSynthesis` saat overlay suara ditutup.
- Mengaktifkan `cleanupOutdatedCaches`, `clientsClaim`, dan `skipWaiting` di konfigurasi Workbox PWA agar pembaruan ikon peluncur dan aset langsung diterapkan, serta menyinkronkan `<meta name="theme-color">` secara dinamis dengan mode Terang/Gelap.
- Memperbaiki inisialisasi Vite 8 `middlewareMode` dan upgrade WebSocket `/api/live` pada `server.ts` agar koneksi `@vite/client` tidak memunculkan galat `WebSocket closed without opened`.

### Documentation
- Merombak `README.md` mengikuti tata letak modern *centered hero*, lencana *shields.io*, tabel palet, dan ringkasan endpoint API.
- Memperbarui `docs/phases/PHASE-02-UNIFIED-IMPLEMENTATION.md` dan `CHANGELOG.md` dengan catatan rilis penuh `v0.2.1`.

---

## [0.2.0] - 2026-12-06

### Added
- **Aplikasi Web PWA & Backend Full-Stack (`server.ts`)**:
  - Endpoint `POST /api/chat/stream` berbasis Server-Sent Events (SSE) menggunakan `@google/genai` (`gemini-4-hydrogen`) dengan *system instruction* dinamis (kepribadian, bahasa, proyek Workspace, dan skills aktif).
  - Endpoint `POST /api/studio/run` untuk eksekusi paralel 3 agen (**Nawak Deep Analyst**, **Nawak Fast Executor**, dan **Nawak Creative Strategist**) lengkap dengan opsi *JSON Schema* dan *Google Search Grounding*.
  - Endpoint `POST /api/live/turn` serta jembatan WebSocket `/api/live` untuk mode suara **NawakLive** (`gemini-4-live`).
  - Endpoint telemetri `GET /api/omnibrain/status`, `POST /api/omnibrain/reset-circuit`, dan `POST /api/omnibrain/probe` dengan validasi URL HTTPS publik anti-SSRF.
- **Antarmuka Unified Phase 02**:
  - Tata letak adaptif untuk Mobile (slide-out drawer), Tablet (persistent sidebar), dan Desktop (opsi panel kanan *2-Pane NawakStudio*).
  - Pencarian riwayat instan (*Instant History Search*) di drawer & halaman History dengan filter `Semua | Obrolan | Studio | Pin` serta fitur Pin dan Hapus.
  - Halaman lengkap **Workspace**, **Explore Skills**, **OmniBrain**, dan **Settings**.
  - Penyimpanan lokal-first menggunakan **IndexedDB** (`nawakai_phase02_db`) dengan fallback `localStorage`.

---

## [0.1.0] - 2026-12-05

### Added
- **Design System & Token Aurora Signature**:
  - Penetapan palet resmi berbasis ikon launcher (`#181622` Aurora Ink, `#FAF5FF` Aurora Pearl, `#F472B6` Aurora Pink, `#EC4899` Rose, `#7C3AED` Violet, `#0284C7` Sky).
  - Spesifikasi tipografi, bentuk sudut ultra-rounded (`24dp`–`28dp`), token gerak (*motion*), serta audit kontras aksesibilitas WCAG AA.
- **Fondasi UI Adaptif & Aset Maskot**:
  - Integrasi aset maskot resmi transparan dan Navigation Drawer adaptif bergaya modern.
