# NAWAKAI — Personal AI Companion

<p align="center">
  <img src="public/nawakai-mascot.png" alt="Maskot Resmi NawakAi" width="112" />
</p>

<p align="center">
  <strong>Satu Nawak, Sejuta Akal · Ngobrol Santai, Eksekusi Cepat!</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-0.2.2-9333EA?style=for-the-badge" alt="Version 0.2.2" />
  <img src="https://img.shields.io/badge/App%20ID-com.nawakai.fsw-7541A8?style=for-the-badge" alt="App ID" />
  <img src="https://img.shields.io/badge/Design-Aurora%20Signature-C0267D?style=for-the-badge" alt="Design" />
  <img src="https://img.shields.io/badge/PWA-Offline%20First-0369A1?style=for-the-badge" alt="PWA" />
  <img src="https://img.shields.io/badge/Android-Auto%20Update%20APK-16A34A?style=for-the-badge" alt="Android Auto Update APK" />
</p>

> **Personal AI Companion**
>
> *Asisten AI personal multi-platform yang memadukan obrolan streaming real-time, eksekusi 3 agen paralel (**NawakStudio**), mode suara langsung (**NawakLive**), manajemen konteks proyek (**Workspace & Skills**), serta gateway telemetri (**OmniBrain**) dalam antarmuka **Aurora Signature** yang adaptif.*
>
> *(Satu Nawak, Sejuta Akal. Ringkas di genggaman, bertenaga di balik layar.)*

---

## Ringkasan Fitur Lengkap

- **Onboarding Ekspresif & Kepribadian Dinamis**:
  - Maskot NawakAi tampil bersih tanpa latar atau bingkai belakang, dilengkapi animasi interaktif unik untuk tiap karakter awal (**Humble & Ramah**, **Ceria & Funny**, dan **Mode Serius Studio**).
- **Obrolan Cerdas (SSE Streaming) & Composer Gaya Gemini**:
  - Respons mengalir real-time dari server via `POST /api/chat/stream` (`gemini-4-hydrogen`), menyuntikkan konteks proyek **Workspace**, **Skills** aktif, kepribadian, serta pilihan bahasa secara otomatis.
  - Pada layar awal (*empty canvas*), switcher mode transparan `Obrolan | Studio` bergeser mulus (*sliding pill*) disertai crossfade judul tengah (**"Halo, mari kita bahas lebih lanjut"** ↔ **"Ada yang bisa saya bantu?"**), lalu otomatis menghilang begitu pesan/tugas dikirim.
  - Bilah input bawah berkapsul konsentris gaya Gemini (`rounded-full`, tinggi `54px`, tombol aksi `42px` kontras tinggi di mode terang maupun gelap, serta tombol `Square` Stop untuk menghentikan stream kapan saja).
- **Sidebar Navigasi Terstruktur (`Disematkan` & `Obrolan`)**:
  - Laci navigasi adaptif (slide-out di Mobile, sidebar persisten di Tablet/Desktop) dengan pencarian cepat di header, bagian khusus **Disematkan** (*Tampilkan lainnya* + pin/unpin langsung), daftar **Obrolan**, dan tombol **Obrolan baru** + lencana profil **IF** berkontras tinggi.
- **Menu Update APK di Settings & Auto-Install di Android**:
  - Baik Web PWA maupun aplikasi native Android Jetpack Compose (`com.nawakai.fsw`) memiliki menu **Update APK** di **Settings** untuk memeriksa rilis terbaru dari GitHub Releases, menampilkan catatan rilis & bilah progres unduhan real-time, lalu memicu **Auto-Install APK** via `FileProvider` secara otomatis di Android.
  - Pipeline CI/CD `.github/workflows/release-apk.yml` otomatis menjalankan unit test, membangun berkas `.apk` berikon peluncur latar putih bebas potong, dan menerbitkan **GitHub Release** di setiap tag `v*`.
- **NawakStudio (3-Agent Parallel)**:
  - Menjalankan 3 agen paralel sekaligus (**Nawak Deep Analyst** `HIGH`, **Nawak Fast Executor** `LOW`, dan **Nawak Creative Strategist** `MEDIUM`) dengan opsi *System Instruction*, *JSON Schema* terstruktur, *Google Search Grounding*, serta mode split **2-Pane Studio** di layar besar.
- **NawakLive (Voice Mode)**:
  - Overlay suara bergaya Siri dengan bingkai Aurora, pengenalan suara browser (*SpeechRecognition*) + keluaran suara (*SpeechSynthesis*), endpoint cepat `/api/live/turn`, dan jembatan WebSocket `/api/live` (`gemini-4-live`).
- **Workspace, Explore Skills & OmniBrain Gateway**:
  - Pengelolaan proyek aktif (*WargaKITA*, *NawakAi Phase 02*, proyek kustom), *Saved Prompts*, modul *Skills* modular, serta pemantau *Circuit Breaker*, skor routing 6-faktor (*Auto-Combo*), dan probe gateway HTTPS publik anti-SSRF.

---

## 5 Palet Tema Aurora Signature

Seluruh palet mendukung mode **Terang** (`#FAF5FF` Aurora Pearl), **Gelap** (`#13111C` Aurora Ink), dan **Otomatis**, serta gaya permukaan **Kaca** maupun **Solid** dengan kontras WCAG AA:

| # | ID Palet | Nama Tampilan | Karakter Warna |
| --- | --- | --- | --- |
| 1 | `dinamis` | **Dinamis** | Aksen adaptif Aurora Signature berbasis maskot resmi |
| 2 | `aurora_pink` | **Aurora Pink (Default)** | Magenta-pink hangat dengan permukaan pearl lembut |
| 3 | `rose` | **Rose** | Merah muda mawar tegas untuk penekanan CTA utama |
| 4 | `violet` | **Violet** | Ungu elektrik modern yang nyaman untuk sesi studio |
| 5 | `sky` | **Sky** | Biru langit jernih dan sejuk untuk fokus teknis |

---

## 3 Bahasa Antarmuka Aktif

Perubahan bahasa langsung diterapkan ke antarmuka, placeholder composer, tombol navigasi, serta instruksi sistem AI:

- **ID** — Bahasa Indonesia *(Bawaan)*
- **EN** — English
- **JV** — Basa Jawa *(Ngoko / Krama santai)*

---

## Identitas, Endpoint & Struktur Proyek

| Atribut | Keterangan |
| --- | --- |
| Nama Aplikasi | **NawakAi** (`Personal AI Companion`) |
| Application ID | `com.nawakai.fsw` |
| Versi Saat Ini | `0.2.2` (`versionCode 3`) |
| Pemilik | `itsmefsw` |
| Repositori | https://github.com/itsmeferry/NawakAi |
| Rilis APK | https://github.com/itsmeferry/NawakAi/releases |

```text
├── .github/workflows/             # CI Android build & rilis APK otomatis (release-apk.yml)
├── app/                           # Aplikasi native Android Jetpack Compose (com.nawakai.fsw)
│   └── src/main/java/com/nawakai/fsw/
│       ├── MainActivity.kt        # Compose adaptive layout + Settings Update APK
│       ├── NawakApkUpdater.kt     # Cek rilis GitHub, unduh progres & Auto-Install FileProvider
│       ├── NawakApiClient.kt      # SSE/REST client ke backend NawakAi
│       ├── NawakPreviewState.kt   # SharedPreferences lokal & state aplikasi
│       └── NawakTheme.kt          # Material 3 + 5 palet Aurora Signature
├── public/                        # Maskot transparan & ikon PWA latar putih bebas potong
├── src/
│   ├── components/
│   │   ├── ApkUpdateModal.tsx     # Dialog pembaruan APK + progress bar real-time
│   │   ├── NavigationDrawer.tsx   # Sidebar Disematkan, Obrolan, Search & Obrolan baru
│   │   ├── NawakMascotAvatar.tsx  # Maskot resmi NawakAi dengan fallback SVG
│   │   ├── Overlays.tsx           # Onboarding animasi karakter, NawakLive Voice & Lampiran
│   │   ├── PWAControls.tsx        # Tombol install PWA & indikator offline
│   │   ├── SecondaryViews.tsx     # Workspace, Explore Skills, OmniBrain, History & Settings
│   │   └── StudioPanel.tsx        # Workbench NawakStudio 3-Agent Parallel
│   ├── hooks/                     # usePWAInstall & useOnlineStatus
│   ├── lib/                       # appVersion, IndexedDB & lokalisasi ID / EN / JV
│   ├── services/                  # apkUpdateService.ts (GitHub Releases & downloader)
│   ├── types/                     # Kontrak TypeScript NawakAi
│   ├── App.tsx                    # Tata letak adaptif, composer Gemini & state utama
│   └── index.css                  # Token semantik Aurora Signature (Tailwind CSS v4)
├── server.ts                      # Express + Vite middleware + Gemini API + WS /api/live
├── vite.config.ts                 # Vite 8 & VitePWA (Workbox Offline First)
├── CHANGELOG.md                   # Catatan rilis terstruktur
└── README.md
```

### Ringkasan Endpoint API

| Method & Path | Deskripsi |
| --- | --- |
| `GET /api/health` | Status kesehatan server, versi, dan kesiapan kunci Gemini |
| `POST /api/chat/stream` | Streaming obrolan SSE (`text/event-stream`) dengan persona, skills, & grounding |
| `POST /api/studio/run` | Eksekusi paralel 3 agen NawakStudio (`Promise.all`) |
| `POST /api/live/turn` | Giliran percakapan cepat untuk mode suara NawakLive |
| `WS /api/live` | Jembatan audio real-time WebSocket ke `gemini-4-live` |
| `GET /api/omnibrain/status` | Telemetri permintaan, skor Auto-Combo, dan status Circuit Breaker |
| `POST /api/omnibrain/reset-circuit` | Reset status Circuit Breaker dan rotasi jalur rute aktif |
| `POST /api/omnibrain/probe` | Uji konektivitas endpoint `/api/health` gateway HTTPS eksternal |

---

## Menjalankan Secara Lokal & Build Produksi

### 1. Prasyarat
- Node.js 20+ dan npm
- `GEMINI_API_KEY` (dikonfigurasi via environment variable server)

### 2. Instalasi, Validasi & Pengembangan
```bash
npm install
npm run lint      # Pemeriksaan tipe TypeScript (tsc --noEmit)
npm run dev       # Menjalankan Express + Vite di http://localhost:3000
npm run build     # Membangun bundel produksi PWA ke folder dist/
npm start         # Menjalankan server produksi
```

Lihat [CHANGELOG.md](./CHANGELOG.md) untuk rincian riwayat pembaruan setiap versi.
