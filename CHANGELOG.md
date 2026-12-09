# Changelog

Seluruh perubahan penting pada proyek **NawakAi** dicatat dalam berkas ini.
Format mengacu pada [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan menggunakan [Semantic Versioning](https://semver.org/).

---

## [0.4.0] - 2026-12-08

### Added & Updated
- **Penyatuan UX 3-Mode & NawakNgobrol + Google Flow**:
  - Menjadikan **Obrolan** (`NawakNgobrol`) sebagai beranda default dengan switcher 3 mode utama (**Obrolan**, **NawakStudio**, dan **NawakLive**) serta dukungan **Google Flow** terintegrasi (`/api/flow/generate`: pembuatan gambar, video, dan ekspor dokumen PDF asli via `server/pdfBuilder.ts`).
  - Menyempurnakan tampilan Drawer bergaya ChatGPT (**Disematkan**, **Obrolan**, **Cari**, dan **Percakapan baru**) serta komposer gaya Gemini secara 1:1 di Web PWA dan Android Jetpack Compose (`DrawerSheet.kt`, `ChatScreen.kt`).
- **Invisible OmniBrain Orchestrator (`server/omnibrain.ts` & Android `OmniBrainCore.kt`)**:
  - Mengelola rotasi API key, circuit breaker, concurrency semaphore, dan fallback otomatis ke `gemini-2.5-flash` (serta cadangan `gemini-3.5-flash-lite` / `gemini-3.1-flash-lite`) tanpa memaparkan panel telemetri teknis di UI utama.
  - Menambahkan `OmniBrainCore.kt` pada aplikasi Android sebagai orchestrator mandiri (`streamChat`, `buildStudioProject`, `sendLiveTurn`, `generateFlowMedia`) dengan jalur relay OpenAI-compatible (`/v1/chat/completions` & `/v1/images/generations`), timeout koneksi/baca `45s` untuk cold-start server, auto-failover model, serta fallback otomatis ke engine lokal (`BuildConfig.GEMINI_KEYS` / `SharedPreferences`) dan dukungan preview/unduh media base64 `data:` URI via `FileProvider` & `MediaStore`.
  - Memperbaiki generasi media (`generateFlowMedia`) pada Web & Android: menghapus model usang (`gemini-omni-1.2-flash` dan `gemini-nano-banana-3`), menambahkan fallback otomatis URL gambar gratis **Pollinations** saat kuota/API gambar tidak tersedia, serta menggunakan model resmi `veo-2.0-generate-001` dengan pesan ramah + tombol tautan langsung ke `https://flow.google.com` saat billing Google belum aktif.
- **Target Android 17 (API 37) & Pembaruan Paket**:
  - Memperbarui `app/build.gradle.kts` ke `compileSdk = 37`, `targetSdk = 37`, `versionCode = 8`, `versionName = "0.4.0"`, serta menyelaraskan workflow CI `.github/workflows/release-apk.yml` & `android-preview-build.yml`.

---

## [0.3.2] - 2026-12-08

### Added & Updated
- **Implementasi Penuh 9 Layar Mockup Resmi (`01`–`09`) Web PWA & Android Jetpack Compose**:
  - `01 Onboarding (1.1–1.4)`: alur sambutan ekspresif dengan maskot NawakAi, pengenalan kapabilitas, pemilihan awal bahasa/tema/palet & agent persona.
  - `02 Home Hub Dinamis`: bento grid asimetris 1+2 dengan stagger animation, pemilih Agent/Persona dengan avatar ekspresi, serta Bottom Navigation Dock yang dapat dikustomisasi (2–5 item, gaya Glass Blur/Solid M3, Icon+Label/Icon Ringkas).
  - `03 Obrolan Utama`: antarmuka chat ala Gemini dengan streaming teks real-time, kartu rencana & blok kode, switcher `Obrolan | Studio`, serta Scoped Document Picker.
  - `04 Navigation Drawer`: drawer bersih dengan pencarian riwayat, pin sematan, akses proyek Workspace & Profil.
  - `05 NawakStudio (4-State)`: transisi mulus State Idle, Build Active (`← | Chat | Preview | Files | ⋯`), popover lampiran `(+)`, dan slider mode `DEFAULT | PLAN | MAX` 3x Multi-Agent.
  - `06 NawakLive`: integrasi `VoiceOrb` 3D audio-reactive (State Idle & Listening/Speaking, transkrip, equalizer reaktif mikrofon, TTS output, dan 5 preset orb).
  - `07 Workspace & Skills` (`Skills / Workspace / Memori`), `08 Pengaturan` (Umum + 13 palet + 12 ekspresi + Dock customizer + APK Self-Updater), dan `09 Profil & Akun` (edit profil, Google Workspace, Handoff, ekspor backup JSON).
- **Theme Engine & Kontras WCAG AA (>= 4.5:1)**:
  - Menyelaraskan seluruh 13 palet resmi launcher + Material You Dinamis pada mode Light, Dark, dan System dengan token corner radius `24dp–28dp` / `full-pill`, Material 3 Expressive spring physics (`NawakMotionScheme`), dan unit test otomatis untuk verifikasi kontras WCAG AA di setiap palet.
- **Modularisasi Arsitektur Android (`com.nawakai.fsw`)**:
  - Memecah monolit `MainActivity.kt` ke subpaket modular `theme/`, `state/`, `components/`, dan `screens/`, dilengkapi `BackHandler` prediktif, `TextToSpeech` berbahasa ID/EN/JV, dan `OpenMultipleDocuments` Scoped Picker.

---

## [0.3.1] - 2026-12-07

### Added & Updated
- **Launcher Icon Pack v3 (`NawakAi-Launcher-W-v3`)**:
  - Memperbarui ikon peluncur adaptif 600 DPI untuk **13 palet resmi** (`Signature White` default, `Aurora Pearl`, `Cobalt Blue`, `Electric Violet`, `Emerald Mint`, `Ocean Teal`, `Sunset Amber`, `Crimson Coral`, `Monochrome Snow`, `Monochrome Obsidian`, `Hyper Lavender`, `Cetacean Indigo`, `Goldenrod Bronze`) plus **Material You Wallpaper Dynamic** (`values-v31/nawakai_launcher_colors.xml`).
  - Menambahkan `<activity-alias>` dan `NawakAiIconSwitcher.kt` agar pergantian tema di **Settings** Android langsung mengubah ikon peluncur aktif di home screen tanpa menutup aplikasi (`DONT_KILL_APP`).
  - Menambahkan 13 maskot PNG borderless (`512px`) pada `public/assets/mascots/` & `res/drawable-nodpi/nawakai_mascot_*.png` serta menyelaraskan ikon PWA & favicon v3.
- **12 Ekspresi NawakAi (`NawakAi-Expressions-13Palettes-HD-v3`)**:
  - Mengintegrasikan **156 aset ekspresi** (`hopeful`, `joyful`, `proud`, `curious`, `nostalgic`, `tired`, `restless`, `overwhelmed`, `lonely`, `frustrated`, `unsettled`, `bitter` × 13 palet) sebagai Animated WebP HD di Web dan aset ringkas 256px WebP (`674 KB`) di APK Android.
  - Menghadirkan pemilih **Ekspresi NawakAi (12 Ekspresi)** di Settings, ekspresi otomatis di Onboarding karakter, Hero, dan status gelembung chat (`curious` saat mengetik, `proud` saat membantu, `frustrated` saat kendala).
- **Voice Orb 3D Dotted-Mesh (`voice-orb-kit`)**:
  - Mengupgrade `NawakVoiceOrb` pada Web & Android menjadi **3D Fibonacci Sphere Dotted-Mesh** dengan proyeksi rotasi `rotY/rotX`, kedalaman/rim shading, shell gelombang harmonik berlapis, 4 mode (`idle`, `listening`, `thinking`, `speaking`), 5 tema orb (`auto`, `lavenderIndigo`, `deepVioletBlue`, `goldenrodAmber`, `neonNebula`), serta pemisahan frekuensi real-time `bass / mid / treble / volume`.
- **Reliability & Backend Parity**:
  - Memperbaiki deteksi abort SSE (`/api/chat/stream` `res.on('close')`), menambahkan fallback otomatis OmniBrain ke `gemini-3.1-flash-lite` saat terjadi lonjakan `503`/`429`, dan memulihkan rute `/api/github/*`.

## [0.3.0] - 2026-12-06

### Changed & Added
- **Konsep Penuh Android 17 Expressive Rounded Redesign (`1:1 Web & APK`)**:
  - **Palet Warna Resmi Baru** (dari referensi gambar 1, 2, 3 + Dinamis): **Nebula Lavender** (`#B78DF2`, `#231540`, `#311F73`, `#644BBF`, `#0D0D0D`, menjadi bawaan gelap), **Golden Amber** (`#D9A407`, `#BF800A`, `#D9BD8B`, `#8C4E03`, `#A69C94`), **Deep Indigo** (`#150259`, `#0A0140`, `#4630D9`, `#020126`, `#6863F2`), dan **Dinamis** (Material You Android S+).
  - **Ikon Launcher & Maskot Adaptif**: Memperbarui ikon peluncur Android (`ic_launcher_v17_bg/fg` & mipmap) serta ikon PWA/SVG dan avatar maskot dalam aplikasi agar selaras dengan palet warna aktif dan gaya cincin orbital Android 17.
  - **Home Chat Bento Dashboard (Gambar 4)**: Mengubah beranda awal Obrolan menjadi kanvas gelap dengan kurva kontur atas, sapaan `Hai, Nawak 👋`, headline utama, **Bento Grid Asimetris 1+2** (`Bicara dengan Nawak`, `Obrolan Pintar`, `NawakStudio 3-Agen`) bersudut `24dp–28dp`, chip prompt cepat `01`, dan daftar **History · Lihat semua** (3 obrolan terbaru).
  - **Voice Launcher Reaktif Suara (Gambar 5)**: Membuat komponen `NawakVoiceOrb` berbasis Canvas (lapisan gelombang harmonik + partikel mesh bercahaya) pada Web (`AudioContext` + `AnalyserNode`) dan Android (`AudioRecord` + izin `RECORD_AUDIO`) yang beranimasi langsung mengikuti amplitudo suara pengguna dan respons asisten.

---

## [0.2.3] - 2026-12-06

### Fixed & Changed
- **Penyelarasan Penuh Preview Web & Aplikasi Android APK (`1:1 Parity`)**:
  - Menghapus alpha transparansi pada token warna permukaan Compose (`NawakTheme.kt`), menghilangkan *tonal elevation tint* dan *double windowInsets* pada `ModalDrawerSheet` agar warna latar gelap (`#13111C`), drawer (`#1D1A29`), kartu (`#181622`), dan kapsul chat (`#242032`) identik dengan tampilan Preview.
  - Mengganti `TextField` default Material 3 pada kapsul composer Android dengan `BasicTextField` kompak (`minHeight = 42dp`, kapsul `54dp`, serta tombol kirim keyboard `ImeAction.Send`) agar proporsinya sama persis dengan kapsul Gemini di Web.
  - Menyelaraskan empty hero **Obrolan** (menambahkan badge nomor `01` pada chip saran awal) dan empty hero **Studio** (menggunakan `NawakMascotAvatar` resmi + subjudul lokal `NawakStudio · 3 Agen Paralel Siap Eksekusi`), serta mengganti ikon tombol *Obrolan baru* dan pin sematan di drawer agar selaras dengan Web.
  - Menambahkan fitur penuh pada Android agar setara dengan Web: pembuat proyek `+ Proyek Baru` & persistensi Workspace, pembuat `+ Skill Baru` & persistensi Skills, telemetri live `/api/omnibrain/status` + tombol **Segarkan** & **Putar Rute**, tombol **Salin** & **Kirim ke Obrolan** + tautan *grounding sources* di NawakStudio & Obrolan, kartu deskripsi kepribadian di Settings, serta pemanggilan nyata `POST /api/live/turn` pada **NawakLive**.
  - Memperbaiki `.github/workflows/release-apk.yml` agar tag `v*` dan pembacaan versi `app/build.gradle.kts` selalu akurat untuk setiap rilis APK.

---

## [0.2.2] - 2026-12-06

### Added
- **Menu Update APK di Settings (Web PWA & Android)**:
  - Menambahkan `src/services/apkUpdateService.ts` dan `src/components/ApkUpdateModal.tsx` serta kartu **Update APK Android** di halaman **Settings** untuk memeriksa rilis terbaru dari `itsmeferry/NawakAi` GitHub Releases, menampilkan catatan rilis dan ukuran APK, serta memantau progres unduhan (`%`, `MB`, kecepatan transfer) secara real-time.
- **Auto-Install APK di Aplikasi Android (`com.nawakai.fsw`)**:
  - Menambahkan `NawakApkUpdater.kt`, izin `REQUEST_INSTALL_PACKAGES`, dan konfigurasi `FileProvider` (`res/xml/file_paths.xml` + `AndroidManifest.xml`) agar unduhan APK di aplikasi Android otomatis memicu pemasang sistem (`application/vnd.android.package-archive`) dan langsung melanjutkan pemasangan begitu izin sumber tak dikenal diaktifkan (`ON_RESUME`).
  - Menambahkan kontrol **Update APK & Auto-Install** (termasuk sakelar *Auto-Install setelah unduh* dan progres `LinearProgressIndicator`) di halaman Settings Jetpack Compose.
- **Workflow GitHub Release APK Otomatis**:
  - Menambahkan `.github/workflows/release-apk.yml` untuk menjalankan `:app:testDebugUnitTest`, `:app:assembleDebug`, menghasilkan `nawakai-v*.apk` + `SHA256SUMS.txt`, dan menerbitkan **GitHub Release** secara otomatis pada tag `v*` maupun *manual dispatch*.

### Fixed & Changed
- **Perapihan Menyeluruh UI & Audit Bug**:
  - Menyempurnakan kapsul composer gaya Gemini di Web (`rounded-full`, tinggi `54px`, jarak konsentris presisi `6px` di sekeliling tombol `42px`, dan kontras tombol `AudioWaveform` yang jelas di mode gelap maupun terang pada seluruh 5 palet).
  - Menghapus duplikasi bilah composer bawah saat berada di halaman penuh `NawakStudio`, mencegah tumpang-tindih antara indikator *offline* / *toast* dan dock bawah (dipindah ke `top-16`), serta menghilangkan pemotongan teks (`...`) pada kartu onboarding, chip saran awal, dan label palet tema di layar ponsel sempit.
  - Membedakan token warna palet `Dinamis`, `Aurora Pink`, `Rose`, `Violet`, dan `Sky` secara penuh di CSS, serta memperbaiki kontras lencana profil **IF** pada sidebar mode gelap dan visibilitas tombol *Pin* di perangkat sentuh.
  - Memperbarui ikon peluncur adaptif Android (`mipmap-anydpi-v26/ic_launcher*.xml` dengan latar putih `#FFFFFF` dan `inset="22%"`, serta aset PNG `mipmap-*`) dan menghapus lingkaran latar belakang di onboarding Android agar selaras dengan Web.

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
