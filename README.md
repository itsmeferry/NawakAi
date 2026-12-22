<p align="center">
  <img src="prototype/phase-1-web/public/pwa-512x512.png" alt="Logo resmi NawakAi" width="112" />
</p>

<p align="center">
  <img src="docs/branding/readme/header.svg" alt="NawakAi — Your AI workspace, all in one" width="100%" />
</p>
<p align="center">
  <a href="https://github.com/itsmeferry/NawakAi/actions/workflows/android-ci.yml"><img src="https://github.com/itsmeferry/NawakAi/actions/workflows/android-ci.yml/badge.svg?branch=main" alt="Android CI" /></a>
  <img src="https://img.shields.io/badge/Platform-Android%20%7C%20Web%20PWA-1687D9" alt="Android and Web PWA" />
  <img src="https://img.shields.io/badge/Design-Material%203%20Expressive-7866C8" alt="Material 3 Expressive" />
  <img src="https://img.shields.io/badge/Status-Active%20Development-159B79" alt="Active development" />
</p>

<p align="center">
  <a href="#tentang-nawakai">Tentang</a> · <a href="#tiga-pengalaman-utama">Pengalaman</a> · <a href="#workflow-utama-nawakai">Workflow</a> · <a href="#filosofi-nama-nawak">Filosofi Nama</a> · <a href="#arsitektur-produk">Arsitektur</a> · <a href="#status-pengembangan">Status</a> · <a href="#dokumentasi">Dokumentasi</a>
</p>

---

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


## Workflow utama NawakAi

NawakAi dirancang agar pengguna tidak perlu menentukan model, agen, atau alat teknis secara manual. Pengguna menyampaikan tujuan; NawakAi membantu menentukan jalur, menjalankan tahapan yang diizinkan, lalu menyajikan hasil beserta statusnya.

> **Catatan status:** bagian ini menjelaskan workflow produk yang dituju. Tidak semua tahap—terutama eksekusi backend, agent runtime, worker build, dan integrasi eksternal—sudah tersedia atau terverifikasi pada prototype saat ini.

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

## Desain & platform

NawakAi mengikuti pendekatan **Android-first** dengan bahasa visual **Android 17 / Material 3 Expressive**.

Arah desain:
- Minimal, modern, ramah, dan mudah dipahami.
- Light mode, dark mode, serta pilihan warna dinamis.
- Layout adaptif untuk ponsel dan layar lebih luas.
- Navigasi utama menggunakan app drawer; tidak menggunakan bottom navigation.
- Komponen dan interaksi konsisten antara pengalaman Android dan web.

Platform sasaran:
- **Android App (Hybrid Capacitor):** Kotlin `BridgeActivity` (Android 17 / API 37) membungkus single codebase Web `prototype/phase-1-web/` dengan bridge native (`@capacitor/app`, `@capacitor/browser`, `@capacitor/status-bar`, `@capacitor/haptics`).
- **Web PWA:** pengalaman web yang dapat dipasang melalui browser yang mendukung PWA.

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

## Status pengembangan

Seluruh **Phase 0 – Phase 7** untuk lingkup aplikasi **Android/Web Hybrid, Gateway AI & CI/CD** telah selesai dikerjakan serta backend BFF & orkestrasi agen produksi (**`18 / 18`** item di backlog lanjutan) pada rilis **`v0.11.43-beta` (Build `76`)**. Pekerjaan infrastruktur backend produksi, *remote build worker*, dan uji perangkat fisik yang belum dikerjakan dipisahkan tersendiri di [Next Focus Backlog](docs/roadmap/NEXT-FOCUS-BACKLOG.md).

| Area | Status |
|---|---|
| Fondasi UI Android & Web (Phase 0–1) | **Selesai** (`v0.11.43-beta` / Build `76`, Material 3 Expressive, Material You 14 seed, 10 bahasa, Parity Lock) |
| Versioning & CI/CD Rilis (Phase 7) | **Selesai** — otomatis di `.github/workflows/android-ci.yml` & [VERSIONING.md](VERSIONING.md), lengkap dengan OTA APK Updater |
| Web PWA | **Selesai** — Manifest, ikon adaptif/maskable, service worker (`autoUpdate`), dan offline shell |
| NawakNgobrol (Phase 3 — Client/Gateway) | **Selesai (Client/Gateway)** — `workflowRouter`, OmniRoute + Gemini fallback, lampiran aktif penuh (`Foto`, `Kamera`, `File`, `Library`), dikte suara, Bento 2×2 |
| NawakStudio (Phase 4 — UI Workspace) | **Selesai (UI Workspace)** — Header & menu `⋯` Studio, Bento 2×2 project, Wizard & handoff; *remote isolated build worker* masuk backlog lanjutan |
| NawakVoice (Phase 5 — Web + Android 17) | **Selesai di Kode** — Streaming TTS per kalimat, Web VAD barge-in, 8 ekspresi maskot 120Hz, 3 persona, MCP Action Card, Audio Focus, MediaSession, App Bubble & Quick Settings Tile |
| Backend, Agen & Worker Produksi (Gelombang 1–6) | **`18 / 18` Selesai** — BFF Control Plane, Supabase DB/Auth/Storage, Dokumen/Gambar/Riset, Sandbox Build, Orkestrator 9-Agen, Memori Opt-In, Eval Suite, Approval Gate, Push FCM & Audit Keamanan (sisa uji HP fisik Task #11 & Play Store signing Task #18 di [Next Focus Backlog](docs/roadmap/NEXT-FOCUS-BACKLOG.md)) |

> **Catatan:** pemisahan di atas menjaga transparansi antara fitur aplikasi/gateway yang sudah aktif dan komponen server/worker produksi yang masih menjadi fokus sprint berikutnya.

## Struktur repository

<pre>
.
├── VERSIONING.md                # Standar permanen versionName, versionCode, tag Git & changelog
├── app/                         # Android Capacitor shell, resources & Gradle build (API 37)
├── prototype/
│   └── phase-1-web/              # Unified Web, PWA & Capacitor source of truth
├── assets/
│   ├── brand/                    # Approved brand assets
│   └── source/                   # Original asset packages
├── docs/
│   ├── architecture/             # Architecture and security
│   ├── decisions/                # Architecture decisions
│   ├── phase-1/                  # Phase 1 reviews and handoffs
│   ├── product/                  # Product vision and UX map
│   ├── roadmap/                  # Milestones and backlog
│   └── workflows/                # Workflow specifications
└── .github/
    └── workflows/                # CI automation
</pre>

## Pembaruan Terbaru v0.11.43-beta (Build 76)
- **Fix Migrasi SQL Supabase (`004_shared_conversations.sql`)**: Mengganti keyword invalid `nullable` menjadi `null` agar bebas PostgreSQL `ERROR 42601` (audit `001_init.sql` & `002_prompt_templates.sql` bersih).
- **Feedback Inline Menyeluruh (Tanpa Global Toast)**: Mengganti seluruh panggilan silent no-op `showToast()` di `NgobrolView`, `SettingsViews`, `VoiceView`, `MediaEditorModal`, `MediaLightboxViewer`, `StudioView`, `ImagesHubView`, `VideosHubView`, `AppShell`, `VoiceSettingsSheet`, `PhotoPickerModal`, dan `HistoryLibraryView` dengan indikator inline ringan (badge *Tersalin*, status lokal di modal/form/composer/header).
- **Status Akun Google (`Tambahkan akun`)**: Menambahkan badge inline **Segera hadir** dan bottom sheet informatif tentang status Login Google & penyimpanan lokal.
- **Pipeline Gambar & Status Video AI**: Menambahkan dukungan opsional `OMNIROUTE_IMAGE_MODEL`, penandaan jujur `animated: false` + notice pada `webp_anim` statis, serta pengecekan `videoProviderConfigured` lewat `/health` di `VideosHubView`.
- **Ketahanan Cold Start Render & Backtest CI**: Menambahkan retry otomatis 1× pada HTTP `502`/`503` di `bffClient.ts` dengan banner inline *"Server sedang bangun dari mode hemat daya, mencoba ulang..."*, serta warm-up & retry transient di `backtest-bot.yml` / `runBacktest.ts`.

## Pembaruan Terbaru v0.11.42-beta (Build 75)

- **Kunci Verbatim Reformat Multi-Turn, Riwayat Penuh & Perbaikan Halaman Publik `/s/:shareId` (`server/reasoningEngine.ts`, `server/orchestrator.ts`, `server/omnirouteClient.ts`, `server/bffRouter.ts`, `server.ts`, `server/shareService.ts`, `AppContext.tsx`, `studioContext.ts`):**
  - Mengenali perintah santai/typo Indonesia (*copad*, *copas*, *format ulang*, *buat dalam markdown*, *ubah ke markdown*, *salin ulang*, *versi markdown*) sebagai tugas reformat atas jawaban asisten terakhir, dengan aturan penguncian verbatim agar urutan, label asli (*Versi 1/2/3*), isi caption, dan hashtag tidak berubah tanpa diminta.
  - Menggabungkan hasil reformat Markdown/siap salin ke dalam satu blok kode Markdown utuh sehingga mudah disalin sekali klik, serta mengunci kode/fitur lama **NawakStudio** pada revisi lanjutan agar halaman tidak diganti total.
  - Memperluas konteks percakapan multi-turn menjadi 10–14 turn (Ngobrol `12` turn di klien, Studio `14` turn, serta server menyimpan hingga `24.000` karakter untuk jawaban asisten terakhir agar reformat/revisi tidak kehilangan konteks).
  - Membersihkan teks meta Open Graph (`og:title`, `og:description`, `twitter:title`, `twitter:description`, `meta description`) pada halaman publik `/s/:shareId` dari sintaks Markdown/URL panjang dengan `plainTextSnippet()` dan escaping aman, serta merapikan tombol ringkas **`Salin`** (dengan umpan balik **`Tersalin`**) pada setiap kartu kode di tab *Obrolan* dan *Berkas Proyek*.

## Pembaruan Terbaru v0.11.41-beta (Build 74)

- **Sistem Share Link Publik Read-Only Bergaya ChatGPT & Gemini (`004_shared_conversations.sql`, `server/shareService.ts`, `server/store.ts`, `server/bffRouter.ts`, `server.ts`, `ShareLinkSheet.tsx`, `NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `StudioView.tsx`, `bffClient.ts`, `nativeBridge.ts`):**
  - Menambahkan tabel Supabase `shared_conversations` (dengan fallback in-memory otomatis jika migrasi belum dijalankan), endpoint REST `POST /api/bff/v1/shares`, `GET /api/bff/v1/shares/:shareId`, dan `DELETE /api/bff/v1/shares/:shareId`, serta halaman publik read-only `GET /s/:shareId` dan pratinjau sandbox terisolasi `GET /s/:shareId/preview` berdesain OLED `#000000` / `#1e1f20` dengan Open Graph meta, tombol *Salin Tautan*, *Coba di NawakAi*, Markdown + salin kode, serta tab *Obrolan* / *Berkas Proyek* / *Preview* khusus NawakStudio.
  - Menyaring otomatis berkas sensitif (`.env`, keystore, kredensial, path traversal `..`) dan meredaksi token/kunci/email/nomor telepon sebelum snapshot disimpan; melindungi halaman publik dengan escaping teks penuh dan kebijakan CSP nonce per permintaan serta menonaktifkan tautan hanya bagi pemilik atau pemegang token pencabutan yang valid.
  - Mengganti total keluaran mentah `nawakai://handoff` + JSON di **NawakNgobrol** dan **NawakStudio** dengan modal `ShareLinkSheet` (dukungan tombol `×` & LIFO swipe-back, tanpa Global Toast, salin transkrip rapi saat offline/gagal).
  - **Penting (Migrasi Supabase):** Jalankan berkas `server/db/migrations/004_shared_conversations.sql` di **Supabase SQL Editor** agar tautan bagikan tersimpan permanen lintas restart server.

## Pembaruan Terbaru v0.11.40-beta (Build 73)

- **Redesign Tentang NawakAi, Notifikasi Update Android & Perbaikan Navigasi LIFO (`SettingsViews.tsx`, `NawakSystemPlugin.kt`, `nativeBridge.ts`, `AppContext.tsx`, `AppShell.tsx`, `StudioWorkspaceView.tsx`, `StudioView.tsx`, `index.css`):** Meredesain halaman **Tentang NawakAi** bergaya bersih tanpa daftar kartu *Fitur Unggulan NawakAi* (deskripsi terpusat, kartu info ringkas 3 baris `Version` / `Application ID: com.nawakai.fsw` / `Owner: itsmeferry`, kartu **App Updates** lengkap dengan checklist *Apa yang Baru* & tombol penuh), mengirim notifikasi Android OS tray saat update terdeteksi plus progres unduhan APK real-time `0%–100%` di notification bar (`CHANNEL_APP_UPDATES`), menghapus garis pemisah antar item di kartu Pengaturan & Profil dengan sudut membulat lembut, menjaga header **Pengaturan** tetap simetris di tengah, mengubah searchbar **Cari pengaturan** menjadi statis di dalam alur scroll, memindahkan proyek Studio yang disematkan ke bagian **Disematkan** tanpa duplikasi, menghapus popup toast global, serta mengaudit **LIFO swipe-back / tombol Back** di seluruh modal, sheet, drawer, dan preview.

## Pembaruan Terbaru v0.11.39-beta (Build 72)

- **Fix Routing Menu Image, 8 `@style` Tag & Payload Backend (`AppContext.tsx`, `omnirouteService.ts`, `mediaIntent.ts`, `server/imagePipeline.ts`, `ImagesHubView.tsx`, `bffClient.ts`):** Mempertahankan seluruh 8 `@style` tag (termasuk tag bertanda hubung) saat pengiriman pesan dan klasifikasi `edit_image`, meneruskan `conversationId` ke endpoint `/images/generate` dan `/images/edit`, merapikan kartu **Bebas** agar tetap menyertakan prompt terstruktur + badge bila gaya dipilih, memperbarui label jujur **`Efek Gerak (PNG)`**, menghapus `width`/`height` pada payload `/images/generations` OmniRoute, menambahkan retry minimal `num_steps: 4` tanpa `width`/`height` pada HTTP 400 Cloudflare `flux-1-schnell` lengkap dengan logging aman, serta memperbaiki pesan fallback `HTTP_404` berbahasa Indonesia.

## Pembaruan Terbaru v0.11.38-beta (Build 71)

- **Fix Babel 8 Deprecated Options & Stub HTML Override (`reactPreviewRunner.ts`, `StudioPreviewStage.tsx`, `StudioWorkspaceView.tsx`):** Menghapus opsi `allExtensions`/`isTSX` yang sudah dihapus di Babel 8, menambahkan deteksi `isStubPlaceholderHtml()` agar file stub `index.html` awal tidak lagi menimpa kode React/TSX terbaru, memindai berkas dari terbaru ke terlama (`reversed`), serta memprioritaskan `activeFilePath` yang valid pada Studio Preview.

## Pembaruan Terbaru v0.11.37-beta (Build 70)

- **Fix Studio Preview TSX-in-`.html` (`reactPreviewRunner.ts`, `StudioPreviewStage.tsx`):** Kode React/TSX (`import React`, `interface`, generic `useState<...>`, `export default function`) yang tersimpan di dalam file `.html` kini selalu dideteksi dan dikompilasi lewat Babel TSX (`allExtensions: true, isTSX: true`), lengkap dengan indikator muat `"Memuat pratinjau React..."`, kartu error kontras tinggi, latar aman `#ffffff` / `bg-white` pada `<iframe>` (tanpa menimpa tema gelap aplikasi), serta pembungkus Tailwind CDN untuk fragmen HTML biasa.

## Pembaruan Terbaru v0.11.36-beta (Build 69)

- **Live React JSX/TSX Preview Runner (`reactPreviewRunner.ts`, `StudioPreviewStage.tsx`, `StudioWorkspaceView.tsx`):** Kode React `.jsx`/`.tsx` kini langsung dieksekusi hidup dan interaktif di dalam sandboxed `<iframe>` lengkap dengan Tailwind CDN, React 18 UMD, `@babel/standalone`, shim `lucide-react`, dan `ErrorBoundary` jujur tanpa jatuh ke kartu mockup palsu `KOMPONEN AKTIF`.

## Pembaruan Terbaru v0.11.35-beta (Build 68)

- **Edit Inkremental & Histori Multi-Turn (`orchestrator.ts`, `StudioWorkspaceView.tsx`, `AppContext.tsx`):** Setiap revisi Studio dan lanjutan Obrolan kini membawa hingga 14 turn histori serta kode aktif terkunci (`activeProjectContext.existingCode`) dengan klasifikasi `CREATE_NEW` vs `MODIFY_EXISTING` sehingga brand, warna, menu, harga, dan fitur lama tidak pernah tertimpa template generik.
- **Undo Revisi Berkas Studio:** Backup otomatis sebelum menimpa file proyek lengkap dengan tombol **`Urungkan revisi terakhir`**.
- **Preview Studio Full-Screen Bersih:** Menyembunyikan tombol Hamburger (`≡`) dan Folder/Menu (`📁 ⋮`) khusus saat mode `Preview` aktif agar area pratinjau edge-to-edge OLED `#000000` lebih lega sambil mempertahankan `Chat | Preview`, device dock, dan `Predictive Back`.

## Pembaruan Terbaru v0.11.34-beta (Build 67)

- **Fix Scroll Vertikal Code Block & Tabel Markdown:** `<pre>` dan tabel markdown memakai `touch-action: pan-x pan-y` serta `overscroll-behavior-y: auto` agar gulir vertikal chat utama lancar di Android WebView.
- **Riwayat `Obrolan | Studio` & Menu Long-Press `Studio` di Drawer:** Tab segmented dinamis `Obrolan | Studio` di `Riwayat` lengkap dengan pencarian, multi-select, hapus, dan 5 aksi long-press (`Sematkan`, `Ganti nama`, `Tambahkan ke project`, `Arsipkan`, `Hapus`) pada proyek Studio di App Drawer.
- **Header App Drawer Presisi + Dynamic Blur Scrim:** Sejajar dengan avatar profil `F` di `HomeView` lengkap dengan gradasi blur halus tanpa garis kotak kaku.
- **Audit & Fix Pipeline Media (`imagePipeline.ts`, `videoPipeline.ts`, `mediaIntent.ts`):** Klasifikasi 4 intent (`generate`, `reframe_aspect_ratio`, `edit_image`, `generate_video`), dimensi rasio pixel real, preservasi subjek asli saat ubah rasio (tanpa `img2img`/`flux`), penghapusan silent fallback text-to-image saat edit gagal, serta pesan transparan jika provider video belum aktif.

## Pembaruan Terbaru v0.11.33-beta (Build 66)

- **Fix Tombol Enter Baris Baru & Auto-Resize Komposer (`composerKeyHandler.ts`, `android17Stabilization.ts`, `NgobrolView.tsx`, `ImagesHubView.tsx`, `VideosHubView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`):** Memasang `enterKeyHint="enter"`, proteksi IME `isComposing`/`229`, dan pembedaan perangkat sentuh vs desktop sehingga menekan **Enter** di HP selalu membuat baris baru (`↵`) sementara kirim hanya lewat tombol `↑` atau `Ctrl/Cmd+Enter`, lengkap dengan perataan `items-end` dan *auto-resize* kapsul `58px`–`148px`.
- **In-Chat OLED Hitam Murni & Gradient Scrim Anti-Bleed (`nawakai-android17-m3-expressive.css`, `NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `GeminiRichContent.tsx`):** Menghadirkan latar in-chat `#000000` pada mode gelap, *gradient scrim* lembut di balik header atas dan komposer bawah saat obrolan aktif agar kode dan teks tidak bertabrakan, serta penyempurnaan blok kode dan tipografi berlatar OLED tanpa efek blur di dalam daftar gulir.

## Pembaruan Terbaru v0.11.30-beta (Build 63)

- **Chatbox Transparan Seragam & Frosted Blur (`nawakai-android17-m3-expressive.css`, `index.css`, `NgobrolView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`, `ImagesHubView.tsx`, `VideosHubView.tsx`):** Mengembalikan komposer mengambang transparan tanpa kotak latar belakang di seluruh mode (*idle*, *in-chat*, maupun **Studio**), lengkap dengan *bottom clearance* gulir agar seluruh kartu dan pesan terbaca rapi di atas *keyboard*.
- **Pill Preview Auto-Hide & Anti-Tumpuk (`StudioWorkspaceView.tsx`):** Chip `Siap dicoba · Ketuk Preview` kini muncul setelah Studio selesai membangun lalu *auto-hide* setelah 4,5 detik tanpa tertindih tombol `↓`, pill `Chat | Preview` hanya tampil saat masuk ke mode **Preview**, dan tombol **Preview** tersedia di kapsul header kanan atas.
- **Gestur Swipe App Drawer (`AppShell.tsx`, `android17Stabilization.ts`, `VideosHubView.tsx`):** Memperbaiki gestur *swipe* untuk membuka *App Drawer* di seluruh halaman aplikasi sambil menjaga proteksi *carousel*, tab horizontal, dan tepi kanan *Predictive Back* Android 17.

## Pembaruan Terbaru v0.11.29-beta (Build 62)

- **Penambatan Chatbox Bawah & Stabilitas Keyboard Global (`MainActivity.kt`, `capacitor.config.ts`, `useAndroid17System.ts`, `App.tsx`, `AppShell.tsx`, `NgobrolView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`, `SettingsViews.tsx`):** Memastikan wrapper root mengisi penuh tinggi viewport (`h-full`) dan `.nawak-composer-dock` tersusun *in-flow* agar chatbox selalu tertambat rapi di dasar layar saat *idle* (tanpa area kosong bawah), mengembalikan fungsionalitas `SystemBars` IME resize tanpa menimpa listener `decorView`, menyingkirkan sementara pill `[Ngobrol | Studio]` saat mengetik, serta menggulirkan *suggestion pills* ke posisi aman tepat di atas chatbox dan keyboard.
- **Sinkronisasi Swipe Kategori Koleksi Desain & Video (`creativeTemplates.ts`, `ImagesHubView.tsx`, `VideosHubView.tsx`):** Menggabungkan karusel template **Images** ke lintasan berurutan per kategori dan menambahkan gestur swipe lintas kategori di **Videos** sehingga geser kanan/kiri otomatis berpindah kategori dan menggulirkan menu kategori di bagian atas secara sinkron.

## Pembaruan Terbaru v0.11.28-beta (Build 61)

- **Splash Screen Final Pure CSS GPU Bundle (`src/styles/nawak-splash.css`, `SplashBoot.tsx`, `android17Stabilization.ts`):** Menerapkan bundle resmi 4.4 detik (**zero `requestAnimationFrame`**, **zero video**) dengan kurva zoom-out eksponensial 12 titik dari kontainer penuh `--nawak-mascot-hd: min(272vw, 145dvh)`, `opacity: 1` sejak Frame 0, glow `opacity`-only, *loading bar* tipis `2.5px`, penghapusan animasi splash lama, dukungan penuh `reducedMotion`, serta isolasi cold-boot & tema `#000000` native tanpa flash ikon abu-abu.

## Pembaruan Terbaru v0.11.27-beta (Build 60)

- **Splash Screen Zero-Lag Pure CSS GPU Compositor (`SplashBoot.tsx`, `nawakai-android17-m3-expressive.css`, `android17Stabilization.ts`):** Menghapus seluruh animasi lirik kanan/kiri dan loop JS `requestAnimationFrame`; seluruh urutan `3.2 detik` (**kedip 2× crisp → zoom-out & geser kiri → glow indigo-cyan `opacity`-only → wordmark `NawakAi` → loading bar putih tipis `2.5px` → fade-out `240ms`**) dijalankan lewat pure CSS `@keyframes` di GPU Compositor Thread dengan teknik *anti-lag scale-down* (merender maskot penuh tajam lalu mengecilkan skala ke ukuran logo akhir, bukan memperbesar kotak kecil).
- **Isolasi Cold Boot (`App.tsx`):** Menunda *mounting* `<AppShell>`, `<HomeView>`, dan `<OnboardingFlow>` sampai `splashDone === true` agar cold boot WebView Android bebas perebutan main-thread serta mencegah *ghosting* teks splash di atas kartu beranda.

## Pembaruan Terbaru v0.11.26-beta (Build 59)

- **Splash Screen GPU 3-Layer & Eliminasi Double Splash (`SplashBoot.tsx`, `MainActivity.kt`, `styles.xml`, `AppContext.tsx`):** Menjaga sudut luar mata tetap utuh pada layar mobile portrait (`computeSplashLayoutMetrics`), memberi jarak aman *loading bar* putih tipis `2.5px` di atas *navigation bar* (`>= 68px`), menunda warmup IDB/jaringan berat hingga splash selesai, serta menghilangkan ikon splash abu-abu bawaan Android 12+ via `splash_empty_icon.xml` dan `onExitAnimationListener`.
- **Keyboard `@capacitor/keyboard` & Chatbox Anti-Loncat (`useAndroid17System.ts`, `nawakai-android17-m3-expressive.css`, `AppShell.tsx`, `MediaEditorModal.tsx`, `VoiceView.tsx`):** Menyelaraskan `@capacitor/keyboard` + `rAF` `visualViewport` via `computeEffectiveKeyboardInset` (tanpa re-render React per-frame dan tanpa *double-jump* `adjustResize`), dukungan `--kb-inset` di Global Search/Media Editor/Voice, serta penutupan keyboard otomatis saat menekan Back.
- **Swipe Drawer Edge-Only, Hub Media & Stabilitas 120Hz (`AppShell.tsx`, `ImagesHubView.tsx`, `VideosHubView.tsx`, `PhotoPickerModal.tsx`, `MediaLightboxViewer.tsx`, `HistoryLibraryView.tsx`, `ErrorBoundary.tsx`):** Membatasi gestur buka drawer strictly ke tepi kiri (`<= 28px`), menghapus `layoutId` pill & animasi mount Bento berulang, mempertahankan lampiran/draf lintas tab, menambahkan gestur *swipe* **Foto ↔ Koleksi** & *swipe-to-dismiss* Lightbox, menghapus `backdrop-blur-md` dari item grid berulang di Pustaka, serta membungkus rute aplikasi dengan `ErrorBoundary`.

## Pembaruan Terbaru v0.11.25-beta (Build 58)

- **Alur Media Seamless Hub → Thread Chat (`ImagesHubView.tsx`, `VideosHubView.tsx`, `NgobrolView.tsx`, `AppContext.tsx`):** Pengiriman prompt dari menu **Images** dan **Videos** kini langsung membuka thread **NawakNgobrol** lengkap dengan *user bubble* berisi *thumbnail* foto referensi + *badge* template gaya (`Ubah gaya foto dengan @wrappedup`), kartu *shimmer* GPU progresif, serta pill aksi **`Buat Animasi / Klip`** dan **`Edit`** di bawah hasil gambar.
- **Prompt Chip Terstruktur & Pemilih Foto 2-Tab (`creativeTemplates.ts`, `PhotoPickerModal.tsx`):** Menghadirkan kapsul komposer bebas-border dengan tombol `+` terpisah, pill mode dapat ditutup (`[Gambar ×]` / `[Video ×]`), *inline token* `[subjek ▾]` dan `[@gaya ▾]` yang memicu lembaran pilihan, serta modal pemilih foto 2 tab (**Foto** & **Koleksi**) lengkap dengan pratinjau.
- **Editor Gambar Interaktif & Penampil Media (`MediaEditorModal.tsx`, `MediaLightboxViewer.tsx`, `imageEncoding.ts`, `server/bffRouter.ts`):** Menambahkan editor gambar layar penuh berlatar warna dominan dengan 4 tab (**Deskripsikan**, **Ubah gaya**, **Pilih** koordinat *tap-to-pin*, **Ubah ukuran** `16:9`–`9:16`), riwayat *Undo/Redo*, sinkronisasi otomatis ke **Pustaka** & thread aktif, kartu overlay 2-tombol (**⬇** & **⋮**), **MediaLightboxViewer** 3 aksi (**Bagikan · Salin · Simpan**), serta kartu *fallback* sutradara video (`9:16 / 60fps`) saat penyedia render belum aktif.
- **Splash Screen GPU 3-Layer Final (`SplashBoot.tsx`, `public/splash/`):** Mengkonsolidasikan koreografi 3 layer `<img>` GPU murni dengan pembesaran mulus dan transisi *fade* bersih.

## Pembaruan Terbaru v0.11.24-beta (Build 57)

- **Splash Screen Zero-Lag 60/120Hz & Anti-Overlap (`SplashBoot.tsx`):** Mengganti redraw `<canvas width="1129" height="1080">` dan zoom `14.5x` yang berat pada GPU tile cache Android WebView dengan komposisi **layer GPU `<img>` terpisah** yang di-preload + `decode()` tuntas sebelum frame 0 dan zoom awal dibatasi maks. `4.5x`. Urutan gerakan mata kini persis & terbaca jelas: **kanan (`0.00–0.65s`) → kiri (`0.65–1.45s`) → tengah (`1.45–1.85s`) → baru kedip 2× (`1880ms`, jeda `180ms`, `2260ms`) → zoom-out & glow (`2.60–3.30s`) → maskot geser kiri dulu baru teks `NawakAi` tampil penuh tanpa tabrakan `"awakAi"` (`3.20–3.70s`) → loading bar `2.5px` `0%→100%` (`3.65–4.70s`) → fade-out `350ms`**.
- **Full-Screen Sejati & Tema Native `#000000` (`SplashBoot.tsx`, `values/styles.xml`, `values-night/styles.xml`, `values-v31/styles.xml`, `nawakai_v4_palette.xml`):** Menerapkan `fixed inset-0 w-screen h-[100dvh] bg-[#000000] z-[9999]` di web serta menyamakan `windowBackground` & `windowSplashScreenBackground` ke `#000000` (termasuk `values-night` dan `values-v31` serta `windowLayoutInDisplayCutoutMode=shortEdges`) agar transisi cold-start Android 17 benar-benar seamless tanpa kotak abu-abu gelap.

## Pembaruan Terbaru v0.11.23-beta (Build 56)

- **Android 17 HD Splash Screen Bundle Zero-Lag 60/120Hz (`SplashBoot.tsx`, `public/splash/`, `App.tsx`, `index.html`):** Mengintegrasikan paket splash HD Android 17 (`mascot_eyeless_ultra_hd.png`, `eye_patch_open.png`, `eye_patch_closed.png`, `eye_contours.json`, plus `splash.css` & `splash.js`) dengan urutan koreografi **4,6 detik**: gerak mata **kanan → kiri → tengah** disertai **2× kedipan natural** (~460 ms & ~1480 ms), *zoom-out* kinetik + *ambient glow*, kemunculan *wordmark* **`NawakAi`** berfont **`Plus Jakarta Sans`** (`700`, `letter-spacing: -0.032em`), dan **loading bar putih tipis `2.5px`** di area aman bawah yang terisi mulus `0% → 100%` via GPU `transform: scaleX(...) translateZ(0)`.
- **Optimasi Performa & Transisi Bebas Kilat Putih (`SplashBoot.tsx`, `App.tsx`, `vite.config.ts`):** Menambahkan *async pre-decode* `createImageBitmap`, *cache* ukuran layout di luar loop `requestAnimationFrame` (nol reflow per-frame), buffer kontur pra-alokasi, `canvas.getContext('2d', { alpha: true, desynchronized: true })`, `contain: layout style paint`, *skip-redraw* saat mata diam, dukungan `prefers-reduced-motion`, preload aset di `index.html`, Workbox precache JSON/PNG, dan *overlay fade-out* `350ms` langsung di atas layar aplikasi utama agar bebas kilat putih.
- **Sinkronisasi Versi & Token Tema (`tokens.ts`, `intentRouter.ts`, `package.json`, `app/build.gradle.kts`):** Menyelaraskan `v0.11.23-beta` (`Build 56`) serta mengekspor konstanta versi rilis di `src/theme/tokens.ts`.

## Pembaruan Terbaru v0.11.22-beta (Build 55)

- **3 Menu Kreasi di App Drawer (Images, Videos, Audio Live) (`AppShell.tsx`, `ImagesHubView.tsx`, `VideosHubView.tsx`, `VoiceView.tsx`, `VoiceSettingsSheet.tsx`):** Menambahkan grup **Kreasi** di bagian atas App Drawer lengkap dengan transisi Material 3 Expressive *Fade-Through* (`260ms`), penyimpanan *draft* lintas menu yang persisten, serta tata letak adaptif (`< 600px` overlay drawer, `>= 840px` persistent rail & bento grid 3–4 kolom).
- **Menu Images & Videos Expressive (`ImagesHubView.tsx`, `VideosHubView.tsx`, `server/imagePipeline.ts`, `server/bffRouter.ts`):** Menghadirkan carousel snap horizontal dengan latar ambient halus, chip template interaktif `[tambahkan foto]` / `[@gaya]`, pilihan rasio aspek (`1:1`, `9:16`, `3:4`, `4:3`, `16:9`) dan format (`Gambar PNG/WebP`, `Animasi WebP`, `Video MP4`, `Klip HD WebP`), bento grid video asimetris, *prompt* terstruktur siap salin bila penyedia video belum dikonfigurasi, dan simpan otomatis ke **Pustaka**.
- **Peningkatan Audio · Live & Laci Pengaturan Kanan (`VoiceView.tsx`, `VoiceSettingsSheet.tsx`, `voiceStreamEngine.ts`, `nativeBridge.ts`):** Menambahkan *idle hero* `Call Live` & `Stream Camera`, status *connecting* → `Stream aktif` dengan *timer* sesi `mm:ss`, pemutar audio sebaris pada tiap balasan transkrip lengkap dengan menu aksi, laci pengaturan geser kanan (**Model Engine**, **System Instructions**, **Thinking Level**, **Device TTS Voice Picker**, serta toggle **Function Calling / Auto Response / Web Grounding**), dan komposer bawah persisten.

## Pembaruan Terbaru v0.11.21-beta (Build 54)
- **Bahasa Walikan Malangan & Bahasa Daerah Nusantara (`server/reasoningEngine.ts`, `server/promptEngine.ts`, `server/orchestrator.ts`, `intentRouter.ts`, `workflowRouter.ts`, `demoData.ts`):** Pemahaman & normalisasi otomatis untuk Bahasa Walikan Malangan (`nawak`, `sam`, `kera`, `ngalam`, `ayas`, `umak`, `kadit`, `utab`, `kane`, `ipok`, `nakam`, `olib`, `halokes`, `helom`, `utub`), Jawa sehari-hari (`gawekno`, `golekno`, `ringkesno`, `sinau`, `dino`, `piye`), Sunda (`nyieunkeun`, `pangneangankeun`), dan Betawi/gaul (`bikinin`, `cariin`), lengkap dengan kartu **Bahasa Daerah & Walikan** di **Skills**.
- **NawakAi Automated Backtest Bot (`server/evalSuite.ts`, `server/scripts/runBacktest.ts`, `.github/workflows/backtest-bot.yml`):** Bot uji otomatis harian (`08:00 WIB`) & CLI `npm run backtest` untuk memvalidasi `/health`, `/reasoning/plan` (`source != heuristic`), `/orchestrator/run` (`routeSource != local-safe`, bebas kebocoran *env*), variasi typo/Walikan/daerah/`@` skills, dan maks 1 gambar `@BuatGambar` PNG, lengkap dengan laporan Markdown `docs/reports/backtest-latest.md`, `$GITHUB_STEP_SUMMARY`, artefak 30 hari, serta notifikasi Telegram opsional.

## Pembaruan Terbaru v0.11.20-beta (Build 53)
- **Koneksi LLM Server, Reasoning Anti-Typo & Audit `prompts.chat` (`server/config.ts`, `server/omnirouteClient.ts`, `server/reasoningEngine.ts`, `server/orchestrator.ts`, `server.ts`):** Dukungan `GEMINI_MODEL` (default `gemini-2.5-flash`) dengan fallback berurutan ke model Flash aktif, timeout gateway `4,5 detik` + log HTTP ter-sanitasi, normalisasi typo Indonesia & *toolPrompt* bahasa Inggris untuk gambar/video oleh *reasoning planner*, audit `template_slug`, serta status koneksi jujur + tombol **Coba lagi** (tanpa balasan template palsu).
- **Stabilitas Fokus Pill Saran & Keyboard (`DynamicSuggestionPills.tsx`, `NgobrolView.tsx`, `StudioView.tsx`):** Menahan fokus textarea melalui `onMouseDown preventDefault`, fokus tunggal dalam satu `requestAnimationFrame` dengan kursor di akhir teks, dan tidak memaksa keyboard terbuka lagi bila user menutupnya manual.
- **Menu Tekan Lama "Salin" & "Edit" Gelembung Pengguna (`NgobrolView.tsx`, `AppContext.tsx`):** Gestur tekan lama ~`420ms` memunculkan pill gelap ala Gemini berisi aksi **Salin** dan **Edit** (banner *"Mengedit pesan"* + **Batal** yang mengedit giliran dan meregenerasi jawaban AI).

## Pembaruan Terbaru v0.11.19-beta (Build 52)
- **Stabilitas Keyboard, Komposer Gemini & 7 `@` Skill Pills (`useAndroid17System.ts`, `NgobrolView.tsx`, `StudioView.tsx`, `SkillMentionPopover.tsx`, `AppContext.tsx`):** Eliminasi efek loncat ganda keyboard di Android `adjustResize`, penguncian tinggi/radius kapsul borderless frosted dengan tombol `+` terpusat vertikal, konversi langsung 7 `@skill` menjadi pill, serta auto-title obrolan bersih.
- **Reasoning Engine 5-Layer, NawakClone 11-Tahap & Auto-Save Pustaka (`server/reasoningEngine.ts`, `server/promptEngine.ts`, `server/orchestrator.ts`, `HistoryLibraryView.tsx`):** Routing intent cerdas, pemilihan template otomatis, scrubber istilah internal, sinkronisasi otomatis gambar/video/dokumen/proyek Studio ke Pustaka, serta mode NawakClone nyata.
- **Kamera Live Layar Penuh, Unduh Native APK & Splash ~1.9s (`CameraCaptureModal.tsx`, `NawakSystemPlugin.kt`, `downloadArtifact.ts`, `SplashBoot.tsx`):** Kamera fullscreen dengan kontrol flash & switch kamera, penyimpanan artefak/media langsung ke `Downloads/NawakAi` tanpa pindah ke browser luar, lightbox borderless blurred, dan animasi splash lebih gesit.

## Pembaruan Terbaru v0.11.18-beta (Build 51)
- **Fix Gambar Pecah / 404 `FILE_NOT_FOUND` & URL Absolut Media (`server/store.ts`, `server/storage.ts`, `server/imagePipeline.ts`, `server/bffRouter.ts`):** Menyinkronkan fallback metadata/blob untuk `anon-preview` dan Supabase Storage, menambahkan URL absolut tervalidasi, serta `previewDataUrl` instan untuk rendering bebas-pecah di APK.
- **Resolusi URL Gambar/Video di APK (`bffClient.ts`, `omnirouteService.ts`, `NgobrolView.tsx`, `AppShell.tsx`):** Helper `resolveBffMediaUrl` memprefikskan host BFF pada seluruh pratinjau gambar, pemutar video, lightbox, Pustaka, dan unduhan.
- **Pill Bersih `@BuatGambar` & `@BuatVideo` (`NgobrolView.tsx`, `AppContext.tsx`):** Mengetik atau memilih `@BuatGambar` / `@BuatVideo` langsung mengaktifkan pill chip di dalam komposer tanpa duplikasi teks maupun teks `@BuatGambar` di riwayat obrolan.

## Pembaruan Terbaru v0.11.17-beta (Build 50)

- **Persistent History & Progressive Step-by-Step Thinking (`NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `AppContext.tsx`):** Percakapan dan proyek Studio lama dimuat ulang instan tanpa memicu generasi ulang otomatis, sementara proses berpikir aktif menampilkan langkah satu per satu secara progresif ala Gemini.
- **Pembuatan Gambar Gratis & Pembuatan Video End-to-End (`server/imagePipeline.ts`, `server/videoPipeline.ts`, `bffRouter.ts`):** Mendukung generate & edit gambar melalui env server Cloudflare Workers AI (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_IMAGE_MODEL`) tanpa placeholder SVG palsu, serta pembuatan video AI asinkron via env server (`VIDEO_API_BASE_URL`, `VIDEO_API_KEY`, `VIDEO_MODEL`, `DAILY_VIDEO_QUOTA`).
- **Kelola Profil & Smart App Drawer (`SettingsViews.tsx`, `AppShell.tsx`):** Sub-layar **Kelola Profil & Nama** terdedikasi dan daftar riwayat App Drawer bersih tanpa entri *"Obrolan Baru"* kosong.

## Pembaruan Terbaru v0.11.16-beta (Build 49)

- **Fix Keyboard Double-Offset Jump Android (`useAndroid17System.ts`, `nawakai-android17-m3-expressive.css`):** Menggunakan pelacakan `maxInnerHeight` saat layar belum ter-resize OS (`alreadyResizedByOs = maxInnerHeight - window.innerHeight > 120`) untuk mencegah komposer melompat ganda ke tengah layar ketika `adjustResize` Android aktif, sekaligus menghapus transisi `padding-bottom` yang memicu lonjakan saat mengetik.
- **Header & Menu `⋮` Studio Diselaraskan dengan Ngobrol (`StudioView.tsx`):** Mengadopsi *Floating Transparent Frosted Header* dengan gradasi atas halus, tombol `Menu` mengambang, kapsul `[NawakVoice | ⋮]`, *top clearance* aman agar judul *"Mau bangun apa hari ini?"* tidak terpotong, serta menu dropdown Studio bergaya ChatGPT (`Project baru`, `Lanjutkan di Ngobrol`, `Lanjutkan di Perangkat Lain`, dan `Arsip / Riwayat Project`).
- **Carousel Pill Saran dengan Edge-Fade Gradient (`DynamicSuggestionPills.tsx`):** Menambahkan `mask-image` gradasi transparan kiri/kanan adaptif sesuai arah gulir serta tombol panah `<` dan `>` *frosted glass* membulat.

## Pembaruan Terbaru v0.11.15-beta (Build 48)

- **Chatbox Anti-Tertutup Keyboard Android (`useAndroid17System.ts`, `nawakai-android17-m3-expressive.css`):** Deteksi IME *edge-to-edge* terpadu (`visualViewport` + `WindowInsetsCompat` bridge) mengangkat komposer dan memberi ruang gulir aman di **NawakNgobrol**, **NawakStudio**, dan **Studio Workspace** tanpa *double-offsetting*.
- **Header Mengambang Transparan di Pengaturan & Profil (`SettingsViews.tsx`, `AppShell.tsx`):** Seluruh layar **Pengaturan**, sub-menu (**Personalisasi & Tema**, **Notifikasi**, **Suara & Audio**, **Tentang**, dll.), dan **Profil** kini memakai *Floating Transparent Frosted Header* dengan gradasi atas serta *top clearance* yang rapi agar kartu tidak pernah terpotong.

## Pembaruan Terbaru v0.11.14-beta (Build 47)

- **Header Mengambang Transparan Sub-Halaman (`AppShell.tsx`)**: Menyatukan header **Keahlian**, **Tugas & Agen**, **Pustaka**, dan **Riwayat** dengan gaya *Floating Transparent Frosted Header* berikut ruang atas adaptif agar subjudul tidak terpotong.
- **Modal "Tambah Skill Baru" + `@mention` (`SkillsView.tsx`, `SkillMentionPopover.tsx`, `AppContext.tsx`)**: Tombol `+ Baru` di halaman **Keahlian** kini membuka modal Material 3 Expressive untuk menambah skill kustom (nama, `@handle` otomatis, kategori, deskripsi, dan instruksi) yang langsung tampil di katalog dan saran `@mention`.
- **Chatbox Aksi Tunggal Tanpa Duplikasi NawakVoice (`NgobrolView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`)**: Menghapus tombol waveform NawakVoice ganda dari dalam kapsul komposer dan menggantinya dengan satu tombol dinamis `42px` (**Mikrofon** → **Kirim** → **Stop**).

## Pembaruan Terbaru v0.11.13-beta (Build 46)

- **App Drawer Ramping & Pencarian Sub-Pengaturan Granular (`AppShell.tsx`, `SettingsViews.tsx`)**: Merampingkan menu utama App Drawer menjadi `Home`, `Library`, `Skills`, `Tasks & Agents`, dan `History` dalam panel membulat `rounded-r-[28px]`, menghadirkan pencarian sub-pengaturan granular (≥ 25 item) di Pengaturan, serta memperbaiki *clipping* sentuhan kartu `rounded-[24px]` dan memperbarui layar **Tentang NawakAi**.
- **Header Mengambang Transparan & Menu `⋯` Ala ChatGPT (`NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `HomeView.tsx`)**: Mengganti header atas Ngobrol & Studio dengan tombol *frosted glass* mengambang transparan, menu overflow `⋯` ChatGPT (termasuk `Cari di chat`, `Ubah nama`, `Bagikan`, `Sematkan`, `Buka App Bubble`, `Lanjutkan di Studio`, `Arsipkan`, `Hapus`), serta header Beranda yang otomatis sembunyi saat *scroll* ke bawah.
- **Splash Screen 9:16 v2 & Silent Background OTA APK (`SplashBoot.tsx`, `AppContext.tsx`)**: Mengadopsi *timing* & skala 9:16 Splash v2 (`3.4s`), menghapus banner OTA atas di Drawer, dan mengaktifkan unduhan APK latar belakang secara senyap yang langsung membuka pemasang Android ketika siap.

## Pembaruan Terbaru v0.11.12-beta (Build 45)

- **App Drawer Polish & Global Search Layar Penuh (`AppShell.tsx`, `index.css`)**: Menambahkan *highlight* `rounded-full`, pemisah halus `1px`, bagian **Disematkan** yang dapat dilipat (maksimal 3 item + `Lihat selengkapnya`), baris obrolan tunggal super ringan, gradasi bawah yang lebih mulus, serta **Global Search Layar Penuh** dengan tab `Semua | Obrolan | Gambar | Dokumen`, `File terbaru`, dan bilah pencarian mengambang di bawah.
- **Pencarian Pengaturan Mengambang di Bawah (`SettingsViews.tsx`)**: Menambahkan bilah `Cari pengaturan` di bagian bawah layar Pengaturan dengan auto-fokus dan pencarian kata kunci lintas kategori.
- **Skala Intro Maskot 9:16 Penuh (`SplashBoot.tsx`)**: Mengubah skala pembuka maskot 3D agar mengikuti rasio dimensi *viewport* secara dinamis sehingga layar portrait 9:16 terisi penuh dan proporsional.

## Pembaruan Terbaru v0.11.11-beta (Build 44)

- **Posisi Baru Tombol Search App Drawer (`AppShell.tsx`)**: Memindahkan tombol pencarian obrolan dari header atas App Drawer ke kapsul pill ganda `[ 🔍 | ⚙️ ]` di pojok kanan bawah sejajar tombol **Obrolan**.
- **Splash Screen HD 60fps *Kinetic Snap & Tilt* (`SplashBoot.tsx`, `public/splash/assets/`)**: Menghadirkan layar pembuka baru dengan maskot 3D berkedip natural 60fps di atas kanvas HTML5, pendaran cahaya ambient, dan animasi penyingkapan kata kunci **NawakAi** saat aplikasi dibuka.

## Pembaruan Terbaru v0.11.10-beta (Build 43)

- **Redesign UI/UX Settings, Profil, Notifikasi, App Drawer & Header (`SettingsViews.tsx`, `AppShell.tsx`, `HomeView.tsx`)**: Mengelompokkan **Pengaturan** menjadi 4 bagian kartu `rounded-[24px]` dengan header kembali melingkar, merapikan **Profil** dengan Hero Card 56px + *inline rename* + 3 grup menu, menghadirkan kartu **Notifikasi Sistem HP** beserta *bottom-sheet* konfirmasi `"Pengaturan Diperbarui!"`, serta membersihkan tombol `X` di Drawer dan *toggle* tema duplikat di Beranda.
- **NawakVoice Settings Sheet & Preset Suara (`VoiceSettingsSheet.tsx`, `VoiceView.tsx`, `voiceStreamEngine.ts`)**: Menambahkan panel pengaturan suara lengkap (Gaya Bicara, Preset `Nadia`/`Arga`/`Sena`, Aktivasi Suara `Default`/`Isolation`/`Push-to-Talk`, Slider Kecepatan `0.8x–1.4x`, dan `Buka Aplikasi di Mode Suara`) di NawakVoice & Pengaturan.
- **Smart Auto-Scroll, Tombol Gulir Frosted Glass & Action Bar Gemini (`NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `StudioView.tsx`)**: Menambahkan pengunci *auto-scroll* saat membaca pesan lama, tombol gulir ke bawah *frosted glass* tanpa border `38×38px`, unifikasi Chatbox v4 di **Studio Home**, serta menyamakan bar aksi respons AI (`👍`, `👎`, `↗`, `📋`, `⋯`, `🔊`) di Ngobrol dan Studio Workspace.

## Pembaruan Terbaru v0.11.9-beta (Build 42)

- **Chatbox Composer v4 & Glass Surface Tanpa Border (`nawakai-android17-m3-expressive.css`, `index.css`, `NgobrolView.tsx`, `StudioWorkspaceView.tsx`)**: Meningkatkan kapsul komposer mengambang menjadi *frosted glass* tanpa border (`56px` idle `rounded-[28px]` → `64px` fokus `rounded-[32px]` / multiline `rounded-[26px]`) dengan lebar horizontal konstan bebas pergeseran, tombol `+` terpisah konstan `54×54px` di sisi kiri, tipografi `16px → 16.5px` rata tengah vertikal, tombol Voice/Send/Stop `44px` (orb `#232244` / `#c4d7ff` di mode gelap dengan bar suara `1.6px`), Mic `40px`, serta *radial halo* halus di dock bawah.
- **Penempatan Disclaimer Ringkas Ala Gemini (`NgobrolView.tsx`)**: Memendekkan teks disclaimer menjadi `"NawakAi dapat membuat kesalahan."` dan menempelkannya tepat di bawah baris aksi pesan AI terbaru di dalam area scroll percakapan sehingga ikut bergulir alami dan tidak menutupi chatbox.

## Pembaruan Terbaru v0.11.8-beta (Build 41)

- **Studio Preview v2 Multi-Device Stage & Floating Dock (`StudioPreviewStage.tsx`, `StudioWorkspaceView.tsx`)**: Menambahkan dock kapsul vertikal melayang di sisi kiri layar `Preview` (`56px`, frosted glass) berisi 4 pilihan perangkat (**HP** `390×844`, **Fold** 2-Pane dengan ikon SVG ponsel lipat dua panel + garis engsel tipis, **iPad** `4:3`, dan **Laptop** landscape wajib `16:10` lengkap dengan bar browser 3 titik & URL bar), tombol cepat `Kode`, serta tombol `Sembunyikan/Tampilkan Dock` untuk pratinjau penuh di HP.
- **Render Pratinjau Proyek Langsung Tanpa Kotak Kosong (`StudioPreviewStage.tsx`)**: Menggantikan placeholder nama file statis dengan panggung `iframe` responsif yang merender proyek HTML maupun menyintesis antarmuka Material 3 / 2-Pane interaktif langsung dari berkas proyek Studio sesuai proporsi perangkat aktif.
- **Studio Chat Bergaya Timeline Gemini & Bubble Lipat (`StudioWorkspaceView.tsx`)**: Mengubah panel proses berpikir di `Chat` Studio (baik saat *streaming* maupun selesai) menjadi timeline vertikal tanpa kotak pembatas dengan garis rel `1.5px`, ikon langkah aktif/tool/file yang menyatu rapi, baris klik `Files (N)`, bubble user panjang yang terlipat otomatis (`line-clamp-3`) dengan tombol `▾/▴`, serta bar aksi AI 1 baris (`Salin`, `👍`, `👎`, dan `Regenerate`).

## Pembaruan Terbaru v0.11.7-beta (Build 40)

- **Gaya Bubble & Tipografi Ala Google Gemini AI (`NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `SettingsViews.tsx`)**: Bubble user diubah menjadi kapsul pill tonal lembut rata kanan (`rounded-[22px]` 1 baris, `rounded-[20px]` multi-baris) tanpa border mencolok dengan tombol lipat `▾` rapi di kanan bawah, sementara balasan AI tampil lega tanpa kotak dengan indikator awal `Menjawab` yang menyatu halus.
- **Konten Non-Teks, Kode Header Gelap & Tabel Scroll Halus (`GeminiRichContent.tsx`, `NgobrolView.tsx`)**: Thumbnail foto pengguna tampil membulat bersih di atas bubble, lampiran dokumen/PDF menjadi *mini-card* tonal setinggi seragam, gambar AI tampil *edge-to-edge* dengan tombol perbesar & unduh di pojok, blok kode mendapat header tipis gelap berisi nama bahasa + 1 tombol `Salin`, tabel mendukung scroll horizontal halus, `NawakNgobrol` mendapat baris lipat ringkas `Tampilkan proses berpikir ▾`, dan `NawakStudio` mempertahankan kartu langkah multi-tahap.
- **Action Bar 1 Baris & Ambient Glow Streaming (`NgobrolView.tsx`, `index.css`)**: Merapikan action bar balasan AI menjadi 1 baris ikon minimalis (`👍`, `👎`, `🔄 Regenerate`, `📋 Salin`, `⋮ / Handoff PC`, dan `🔊 Speaker` di kanan) tanpa pill `Salin hasil` ganda, serta menambahkan pendaran cahaya ambient sementara GPU-only yang meredup halus setelah streaming selesai.

## Pembaruan Terbaru v0.11.6-beta (Build 39)

- **Smart Routing, Account & Profile Lokal & Konsistensi Bahasa Indonesia**: Merapikan **Akun & Profil** agar kartu profil lokal berada di paling atas, menghapus istilah teknis internal dari UI, dan mengganti label menjadi **Smart Routing & Workflow**.
- **NawakStudio BFF `agentic_full` Real-Time & Nawak Clone 11 Tahap**: Menghubungkan komposer Studio langsung ke SSE orkestrator server dengan langkah progres dinamis, ekspor `.zip` asli, pill `Chat | Preview` sejajar `NawakNgobrol`, tombol gulir `‹` `›` pada pill saran `rounded-full`, serta eksekusi nyata 11 tahap `Nawak Clone` tanpa toast tumpang-tindih.

## Pembaruan Terbaru v0.11.4-beta (Build 37)

- **Koneksi Otomatis APK ke Render BFF**: APK Android kini langsung terhubung ke `https://nawakai.onrender.com` secara bawaan tanpa perlu input server manual (opsi override di **Pengaturan → Akun** tetap tersedia).
- **Server Fleksibel & Backlog `18 / 18` Selesai**: `server.ts` mendukung layout `prototype/phase-1-web` maupun API-only mode di Render, serta seluruh Gelombang 1–6 pada `NEXT-FOCUS-BACKLOG.md` resmi ditutup (`nawak-release.jks` aktif di GitHub Secrets, distribusi via GitHub Releases + OTA & PWA).

## Pembaruan Terbaru v0.11.3-beta (Build 36)

- **Dynamic Floating Pills & Template Latar Belakang**: Menambahkan tabel `prompt_templates`, skrip sinkronisasi `sync:prompts`, endpoint `GET /api/suggestions?surface=NGOBROL|STUDIO`, pengayaan konteks senyap melalui `suggestionId`, serta baris *pill* cepat 120Hz di `NgobrolView` dan `StudioView`.

## Pembaruan Terbaru v0.11.2-beta (Build 35)

- **Dual-Mode 9 Agen di Client Router**: `intentRouter.ts` kini memetakan rute `fast_agent` dan `agentic_full` secara lokal lengkap dengan `activeAgents` dan `buildBffDispatchPayload()`, serta menampilkannya pada linimasa **Tugas & Agen** di `TasksView.tsx`.

## Pembaruan Terbaru v0.11.1-beta (Build 34)

- **Perbaikan Koneksi Server di APK Release**: Menambahkan dukungan CORS di `server.ts`, resolusi URL root server untuk fallback `/api/gemini/*`, serta input **Alamat Server NawakAi** + tombol **Simpan & Cek** di **Pengaturan → Akun** agar APK tidak lagi jatuh ke mode lokal.

## Pembaruan Terbaru v0.11.0-beta (Build 33)

- **BFF Control Plane & Supabase Produksi**: Integrasi penuh `server/` dengan Supabase (9 tabel + bucket privat `nawakai-artifacts`), autentikasi sesi JWT/refresh token, *rate limit*, *job queue* persisten, dan pipeline ekspor PDF/DOCX/XLSX/CSV, gambar, serta riset mendalam bersitasi.
- **Orkestrator 9-Agen, Privasi & Keamanan**: Penambahan orkestrator dual-mode (`fast_agent` / `agentic_full`) dengan QA Reviewer, memori jangka panjang *opt-in*, suite evaluasi otomatis, *approval gate* GitHub, layanan push FCM, audit keamanan, ekspor/hapus akun, serta pengamanan `.gitignore` untuk file `.env`.
- **Stabilitas Preview**: Menonaktifkan HMR WebSocket pada mode Express middleware (`server.ts`) agar preview bersih dari error koneksi WebSocket.

## Pembaruan Terbaru v0.10.15-beta (Build 32)

- **Perbaikan Stabilitas Keyboard Chatbox (`NgobrolView.tsx`, `StudioView.tsx`)**: Menghilangkan loop penutupan keyboard otomatis pada `visualViewport` resize/scroll di Android & WebView serta melindungi komposer dengan `data-no-drawer-swipe="true"` agar keyboard tetap terbuka stabil saat mengetik.

## Pembaruan Terbaru v0.10.14-beta (Build 31)

- **Android 17 Material 3 Expressive & Zero-Jank 120Hz (`nawakai-android17-m3-expressive.css`)**: Menghadirkan dock composer adaptif IME (`.nawak-composer-dock`), layout kolom lebar (`768px`) & Bento 4-kolom di layar besar, mode Freeform/PiP ringkas (`.nawak-hide-in-pip`), dan eliminasi total `backdrop-filter` di seluruh daftar gulir.
- **Hook Sistem Android 17 & Aksesibilitas Desktop (`useAndroid17System.ts`, `App.tsx`)**: Mendukung *Predictive Back* Capacitor ter-guard, pintasan keyboard (`Ctrl/Cmd+K`, `Ctrl/Cmd+Shift+S`, `Esc`), serta indikator live perangkat output audio (`Bluetooth`, `Wired`, `Speaker`) di **NawakVoice**.
- **6 Preset Palet Maskot & R8 Android 17 Release (`SettingsViews.tsx`, `app/proguard-nawakai-a17.pro`)**: Pemilih palet dinamis `data-nawak-palette` (`Auto System`, `ocean`, `sakura`, `emerald`, `amber`, `plasma`) di Pengaturan & Profil serta aturan ProGuard Android 17 (API 37).

## Pembaruan Terbaru v0.10.13-beta (Build 30)

- **NawakVoice Streaming TTS & Natural Barge-In (`voiceStreamEngine.ts`, `server.ts`, `VoiceView.tsx`)**: Menambahkan pemecahan kalimat streaming real-time dari OmniRoute maupun endpoint SSE `/api/gemini/stream` dengan antrean audio < 800 ms TTFA serta deteksi interupsi suara lokal (Web Audio `AnalyserNode` VAD, terisolasi non-native).
- **Orb 120Hz, 8 Ekspresi Maskot & 3 Persona (`VoiceOrb.tsx`, `VoiceView.tsx`, `SettingsViews.tsx`)**: Menghadirkan 8 ekspresi maskot vektor interaktif tanpa `backdrop-filter`, 3 persona suara (**Nawak Santai**, **Nawak Fokus**, **Nawak Malam** dengan tema malam redup), transkrip live 2–3 baris dengan salin cepat, handoff ke **Ngobrol** / **Studio**, lencana `<Mic />` di riwayat, dan **Voice-to-Action MCP Card**.
- **Kontrol Native Android 17 (`NawakVoicePlugin.kt`, `NawakVoiceTileService.kt`, `NawakSystemPlugin.kt`, `MainActivity.kt`)**: Menambahkan manajemen `AudioFocusRequest`, dukungan headset `MediaSession`, Android 17 `BubbleMetadata` + dynamic shortcut, Quick Settings Tile **Tanya Nawak** (`nawakai://voice`), serta kustomisasi `rate`/`pitch`/`volume` TTS native.

## Pembaruan Terbaru v0.10.12-beta (Build 29)

- **Settings & Pemindahan APK Updater**: Memindahkan kartu versi, status Native APK/PWA, dan tombol **Periksa update** ke submenu **Tentang NawakAi**, serta memperbaiki sorotan ungu yang menempel di perangkat sentuh lewat `.nawak-row-interactive` (`@media (hover: hover)`).
- **Header Tengah & Menu `⋯` Kembar (`Ngobrol` & `Studio`)**: Menyeragamkan top bar **Ngobrol** dan **Studio** tepat di tengah antara `≡` dan menu titik tiga (`⋯`) dengan aksi cepat obrolan/lembar kerja baru dan perpindahan riwayat percakapan/project.
- **Attachment `+`, Pill Preview & Kamera Native/Web**: Mengaktifkan penuh opsi **Foto**, **Kamera**, **File**, dan **Library** (lengkap dengan `android.permission.CAMERA`, `RESOURCE_VIDEO_CAPTURE`, dan `CameraCaptureModal`), serta mendesain ulang preview lampiran menjadi kapsul `rounded-full` dengan tombol `×` yang mudah diklik.
- **Bento Grid Recents 2×2 & Placeholder 1 Baris**: Menghapus daftar template bawaan dan section *Activities* duplikat untuk menggantinya dengan Bento Grid 2×2 riwayat terbaru + kartu tambah baru, menghapus ikon di sebelah `"Hi, Nawak"`, memotong placeholder chatbox menjadi 1 baris (`truncate`), serta menyelaraskan i18n secara menyeluruh.

## Pembaruan Terbaru v0.10.11-beta (Build 28)

- **Nawak Clone (11-Stage Autonomous Suite)**: Menggabungkan 11 tahapan *end-to-end* `replica-skill` (Recon, Plan, Contracts, Scaffold, Data, Auth, UI, Security, QA, Perf, Deploy) menjadi satu skill unggulan **Nawak Clone** yang tampil di posisi teratas **Skills** dengan toggle `Auto-Pipeline` dan eksekusi latar belakang non-blocking di **Tasks**.
- **Personalization Material You & Ikon Horizontal**: Memperbarui pemilih ikon aplikasi menjadi pill kategori horizontal + strip ikon horizontal, menambah koleksi seed Material You menjadi 14 warna + Kustom Seed dengan logika *auto-hide* sesuai sakelar **Material You Dynamic Color**, serta memperluas pilihan **10 Bahasa Aplikasi** dengan mode **Bahasa Pintar** (*Smart Language*).
- **Riwayat Multi-Select & Modal Blur Layar Penuh**: Memperbaiki overlay konfirmasi hapus di **Riwayat** dan **Library** agar memakai `backdrop-blur-md` 100% layar penuh yang fokus pada item target, sekaligus mendukung penandaan manual sebagian atau seluruh riwayat untuk dihapus sekaligus.
- **Tentang NawakAi, Feedback & Stabilitas NawakVoice**: Menyajikan kartu **Fitur Unggulan NawakAi** dan menu `FEEDBACK` bergaya bersih, menyempurnakan copy aplikasi secara menyeluruh, serta menyertakan perbaikan stabilitas `Maximum update depth exceeded` pada NawakVoice.

## Pembaruan Terbaru v0.10.10-beta (Build 27)
- **NawakVoice Anti-Freeze & 120Hz Stabil (`public/nawakvoice-orb.png`, `VoiceOrb.tsx`, `useSpeechDictation.ts`, `VoiceView.tsx`)**: Mengompresi aset orb ke `1024x1024` (~257 KB) dengan `decoding="async"`, membatasi update state audio React di `~65ms` (transisi GPU CSS tetap 120Hz), dan menonaktifkan `getUserMedia` paralel di Android native agar tidak bentrok dengan `SpeechRecognizer`.
- **Perbaikan Mic Android & Pemulihan Error (`NawakSystemPlugin.kt` & `MainActivity.kt`)**: Menambahkan throttle `60ms` `onRmsChanged`, pemulihan penuh saat `SpeechRecognizer.onError`, fallback `RecognizerIntent`, serta `BridgeWebChromeClient.onPermissionRequest` untuk `RESOURCE_AUDIO_CAPTURE`.
- **Header NawakVoice Minimalis (`VoiceView.tsx`)**: Top bar kini hanya menampilkan tombol drawer, judul **NawakVoice** + indikator `Live` / `Siap`, dan toggle speaker.

## Pembaruan Terbaru v0.10.9-beta (Build 26)

- **NawakVoice Real-Time Interaktif & HD Swirling Orb (`VoiceOrb.tsx` & `VoiceView.tsx`)**: Menampilkan orb HD `/nawakvoice-orb.png` dengan animasi GPU 120Hz yang bereaksi terhadap status (`IDLE`, `LISTENING`, `THINKING`, `SPEAKING`, `ERROR`) dan amplitudo suara, dukungan ketukan *barge-in*, serta tampilan top bar & subtitle yang lapang dan clean.
- **Mendengar Langsung & Menjawab dengan Ucapan (`NawakSystemPlugin.kt` & `nativeBridge.ts`)**: Mendukung transkrip live suara pengguna via `useSpeechDictation` (Android `SpeechRecognizer` / Web Speech API), routing otomatis ke `NawakNgobrol`/`NawakStudio`, serta pembacaan jawaban langsung lewat Android `TextToSpeech` (`speakText`/`stopSpeaking`) maupun `window.speechSynthesis` di Web/Preview.

## Pembaruan Terbaru v0.10.8-beta (Build 25)
- **Keyboard & IME Anti Double-Push**: Memperbaiki bug keyboard gagal muncul atau auto-blur prematur dengan proteksi `lastFocusAtRef` (`350ms`) + debounce `150ms`, mengaktifkan `isFocusableInTouchMode` di WebView Android, serta menghapus dorongan ganda `--native-ime-bottom` pada mode `adjustResize`.
- **Auto-Fit Status Bar & Semua Ukuran Layar**: Kontainer `100dvh` kini terkunci bersih dengan header `shrink-0 z-40` opak, inset `--native-nav-top`, dan tipografi `clamp()` yang responsif dari HP 320px hingga tablet.
- **120Hz/144Hz High Refresh Rate**: Menambahkan `enableHighRefreshRate()` di `MainActivity.kt` serta optimasi lapisan GPU dan scroll halus di seluruh tampilan.

## Pembaruan Terbaru v0.10.7-beta (Build 24)
- **Komposer Idle Identik & Sejajar**: Posisi vertikal dan ukuran paket komposer **NawakNgobrol** dan **NawakStudio** saat idle kini identik (`scale(0.93)` → `scale(1)` saat aktif), dengan chip kemampuan bawah `NawakStudio` tersembunyi rapi saat idle dan muncul halus saat fokus/mengetik.
- **Efek Kaca & Ekspansi Dinamis**: Memperhalus gradien `nawak-bottom-fade`, menambahkan state kaca `nawak-composer-active`, memulihkan track pill switcher transparan, serta menyesuaikan tinggi textarea secara dinamis mengikuti teks tanpa mengubah layout menjadi dua baris saat input masih kosong.

## Pembaruan Terbaru v0.10.6-beta (Build 23)

- **App Drawer & Profil Ringkas**: Menu `Pengaturan` dihapus dari daftar navigasi drawer; tombol profil kini berukuran `44px` dengan cincin luar transparan bergaya ChatGPT bersama tombol `Obrolan` yang lebih proporsional dan langsung membuka halaman **Pengaturan**.
- **Pengaturan Terpadu**: Seluruh opsi akun/profil, personalisasi Material You, pembaruan APK/PWA, serta bantuan & masukan lokal kini terintegrasi rapi di dalam **Pengaturan**.
- **Paket Komposer Dinamis**: Seluruh paket chatbox **NawakNgobrol** dan **NawakStudio** mengecil halus (~1,5%) saat idle dan kembali ke ukuran penuh 100% secara mulus ketika diklik atau diisi teks.

## Pembaruan Terbaru v0.10.4-beta (Build 21)

- **Penyelarasan Chatbox & Pill Kemampuan NawakStudio**: Posisi Y chatbox, tombol `+`, dan switcher `Ngobrol | Studio` kini identik antar-mode; baris pill kemampuan di `StudioView` dipusatkan (`col-span-2`) tanpa bingkai ganda di atas gradasi `nawak-bottom-fade`.
- **App Drawer `56px` & Long-Press Context Menu**: Bilah bawah App Drawer (`Obrolan` + avatar profil `56px`) dilengkapi gradasi `nawak-drawer-bottom-fade` serta menu tekan lama (`Sematkan`, `Ganti nama`, `Tambahkan ke proyek`, `Arsipkan`, `Hapus`).
- **Tampilan Bersih & Navigasi Pengaturan**: Scrollbar vertikal/horizontal disembunyikan global, tinggi `StudioView` responsif `100dvh`, riwayat beranda dibatasi 5 item, serta menu **Pengaturan** terpisah rapi dan dapat dibuka langsung dari **Profile**.

## Pembaruan Terbaru v0.10.3-beta (Build 20)

- **Identitas Tunggal NawakAi & Smart Nawak Agent**: Penamaan resmi disatukan menjadi **NawakAi** di seluruh aplikasi, manifest PWA, dan dokumentasi, beserta penyesuaian label **Smart Nawak Agent**.
- **NawakStudio Composer & Menu `+` Terpadu**: Bar pill kemampuan kini terpasang aman di atas navigation bar dalam kapsul rounded selaras chatbox, disertai bottom sheet tombol `+` bergaya Gemini (`Foto`, `Kamera`, `File`, `Library`, Wizard NawakStudio, dan sakelar `Smart Nawak Agent`).
- **Dikte Suara Real-Time (Speech-to-Text)**: Tombol mikrofon chatbox di **NawakNgobrol** dan **NawakStudio** menampilkan kapsul waveform audio real-time dengan kontrol Stop-untuk-edit dan Kirim langsung via Web Speech API & `SpeechRecognizer` Android.

## Arsitektur Hybrid v0.10.0-beta (Android 17 SDK 37 & Zero-Lag Engine)

- **Silent Auto-Update & Engine Sync**: Service Worker PWA `autoUpdate` dengan Workbox, pengecekan rilis OTA latar belakang, Android `WorkManager` (`NawakSyncWorker`) untuk sinkronisasi OmniRoute (`agent-itsmefsw`), 25 MCP tools, serta Dependabot otomatis.
- **Zero-Lag 60/120Hz**: R8 Full Mode, Baseline Profiles & Startup Profiles, code-splitting Vite (`vendor-three`, `vendor-motion`, `vendor-virtual`), virtualisasi daftar `@tanstack/react-virtual`, IndexedDB caching, serta Web Worker audio/stream (`nawakWorker.ts`).
- **Android 17 Full Material You & Multi-Surface**: 13 palet seed NawakAi + jembatan Monet dinamis real-time (`NawakSystemBridge`), ikon adaptif `<monochrome>`, orb suara 3D Three.js shader gyroid, rute Bluetooth SCO/BLE `MODE_IN_COMMUNICATION`, Interactive PiP, App Bubbles, Continue On Handoff, dan Companion Split tablet/desktop.

## Menjalankan prototype web

Persyaratan: Node.js yang kompatibel dengan versi Vite pada package.json.

<pre>
cd prototype/phase-1-web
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

The repository keeps Android, Capacitor, web prototype, server, and CI paths at their established locations.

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
│   ├── phase-1/                 # Retained: active ownership and CI/UX references
│   ├── product/
│   ├── roadmap/
│   └── workflows/
├── prototype/
│   └── phase-1-web/             # Vite + React + Capacitor web source
│       ├── server.ts            # Legacy local Gemini fallback (package dev/start)
│       └── vite.config.ts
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

**Server entry points:** repository-root `server.ts` is the canonical BFF/API server used for the production server deployment. `prototype/phase-1-web/server.ts` is a legacy, Gemini-only local preview fallback retained because the web package's `dev` and `start` scripts still target it; it is not the production BFF implementation. `prototype/phase-1-web/vite.config.ts` remains the Vite configuration, and Android CI continues to run from `prototype/phase-1-web`.

## Dokumentasi

- [Master Builder — product & technical source of truth](docs/MASTER_BUILDER.md)
- [Product Vision](docs/product/product-vision.md)
- [Navigation & Screen Map](docs/product/navigation-and-screen-map.md)
- [Onboarding Workflow](docs/product/onboarding-workflow.md)
- [Agent Orchestration](docs/architecture/agent-orchestration.md)
- [Security & Privacy](docs/architecture/security-and-privacy.md)
- [Delivery Milestones](docs/roadmap/milestones.md)
- [NawakAi v4 Brand Asset Integration](docs/brand-assets/NAWAKAI_V4_ASSET_INTEGRATION.md)
- [Phase 1 CI & UX Review](docs/phase-1/CI-51-AND-UX-REVIEW.md)
- [Work Ownership & Collaboration](docs/phase-1/WORK-OWNERSHIP.md)
- [Versioning Policy](VERSIONING.md)
- [Changelog](CHANGELOG.md)

## Kolaborasi & kontribusi

NawakAi dikembangkan dengan pembagian tanggung jawab yang jelas:
- Google AI Studio menangani implementasi UI dan prototype yang menjadi bagiannya.
- ChatGPT membantu arsitektur, dokumentasi koordinasi, CI, audit, dan review teknis.
- Owner memegang keputusan akhir untuk scope, integrasi eksternal, perubahan branch utama, deployment, dan release.

Sebelum mengerjakan perubahan besar, baca [Work Ownership & Collaboration](docs/phase-1/WORK-OWNERSHIP.md). Jangan mengirim secret, API key, signing key, atau data pribadi ke repository.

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

Seluruh **Phase 0 – Phase 7** cakupan aplikasi klien Android/Web Hybrid, gateway AI lokal, serta pipeline CI/CD rilis telah selesai dikerjakan (lihat rincian per phase di [Delivery Milestones](docs/roadmap/milestones.md)):

1. **Phase 0** — Repository audit & Parity Lock *(Selesai)*.
2. **Phase 1** — UI foundation Material 3 Expressive & shell Android 17 *(Selesai)*.
3. **Phase 2** — Backend foundation & OmniRoute/Gemini gateway client *(Selesai tahap client/gateway; backend server terpusat masuk backlog lanjutan)*.
4. **Phase 3** — Eksekusi NawakNgobrol *(Selesai tahap client/gateway)*.
5. **Phase 4** — NawakStudio UI workspace & handoff *(Selesai tahap UI workspace; isolated build worker masuk backlog lanjutan)*.
6. **Phase 5** — Realtime NawakVoice & kontrol Android 17 *(Selesai di kode; siap uji perangkat fisik)*.
7. **Phase 6** — Agents, Nawak Clone & 25 MCP catalog *(Selesai tahap UI/katalog; runtime server masuk backlog lanjutan)*.
8. **Phase 7** — Integrasi CI/CD, OTA APK & signed release *(Selesai; rilis publik & audit backend masuk backlog lanjutan)*.

Seluruh item yang belum dikerjakan dipisahkan tersendiri di **[Next Focus Backlog](docs/roadmap/NEXT-FOCUS-BACKLOG.md)** sebagai bahan fokus pengembangan selanjutnya.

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
