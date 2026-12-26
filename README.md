<p align="center">
  <img src="web/public/pwa-512x512.png" alt="Logo resmi NawakAi" width="112" />
</p>

<p align="center">
  <img src="docs/branding/readme/header.svg" alt="NawakAi — Your AI workspace, all in one" width="100%" />
</p>
<p align="center">
  <strong>v0.11.82-beta · Build 115</strong><br />
  <img src="https://img.shields.io/badge/ANDROID-17%20%7C%20API%2037-496A9C?style=for-the-badge" alt="Android 17 API 37" />
  <img src="https://img.shields.io/badge/DESIGN-MATERIAL%203%20EXPRESSIVE-7866C8?style=for-the-badge" alt="Material 3 Expressive" />
  <img src="https://img.shields.io/badge/PLATFORM-ANDROID%20%2B%20WEB%20PWA-398675?style=for-the-badge" alt="Android and Web PWA" />
</p>
<p align="center">
  <a href="CHANGELOG.md">Lihat seluruh riwayat pembaruan di CHANGELOG.md →</a>
</p>

<p align="center">
  <a href="https://github.com/itsmeferry/NawakAi/actions/workflows/android-ci.yml"><img src="https://github.com/itsmeferry/NawakAi/actions/workflows/android-ci.yml/badge.svg?branch=main" alt="Android CI" /></a>
  <img src="https://img.shields.io/badge/Platform-Android%20%7C%20Web%20PWA-1687D9" alt="Android and Web PWA" />
  <img src="https://img.shields.io/badge/Design-Android%2017%20%7C%20M3%20Expressive-7866C8" alt="Android 17 Material 3 Expressive" />
  <img src="https://img.shields.io/badge/Status-Active%20Development-159B79" alt="Active development" />
</p>

<p align="center">
  <a href="#tentang-nawakai">Tentang</a> · <a href="#tiga-pengalaman-utama">Pengalaman</a> · <a href="#workflow-utama-nawakai">Workflow</a> · <a href="#filosofi-nama-nawak">Filosofi Nama</a> · <a href="#arsitektur-produk">Arsitektur</a> · <a href="#status-pengembangan">Status</a> · <a href="#dokumentasi">Dokumentasi</a>
</p>

---

<p align="center"><img src="docs/branding/readme/overview.svg" alt="Tentang NawakAi — Android 17 Material 3 Expressive" width="100%" /></p>

## Tentang NawakAi

**NawakAi adalah unified AI workspace** yang menyatukan asisten AI sehari-hari, ruang kerja untuk membangun proyek, dan kendali berbasis suara ke dalam satu pengalaman yang saling terhubung.

Alih-alih memaksa pengguna berpindah aplikasi atau memilih alat teknis sejak awal, NawakAi berangkat dari satu hal sederhana: **pengguna cukup menyampaikan apa yang ingin diselesaikan.** Sistem kemudian memahami tujuan, memperkirakan kompleksitas, dan mengarahkan pekerjaan ke pengalaman serta agen yang paling sesuai.

NawakAi dirancang untuk membantu pengguna:
- Bertanya, berdiskusi, menulis, menerjemahkan, melakukan riset, dan mengolah dokumen.
- Membuat hasil kerja digital seperti dokumen, PDF, gambar, dan materi kreatif.
- Mengembangkan proyek Android, website, dan game melalui workspace terstruktur.
- Mengendalikan pekerjaan melalui percakapan suara.
- Memanfaatkan Skills dan agen spesialis di bawah satu orkestrator.
- Melanjutkan pekerjaan dengan konteks, status, dan artefak yang terorganisasi.

NawakAi bukan sekadar chatbot dengan banyak tombol. Visinya adalah menjadi **ruang kerja AI yang memahami tujuan, memilih cara kerja yang tepat, membantu prosesnya, dan menunjukkan hasil yang dapat diperiksa.**

## Tagline & identitas

> **Your AI workspace, all in one.**  
> Satu ruang untuk ngobrol, berkarya, dan beraksi bersama AI.

Tagline ini merangkum tiga gagasan:
1. **One workspace** — satu tempat untuk berbagai kebutuhan AI.
2. **Connected experiences** — chat, studio, dan voice berbagi konteks serta alur kerja.
3. **Outcome-oriented** — fokus pada hasil yang ingin dicapai, bukan sekadar percakapan.

## Tiga pengalaman utama

<p align="center"><img src="docs/branding/readme/feature-ngobrol.svg" alt="NawakNgobrol — Everyday AI Assistant" width="100%" /></p>

### 1. NawakNgobrol — Everyday AI Assistant

Tempat untuk kebutuhan yang cepat, ringan, dan sehari-hari:
- Percakapan dan tanya jawab umum.
- Penulisan, penyuntingan, ide, brainstorming, dan terjemahan.
- Riset dan pemahaman informasi.
- Analisis gambar, PDF, dan dokumen.
- Pembuatan dokumen, PDF, serta artefak ringan.
- Bantuan coding sederhana dan penggunaan Skills.

<p align="center"><img src="docs/branding/readme/feature-studio.svg" alt="NawakStudio — Project Creation Workspace" width="100%" /></p>

### 2. NawakStudio — Project Creation Workspace

Ruang kerja untuk pekerjaan kompleks dan berorientasi proyek:
- Membuat aplikasi Android (APK/AAB).
- Membangun website dan web app.
- Mengembangkan game dan proyek multi-file.
- Mengelola file proyek, editor, preview, log, dan riwayat artefak.
- Menjalankan proses build, test, debugging, dan validasi.
- Menghubungkan proyek dengan GitHub.

Pekerjaan berat direncanakan berjalan di workspace terisolasi. Aplikasi Android menjadi pusat kendali dan pemantauan, bukan tempat menjalankan kode proyek tanpa pembatasan.

<p align="center"><img src="docs/branding/readme/feature-voice.svg" alt="NawakVoice — Voice-first AI Companion" width="100%" /></p>

### 3. NawakVoice — Voice-first AI Companion

Pintu masuk berbasis suara untuk berinteraksi dan mengendalikan pekerjaan:
- Memahami instruksi lisan dan menampilkan transkrip.
- Menjawab dengan suara.
- Mengirim tugas ringan ke NawakNgobrol.
- Mengarahkan pekerjaan kompleks ke NawakStudio.
- Menampilkan status pekerjaan dan meminta persetujuan saat diperlukan.
- Mendukung interupsi dan kontrol tugas sesuai kemampuan runtime yang diaktifkan.

Voice bukan produk terpisah; ia menjadi cara lain untuk mengakses pengalaman NawakAi yang sama.


<p align="center"><img src="docs/branding/readme/workflow.svg" alt="Workflow utama NawakAi" width="100%" /></p>

## Workflow utama NawakAi

NawakAi dirancang agar pengguna tidak perlu menentukan model, agen, atau alat teknis secara manual. Pengguna menyampaikan tujuan; NawakAi membantu menentukan jalur, menjalankan tahapan yang diizinkan, lalu menyajikan hasil beserta statusnya.

> **Catatan status:** workflow pada gambar di atas aktif di **v0.11.82-beta** — NawakNgobrol, NawakStudio, dan NawakVoice terhubung ke server produksi, jalan pintas `@` berfungsi, dan memori pribadi bersifat opt-in (mati secara bawaan). Satu pengecualian jujur: `@BuatVideo` saat ini baru menghasilkan blueprint video karena provider render belum terkonfigurasi. Detail teknisnya ada di [docs/architecture](docs/architecture/) dan sisa pekerjaan di [roadmap](docs/roadmap/NEXT-FOCUS-BACKLOG.md).

### A. Alur umum: dari permintaan hingga hasil

<pre>
Pengguna menyampaikan tujuan
          |
          v
   NawakAi menerima input
   (teks / file / suara)
          |
          v
 Intent & Context Analysis
          |
          v
  Klasifikasi kompleksitas
       /           \
      /             \
     v               v
Tugas ringan      Tugas kompleks
     |               |
     v               v
NawakNgobrol      NawakStudio
     |               |
     v               v
Skills / tools    Plan & workspace
sesuai izin       proyek terisolasi
     |               |
     v               v
Generate /       Implementasi
Analyze          bertahap
     |               |
     |               v
     |          Build & Test
     |               |
     \               /
      \             /
       v           v
     Review / QA / Safety
              |
              v
      Hasil + artefak + status
              |
              v
      Pengguna meninjau hasil
              |
              v
   Selesai / revisi / lanjutkan
</pre>

**Tahapan workflow:**

1. **Input dan pemahaman tujuan** — pengguna menulis instruksi, melampirkan file, atau berbicara melalui NawakVoice.
2. **Klarifikasi bila diperlukan** — sistem meminta detail yang benar-benar dibutuhkan, bukan membebani pengguna dengan konfigurasi teknis.
3. **Intent dan context analysis** — sistem mengidentifikasi tujuan, konteks percakapan/proyek, batasan, format hasil, dan tindakan yang diminta.
4. **Routing** — tugas sederhana diarahkan ke NawakNgobrol; pekerjaan multi-langkah atau berbasis proyek diarahkan ke NawakStudio. NawakVoice menjadi jalur input/output dan dapat meneruskan tugas ke keduanya.
5. **Planning dan eksekusi** — orchestrator menyusun langkah, memilih Skills/agen yang relevan, serta menjalankan hanya tool yang diizinkan.
6. **Validasi** — hasil diperiksa sesuai jenis tugas. Untuk proyek software, target alurnya mencakup build, test, dan pemeriksaan artefak.
7. **Penyajian hasil** — NawakAi menunjukkan ringkasan, file/artefak, status, keterbatasan, dan langkah berikutnya.
8. **Kontrol pengguna** — pengguna dapat menerima hasil, meminta revisi, menghentikan proses, atau melanjutkan pekerjaan.

### B. Workflow NawakNgobrol

**Tujuan:** menyelesaikan pekerjaan sehari-hari secara cepat tanpa membuat pengguna harus membuka workspace proyek.

1. Pengguna memulai percakapan dan menyampaikan pertanyaan atau pekerjaan.
2. NawakAi membaca konteks percakapan dan lampiran yang diberikan.
3. Sistem menentukan apakah cukup dijawab langsung atau memerlukan Skill/tool khusus.
4. Jika diperlukan, agen spesialis menjalankan riset, analisis dokumen, pembuatan konten, atau pemrosesan file sesuai izin.
5. NawakAi menyusun jawaban atau artefak dan menjelaskan sumber/keterbatasan yang relevan.
6. Pengguna dapat meminta revisi, format lain, atau meneruskan pekerjaan menjadi proyek NawakStudio bila ruang lingkupnya berkembang.

**Contoh:** membuat surat → meninjau draft → mengekspor PDF; menganalisis PDF → merangkum temuan → membuat daftar tindak lanjut.

### C. Workflow NawakStudio

**Tujuan:** mengerjakan proyek multi-langkah seperti aplikasi Android, website, atau game.

1. **Project brief** — pengguna menjelaskan apa yang ingin dibangun, target platform, fitur, dan batasan.
2. **Discovery & clarification** — NawakAi mengidentifikasi kebutuhan yang belum jelas dan merumuskan ruang lingkup.
3. **Project plan** — sistem menyusun milestone, task, kriteria penerimaan, dan urutan pengerjaan untuk ditinjau.
4. **Workspace setup** — proyek ditempatkan pada workspace terpisah dengan file, konfigurasi, dan akses yang dibatasi.
5. **Implementation** — agen spesialis mengerjakan task sesuai scope; perubahan file dan progres dicatat.
6. **Build & test** — pipeline menjalankan pemeriksaan yang relevan, misalnya lint/type-check, unit test, build web, atau Gradle build Android.
7. **QA & security review** — hasil dibandingkan dengan kriteria penerimaan; error, risiko, dan pekerjaan yang belum selesai dilaporkan.
8. **Preview & artifact** — pengguna melihat preview atau menerima artefak hasil build beserta informasi versi dan status pemeriksaan.
9. **Owner approval** — tindakan eksternal seperti deploy, publish, commit/push, atau perubahan destruktif memerlukan persetujuan eksplisit.
10. **Iteration & handoff** — pengguna dapat meminta revisi, melanjutkan milestone, atau menutup pekerjaan dengan ringkasan dan artefak.

**Prinsip penting:** proses build yang sukses bukan bukti otomatis bahwa seluruh fitur sudah benar. Status harus menyebutkan pengujian yang benar-benar dijalankan dan yang belum diverifikasi.

### D. Workflow NawakVoice

**Tujuan:** memungkinkan pengguna mengoperasikan NawakAi secara natural melalui suara.

1. Pengguna membuka mode Voice dan memberikan instruksi lisan.
2. Sistem menangkap input suara dan, bila tersedia, menampilkan transkrip.
3. Intent dan kompleksitas permintaan dianalisis menggunakan alur routing yang sama dengan input teks.
4. Tugas ringan diteruskan ke NawakNgobrol; tugas proyek diteruskan ke NawakStudio.
5. NawakAi memberikan respons suara dan/atau tampilan status tugas.
6. Untuk pekerjaan panjang, pengguna dapat meminta pembaruan, menginterupsi, atau memberi instruksi lanjutan sesuai dukungan runtime.
7. Hasil akhir, ringkasan, dan artefak tetap tersedia pada ruang kerja terkait agar pekerjaan tidak terputus hanya karena interaksi suara berakhir.

### E. Persetujuan dan batas kendali

NawakAi harus membedakan pekerjaan yang dapat berjalan langsung dari tindakan yang berdampak ke luar workspace.

| Jenis tindakan | Prinsip kendali |
|---|---|
| Menjawab, merangkum, membuat draft | Dapat berjalan sesuai izin dan kebijakan |
| Membaca/memproses file pengguna | Mengikuti izin, validasi file, dan batas privasi |
| Menjalankan build/test di workspace | Mengikuti sandbox dan batas resource |
| Mengirim pesan, publish, atau deploy | Memerlukan persetujuan pengguna |
| Commit/push ke repository atau mengubah branch utama | Memerlukan persetujuan eksplisit owner |
| Menghapus data/proyek atau tindakan sulit dibatalkan | Memerlukan konfirmasi eksplisit |
| Tindakan berbayar atau penggunaan resource berbiaya | Harus transparan dan memerlukan persetujuan sesuai kebijakan |

### F. Status tugas dan transparansi

Setiap tugas multi-langkah idealnya memiliki status yang mudah dipahami:

- **Received** — permintaan diterima.
- **Clarifying** — menunggu detail penting.
- **Planning** — menyusun rencana.
- **Queued** — menunggu resource/worker.
- **Running** — sedang dikerjakan.
- **Needs approval** — menunggu persetujuan pengguna.
- **Validating** — hasil sedang diperiksa.
- **Completed** — selesai dengan hasil yang tersedia.
- **Failed** — gagal; penyebab dan langkah pemulihan ditampilkan.
- **Cancelled** — dihentikan oleh pengguna atau kebijakan.

Status di atas merupakan model status workflow yang dituju; implementasi aktual dapat berbeda dan harus diverifikasi sebelum dinyatakan aktif.

<p align="center"><img src="docs/branding/readme/agents-skills.svg" alt="Agent orchestration and Skills" width="100%" /></p>

## Agent orchestration & Skills

NawakAi dirancang menggunakan **orchestrator** sebagai pengatur alur kerja dan agen spesialis sebagai pelaksana tugas terbatas.

Peran agen yang direncanakan meliputi:
- **Intent & Routing:** memahami maksud pengguna dan memilih jalur kerja.
- **Planner:** memecah tujuan menjadi langkah-langkah.
- **Research:** mengumpulkan dan menyusun informasi.
- **Conversation & Creative:** membantu percakapan dan pekerjaan kreatif.
- **File:** membaca, mengolah, dan menghasilkan file.
- **Developer, Android, Web, Game:** menangani pekerjaan teknis sesuai spesialisasi.
- **QA & Test:** memeriksa hasil secara independen.
- **Security:** memeriksa risiko dan batasan.
- **Voice, Memory, GitHub:** mendukung kemampuan lintas pengalaman.

**Skills** adalah kemampuan yang dapat digunakan kembali, misalnya menulis, riset web, membuat PDF, analisis dokumen, coding, membangun Android, membuat website, menguji proyek, dan integrasi GitHub.

Agen tidak bekerja tanpa batas. Orchestrator mengatur ruang lingkup, izin alat, anggaran, validasi, percobaan ulang, dan kebutuhan persetujuan.

<p align="center"><img src="docs/branding/readme/philosophy.svg" alt="Filosofi nama Nawak" width="100%" /></p>

## Filosofi nama Nawak

**Nawak** berasal dari *Boso Walikan*, bahasa walikan khas Malang. Kata ini merupakan bentuk terbalik dari **kawan**, yang berarti teman atau sahabat.

Nama ini dipilih karena NawakAi ingin membawa hubungan yang lebih dekat dan manusiawi antara manusia dengan teknologi AI.

Bagi NawakAi, kata **Nawak** memiliki tiga lapisan makna:

1. **Teman — hadir untuk membantu.** AI seharusnya terasa seperti rekan yang siap membantu, bukan sistem rumit yang membuat pengguna harus memahami semua detail teknis.
2. **Partner — bekerja bersama.** NawakAi tidak hanya memberi jawaban, tetapi dirancang untuk menemani proses: memahami tujuan, menyusun langkah, mengerjakan, memeriksa, dan menyajikan hasil.
3. **Dekat dengan manusia — teknologi yang membumi.** Nama yang berakar dari kosakata lokal Malang menjadi pengingat bahwa inovasi dapat lahir dari identitas lokal dan tetap memiliki visi untuk digunakan secara global.

Huruf **Ai** menegaskan bidang teknologi yang menjadi inti produk. Dengan demikian, **NawakAi dapat dimaknai sebagai “kawan AI” — teman digital untuk berpikir, berkarya, dan menyelesaikan pekerjaan.**

Makna tersebut adalah filosofi brand NawakAi yang dibangun dari arti kata *nawak* dalam Boso Walikan; bukan klaim bahwa AI menggantikan hubungan atau kemampuan manusia.

## Prinsip pengalaman produk

- **Satu konteks:** percakapan, proyek, dan tugas saling terhubung.
- **Smart routing:** sistem memilih jalur kerja berdasarkan tujuan dan kompleksitas.
- **Tetap bisa dikendalikan:** pengguna dapat mengarahkan ulang, menghentikan, atau meminta penjelasan.
- **Progress yang terlihat:** tugas panjang memiliki status, keluaran, dan riwayat.
- **Hasil harus divalidasi:** artefak tidak dinyatakan selesai hanya karena proses generasi berakhir.
- **Persetujuan untuk tindakan penting:** misalnya publish, deploy, commit/push, penghapusan, dan tindakan berbayar.
- **Privacy by design:** data, izin, memori, dan workspace memiliki batas yang jelas.

<p align="center"><img src="docs/branding/readme/design-platform.svg" alt="Desain dan platform Android 17" width="100%" /></p>

## Desain & platform

NawakAi mengikuti pendekatan **Android-first** dengan bahasa visual **Android 17 / Material 3 Expressive**.

Arah desain:
- Minimal, modern, ramah, dan mudah dipahami.
- Light mode, dark mode, serta pilihan warna dinamis.
- Layout adaptif untuk ponsel dan layar lebih luas.
- Navigasi utama menggunakan app drawer; tidak menggunakan bottom navigation.
- Komponen dan interaksi konsisten antara pengalaman Android dan web.

Platform sasaran:
- **Android App (Hybrid Capacitor):** Kotlin `BridgeActivity` (Android 17 / API 37) membungkus single codebase klien web (saat ini di `web/`) dengan bridge native (`@capacitor/app`, `@capacitor/browser`, `@capacitor/status-bar`, `@capacitor/haptics`).
- **Web PWA:** pengalaman web yang dapat dipasang melalui browser yang mendukung PWA.

<p align="center"><img src="docs/branding/readme/architecture.svg" alt="Arsitektur produk NawakAi" width="100%" /></p>

## Arsitektur produk

Gambaran alur tingkat tinggi:

<pre>
Android App / Web PWA
        |
        v
   API Gateway
        |
        v
 Authentication & Policy
        |
        v
    Orchestrator
     /    |     \
    v     v      v
 Ngobrol Studio  Voice
    |      |       |
    v      v       v
 Models  Isolated  Realtime
 & Skills Workers  Voice Gateway
           |
           v
      Build / Test
           |
           v
      Artifact Store
</pre>

Komponen backend dan worker di atas merupakan rancangan arsitektur target. Ketersediaannya bergantung pada implementasi dan integrasi yang telah diverifikasi.

<p align="center"><img src="docs/branding/readme/development-status.svg" alt="Status pengembangan NawakAi" width="100%" /></p>

## Status pengembangan

NawakAi berada pada rilis **`v0.11.82-beta` (Build `115`)**. Fondasi Phase 0–7 (aplikasi Android/Web Hybrid, gateway AI, CI/CD) dan backend BFF produksi sudah berjalan; di atasnya kini ada mesin penalaran bertingkat (`fast_agent` / Mode Berpikir `thinking_agent` / `agentic_full`), skill registry tunggal, verifier + eval, dan memori pribadi opt-in. Pekerjaan yang masih tersisa dicatat jujur di [Next Focus Backlog](docs/roadmap/NEXT-FOCUS-BACKLOG.md), dan capaian per tahap di [Delivery Milestones](docs/roadmap/milestones.md).

| Area | Status |
|---|---|
| Fondasi UI Android & Web | **Selesai** (`v0.11.82-beta` / Build `115`, Material 3 Expressive, 16 palet (Burgundy Official terpisah), 10 bahasa, Parity Lock) |
| Versioning & CI/CD Rilis | **Selesai** — otomatis di `.github/workflows/android-ci.yml` & [VERSIONING.md](VERSIONING.md), lengkap dengan OTA APK Updater |
| Web PWA | **Selesai** — Manifest, ikon adaptif/maskable, service worker (`autoUpdate`), dan offline shell |
| NawakNgobrol | **Aktif** — router klien + BFF, Mode Cepat/Berpikir/Agentik, skill registry, lampiran (`Foto`, `Kamera`, `File`, `Library`), dikte suara. Chat produksi dirutekan BFF berprioritas Groq → Gemini → OpenRouter → OpenAI; OmniRoute nonaktif secara bawaan (hanya bila `OMNIROUTE_ENABLED=true`) sehingga tidak ada lagi penantian 503 upstream, dilengkapi circuit breaker per provider |
| NawakStudio | **Aktif** — workspace project, builder, handoff; *remote isolated build worker* masih backlog |
| NawakVoice (Web + Android 17) | **Selesai di Kode** — Streaming TTS per kalimat, Web VAD barge-in, 8 ekspresi maskot 120Hz, 3 persona, MCP Action Card, Audio Focus, MediaSession, App Bubble & Quick Settings Tile |
| Backend & Agen Produksi | **Aktif** — BFF di Render, Supabase DB/Auth/Storage, orchestrator + verifier/eval, approval gate, push FCM, audit keamanan |
| Mesin Penalaran & Skill | **Aktif** — `thinking_agent` (Mode Berpikir), skill registry tunggal 14 skill, verifier terstruktur, eval per intent/mode |
| Gambar & Riset | **Aktif** — buat gambar via Cloudflare Workers AI (fallback Gemini/OpenAI), riset web dengan sitasi (fallback Bing RSS) |
| Memori Pribadi | **Opt-in** — toggle Privasi, mati secara bawaan, CRUD + hapus semua, migrasi Supabase 005 sudah dijalankan |
| Video | **Belum ada provider render** — @BuatVideo baru menghasilkan director blueprint |
| Sisa Pekerjaan | Uji HP fisik menyeluruh, Play Store signing, migrasi 004 share links, aktivasi OmniRoute — lihat [Next Focus Backlog](docs/roadmap/NEXT-FOCUS-BACKLOG.md) |

> **Catatan:** tabel di atas hanya menyatakan status yang sudah terverifikasi di kode/produksi; rencana dan sisa pekerjaan ada di roadmap, bukan di sini.

## Struktur repository

<pre>
.
├── VERSIONING.md                # Standar permanen versionName, versionCode, tag Git & changelog
├── app/                         # Android Capacitor shell, resources & Gradle build (API 37)
├── web/                         # Unified Web, PWA & Capacitor source of truth
├── assets/
│   ├── brand/                    # Approved brand assets
│   └── source/                   # Original asset packages
├── docs/
│   ├── architecture/             # Architecture and security
│   ├── decisions/                # Architecture decisions
│   ├── archive/                  # Historical reviews, handoffs & backlogs
│   ├── product/                  # Product vision and UX map
│   ├── roadmap/                  # Milestones and backlog
│   └── workflows/                # Workflow specifications
└── .github/
    └── workflows/                # CI automation
</pre>

## Menjalankan klien web

Persyaratan: Node.js yang kompatibel dengan versi Vite pada package.json.

<pre>
cd web
npm install
npm run dev
</pre>

Untuk pemeriksaan tipe, build produksi, dan sinkronisasi ke proyek Android Capacitor:

<pre>
npm run lint
npm run build
npm run preview
npx cap sync android
</pre>

Setelah `npm run cap:sync` selesai, aplikasi Android dapat dibangun melalui Android Studio atau Gradle (`:app:assembleDebug` / `:app:assembleRelease`). Pipeline GitHub Actions (`android-ci.yml`) juga otomatis membangun serta merilis APK debug & release untuk setiap push ke `main`.

## Repository Structure

The repository keeps Android, Capacitor, web client, server, and CI paths at their established locations. (The web client directory still carries its historical name; renaming it is a planned, separate step.)

```text
NawakAi/
├── .github/
│   └── workflows/
│       └── android-ci.yml
├── app/                         # Native Android application (Gradle)
├── docs/
│   ├── architecture/
│   ├── brand-assets/
│   ├── decisions/
│   ├── legal/
│   ├── archive/                 # Historical ownership, CI/UX reviews & backlogs
│   ├── product/
│   ├── roadmap/
│   └── workflows/
├── web/                         # Vite + React + Capacitor web source
│   ├── server.ts                # Legacy local Gemini fallback (package dev/start)
│   └── vite.config.ts
├── server/
│   ├── bffRouter.ts
│   ├── evalSuite.ts
│   ├── promptEngine.ts
│   └── scripts/
│       ├── runBacktest.ts       # NawakAi Automated Backtest Bot CLI (`npm run backtest`)
│       └── syncPromptsCsv.ts    # Manual prompt-template sync CLI
├── server.ts                    # Canonical Express/BFF + Vite/API server entry
├── build.gradle.kts
├── settings.gradle.kts
├── variables.gradle
├── gradle.properties
├── VERSIONING.md
├── CHANGELOG.md
└── README.md
```

**Server entry points:** repository-root `server.ts` is the canonical BFF/API server used for the production server deployment. `web/server.ts` is a legacy, Gemini-only local preview fallback retained because the web package's `dev` and `start` scripts still target it; it is not the production BFF implementation. `web/vite.config.ts` remains the Vite configuration, and Android CI continues to run from `web`.

## Dokumentasi

- [Master Builder — product & technical source of truth](docs/MASTER_BUILDER.md)
- [Product Vision](docs/product/product-vision.md)
- [Navigation & Screen Map](docs/product/navigation-and-screen-map.md)
- [Onboarding Workflow](docs/product/onboarding-workflow.md)
- [Agent Orchestration](docs/architecture/agent-orchestration.md)
- [Security & Privacy](docs/architecture/security-and-privacy.md)
- [Delivery Milestones](docs/roadmap/milestones.md)
- [NawakAi v4 Brand Asset Integration](docs/brand-assets/NAWAKAI_V4_ASSET_INTEGRATION.md)
- [CI & UX Review (arsip)](docs/archive/CI-51-AND-UX-REVIEW.md)
- [Work Ownership & Collaboration (arsip)](docs/archive/WORK-OWNERSHIP.md)
- [Versioning Policy](VERSIONING.md)
- [Changelog](CHANGELOG.md)

## Kolaborasi & kontribusi

NawakAi dikembangkan dengan pembagian tanggung jawab yang jelas:
- Google AI Studio menangani implementasi UI klien web yang menjadi bagiannya.
- ChatGPT membantu arsitektur, dokumentasi koordinasi, CI, audit, dan review teknis.
- Owner memegang keputusan akhir untuk scope, integrasi eksternal, perubahan branch utama, deployment, dan release.

Sebelum mengerjakan perubahan besar, baca [Work Ownership & Collaboration (arsip)](docs/archive/WORK-OWNERSHIP.md). Jangan mengirim secret, API key, signing key, atau data pribadi ke repository.

Pull request, review, dan persetujuan owner menjadi bagian dari alur perubahan. Jangan melakukan merge ke main, deployment produksi, atau aktivasi layanan berbayar tanpa persetujuan eksplisit owner.

## Keamanan & privasi

Keamanan merupakan bagian dari rancangan produk, bukan fitur tambahan:
- Credential provider dan signing key tidak ditanam di APK atau frontend.
- Workspace proyek harus terisolasi dan memiliki batas resource.
- File upload perlu divalidasi dan artefak perlu diperiksa.
- Aksi eksternal atau destruktif memerlukan persetujuan.
- Memory jangka panjang harus terpisah dari riwayat percakapan dan berada di bawah kontrol pengguna.
- Retensi, ekspor, dan penghapusan data perlu dijelaskan secara transparan.

Lihat [Security & Privacy Requirements](docs/architecture/security-and-privacy.md).

## Roadmap ringkas

Fondasi Phase 0–7 (UI Material 3 Expressive, shell Android 17, NawakNgobrol/Studio/Voice, gateway, CI/CD + OTA APK) sudah selesai dan menjadi basis aplikasi saat ini. Di atasnya, mesin penalaran bertingkat, skill registry, verifier/eval, memori opt-in, serta fallback gambar/riset sudah aktif di produksi. Rincian capaian ada di [Delivery Milestones](docs/roadmap/milestones.md); pekerjaan yang belum selesai — provider video, aktivasi OmniRoute, migrasi share links, uji HP fisik, Play Store — ada di **[Next Focus Backlog](docs/roadmap/NEXT-FOCUS-BACKLOG.md)**.

## Lisensi & Hak Cipta

NawakAi menggunakan lisensi proprietary resmi milik **itsmefsw**. Seluruh kode sumber, dokumentasi, dan aset asli dilindungi hak cipta:

- [LICENSE.md](LICENSE.md) — NawakAi Proprietary License (`Copyright © 2026 itsmefsw`)
- [COPYRIGHT.md](COPYRIGHT.md) — Pernyataan hak cipta resmi
- [NOTICE.md](NOTICE.md) — Atribusi & pemberitahuan proyek
- [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) — Daftar komponen pihak ketiga
- [Intellectual Property Policy](docs/legal/INTELLECTUAL_PROPERTY_POLICY.md) — Kebijakan kekayaan intelektual & merek
- [SECURITY.md](SECURITY.md) — Pelaporan kerentanan keamanan
- [CONTRIBUTING.md](CONTRIBUTING.md) — Panduan kontribusi

---

<p align="center">
  <strong>NawakAi — your digital nawak.</strong><br />
  Built to help people think further, create better, and get things done.
</p>


## Login & Profil Firebase
Dokumentasi migrasi Firebase Auth, Cloud Firestore, Security Rules, multi-akun, dan bootstrap Developer tersedia di [`docs/firebase-login.md`](docs/firebase-login.md). Migrasi SQL `006`/`007` berstatus legacy untuk jalur login baru, sementara server BFF Supabase (memori & template prompt) tetap aktif.

Update UI final (belum rilis): Splash/Onboarding/Login/Profile/Personalisasi & Tema terintegrasi, Official NawakAi 3 varian + 13 palet, Kunci Biometrik + PIN 6 digit, ubah/reset kata sandi Firebase, dan perbaikan splash macet saat update APK.
