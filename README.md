# NAWAKAI — Personal AI Companion

<p align="center">
  <img src="public/nawakai-mascot.png" alt="Maskot Resmi NawakAi" width="112" />
</p>

<p align="center">
  <strong>Satu Nawak, Sejuta Akal · Ngobrol Santai, Eksekusi Cepat!</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-0.4.0-9333EA?style=for-the-badge" alt="Version 0.4.0" />
  <img src="https://img.shields.io/badge/App%20ID-com.nawakai.fsw-7541A8?style=for-the-badge" alt="App ID" />
  <img src="https://img.shields.io/badge/Android-API%2037%20(Android%2017)-16A34A?style=for-the-badge" alt="Android 17 API 37" />
  <img src="https://img.shields.io/badge/PWA-Offline%20First-0369A1?style=for-the-badge" alt="PWA" />
  <img src="https://img.shields.io/badge/Google%20Flow-Image%20%26%20Video-C0267D?style=for-the-badge" alt="Google Flow" />
</p>

> **Personal AI Companion**
>
> *Asisten AI personal multi-platform (Web PWA & Android 17 Jetpack Compose) yang menyatukan **Obrolan (`NawakNgobrol`)**, **Google Flow** (Gambar, Video & PDF), **NawakStudio** 3-Agent Parallel, **NawakLive** Voice Orb 3D, serta **Workspace & Skills** dengan 13 palet WCAG AA + Material You Dinamis.*
>
> *(Satu Nawak, Sejuta Akal. Ringkas di genggaman, bertenaga di balik layar.)*

---

## Ringkasan Fitur Lengkap

- **UX 3-Mode Terpadu & Beranda Obrolan**:
  - **Obrolan (`NawakNgobrol`)**, **NawakStudio**, dan **NawakLive** dengan alur terpadu, *Navigation Drawer* gaya ChatGPT (`Disematkan`, `Obrolan`, `Cari`, `Percakapan baru`), serta komposer kapsul gaya Gemini.
- **Google Flow (Gambar, Video & Ekspor PDF)**:
  - Pembuatan gambar (`gemini-2.5-flash-image` / `gemini-3.1-flash-lite-image` dengan fallback otomatis ke URL Pollinations gratis), video (`veo-2.0-generate-001` dengan pemberitahuan ramah + tautan ke `https://flow.google.com` pada Free Tier), serta ekspor dokumen PDF siap unduh (`server/pdfBuilder.ts`) langsung dari obrolan maupun Studio.
- **Onboarding Ekspresif, 13 Palet & 12 Ekspresi Maskot**:
  - Mendukung 13 palet WCAG AA (plus **Material You Dinamis** di Android) lengkap dengan ikon peluncur adaptif dinamis (`NawakAiIconSwitcher.kt`) dan 156 aset ekspresi maskot NawakAi.
- **Menu Update APK di Settings & Auto-Install Android 17**:
  - Pemeriksa rilis GitHub Releases (`itsmeferry/NawakAi`), progres unduhan real-time, dan pemicu **Auto-Install APK** via `FileProvider` pada Android 17 (`compileSdk 37` / `targetSdk 37`).
- **NawakStudio (3-Agent Parallel) & NawakLive (Voice Orb 3D)**:
  - Eksekusi paralel 3 agen (`DEFAULT` / `PLAN` / `MAX`), **Voice Orb 3D Fibonacci Dotted-Mesh** reaktif suara (`WS /api/live` & `/api/live/turn`), serta orkestrasi **Invisible OmniBrain** (`server/omnibrain.ts`) untuk rotasi kunci, *circuit breaker*, dan fallback model otomatis.

---

## Identitas, Endpoint & Struktur Proyek

| Atribut | Keterangan |
| --- | --- |
| Nama Aplikasi | **NawakAi** (`Personal AI Companion`) |
| Application ID | `com.nawakai.fsw` |
| Versi Saat Ini | `0.4.0` (`versionCode 8`) |
| Target Android | Android 17 (`compileSdk 37`, `targetSdk 37`, `minSdk 26`) |
| Pemilik | `itsmefsw` |
| Repositori | https://github.com/itsmeferry/NawakAi |
| Rilis APK | https://github.com/itsmeferry/NawakAi/releases |

```text
├── .github/workflows/             # CI Android preview & rilis APK otomatis (release-apk.yml)
├── app/                           # Aplikasi native Android Jetpack Compose (com.nawakai.fsw)
│   └── src/main/java/com/nawakai/fsw/
│       ├── MainActivity.kt        # Host root, navigasi adaptif & launcher switcher
│       ├── NawakApkUpdater.kt     # Cek rilis GitHub, unduh progres & Auto-Install FileProvider
│       ├── NawakApiClient.kt      # SSE/REST client ke backend NawakAi
│       ├── components/            # BottomDockBar, NawakMascot, NawakVoiceOrb 3D
│       ├── screens/               # ChatScreen, DrawerSheet, HomeHub, Studio, Live, Settings, Profile
│       ├── state/                 # SharedPreferences lokal & state aplikasi
│       └── theme/                 # Material 3 + 13 palet WCAG AA + Material You
├── public/                        # Maskot, 12 ekspresi WebP, & ikon PWA latar putih bebas potong
├── server/
│   ├── omnibrain.ts               # Invisible OmniBrain (rotasi kunci, circuit breaker & fallback)
│   └── pdfBuilder.ts              # Generator dokumen PDF asli
├── src/
│   ├── components/                # NavigationDrawer, BottomDockBar, NawakVoiceOrb, Overlays, StudioPanel
│   ├── screens/                   # ChatScreen, HomeHubScreen, OnboardingScreen, StudioScreen, VoiceLiveScreen, SettingsScreen, ProfileScreen
│   ├── hooks/                     # usePWAInstall & useOnlineStatus
│   ├── lib/                       # appVersion (0.4.0) & lokalisasi ID / EN / JV
│   ├── services/                  # apkUpdateService.ts (GitHub Releases & downloader)
│   ├── state/                     # IndexedDB store (nawakStore.ts)
│   ├── theme/                     # 13 palet WCAG AA (nawakPalettes.ts)
│   └── App.tsx                    # Root SPA & orkestrasi 3-mode UX
├── server.ts                      # Express + Vite middleware + Gemini API + Google Flow + WS /api/live
├── vite.config.ts                 # Vite 8 & VitePWA (Workbox Offline First)
├── CHANGELOG.md                   # Catatan rilis terstruktur
└── README.md
```

### Ringkasan Endpoint API

| Method & Path | Deskripsi |
| --- | --- |
| `GET /api/health` | Status kesehatan server (`0.4.0`) |
| `POST /api/chat/stream` | Streaming obrolan SSE (`text/event-stream`) dengan `gemini-2.5-flash` & failover otomatis |
| `POST /api/flow/generate` | Google Flow untuk generasi gambar (fallback Pollinations), video (Veo / Google Flow), dan PDF |
| `POST /api/studio/run` | Eksekusi paralel 3 agen NawakStudio (`Promise.all`) |
| `POST /api/live/turn` | Giliran percakapan cepat untuk mode suara NawakLive |
| `WS /api/live` | Jembatan audio real-time WebSocket ke `gemini-4-live` |
| `GET /api/github/latest-apk` | Pengambil rilis APK terbaru dari GitHub Releases |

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
