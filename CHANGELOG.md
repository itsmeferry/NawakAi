<p align="center">
  <img src="web/public/icon-512.png" alt="Logo resmi NawakAi" width="84" />
</p>

<p align="center">
  <img src="docs/branding/readme/changelog-header.svg" alt="NawakAi — Riwayat Pembaruan" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/VERSION-v0.13.6--rc-7F142A?style=for-the-badge&labelColor=231B1F" alt="Version v0.13.6-rc" />
  <img src="https://img.shields.io/badge/FORMAT-RIWAYAT%20RILIS-6E0F22?style=for-the-badge&labelColor=231B1F" alt="Riwayat Rilis" />
  <img src="https://img.shields.io/badge/PLATFORM-ANDROID%20%2B%20WEB%20PWA-5A1222?style=for-the-badge&labelColor=231B1F" alt="Android and Web PWA" />
</p>

<p align="center">
  <a href="README.md"><img src="docs/branding/readme/nav-cl-readme.svg" alt="README.md" height="30" /></a>
  <a href="#0136-rc--2027-01-02-build-147"><img src="docs/branding/readme/nav-cl-latest.svg" alt="Terbaru (v0.13.6-rc)" height="30" /></a>
  <a href="#versi-lawas"><img src="docs/branding/readme/nav-cl-legacy.svg" alt="Versi Lawas" height="30" /></a>
</p>

---

## [0.13.6-rc] · 2027-01-02 (Build 147)

### Cara Berpikir T1–T6 & Perbaikan Berkas Proyek
- **Pemeriksa jawaban:** jawaban Tier 2 Berpikir dan Tier 3 Agentik diperiksa isinya; temuan nyata memicu satu perbaikan, kegagalan pemeriksa dinyatakan jujur tidak terperiksa.
- **Kandidat paralel:** permintaan Tier 3 kompleks dibandingkan dari sudut alternatif dan kritis secara paralel, lalu penilai memilih atau menggabungkan tanpa menambah fakta baru.
- **Rencana Tugas:** rencana tugas umum ditampilkan dulu dan bisa diedit, ditambah, dihapus, serta diurutkan sebelum dijalankan.
- **Alat Studio lebih luas:** preview patch, antrean build worker terisolasi dengan persetujuan, dan status job di registry alat; build nyata jujur menunggu worker.
- **Ringkasan cara berpikir:** timeline menampilkan langkah nyata yang benar-benar terjadi, bukan rantai pikir internal model.
- **Memori semantik:** status aktif/nonaktif, penyedia, dan biaya kuota terlihat di Pengaturan Privasi; data sensitif tidak pernah dikirim ke penyedia embedding.
- **Berkas Proyek & gambar:** tamu diajak masuk tanpa tombol bertentangan, tombol akun terdaftar menjadi Simpan proyek ke server NawakAi, dan error edit/buat gambar menjadi satu kalimat ramah tanpa error mentah penyedia.

## [0.13.5-rc] · 2027-01-02 (Build 146)

### Berkas Proyek, Riset Mendalam, Skill Pribadi, Tugas Terjadwal, Multi-File, Aplikasi Terhubung & Live
- **Berkas Proyek lima tab:** Berkas, Perubahan, Versi, Perbaikan, dan Build terhubung workspace server; diff, snapshot, pulihkan versi, patch dengan persetujuan, dan status build jujur menunggu worker.
- **Riset Mendalam:** rencana riset ditampilkan dan bisa diedit sebelum berjalan; laporan bersitasi bisa diunduh dan disalin.
- **NawakSkill pribadi:** pengguna terdaftar bisa opt-in, membuat, mengedit, menonaktifkan, dan menghapus skill sendiri, lalu memanggilnya lewat @handle di Ngobrol.
- **Tugas Terjadwal:** jadwal sekali, harian, atau mingguan dengan jeda, hapus, jalankan sekarang, hasil terakhir, dan notifikasi sistem; tugas catch-up saat aplikasi dibuka.
- **Multi-file & NawakVoice:** lampiran maks. 10 berkas/25 MB dengan alasan penolakan per berkas, kirim tertahan selama ekstraksi, dan pemberitahuan kuota suara persisten.
- **Aplikasi Terhubung & Live:** opt-in per aplikasi untuk kontak, kalender .ics, berkas, bagikan, dan papan klip resmi perangkat; Live kamera/layar hanya setelah izin eksplisit, ambil frame ke lampiran Voice, tanpa rekaman diam-diam.

## [0.13.4-rc] · 2026-12-30 (Build 145)

### Perbaikan Tipografi Global & Kartu Palet
- **Skala ukuran font baku:** token ukuran caption sampai title-lg diterapkan konsisten; ukuran pecahan lama dipetakan ke skala terdekat dan teks di bawah 11px yang bukan label pratinjau dinaikkan agar terbaca.
- **Font global berlaku semua layar:** Login, Onboarding, dan NawakVoice kini ikut pilihan font aplikasi (NawakAi, Google Sans Flex, Roboto Flex), tidak lagi terkunci satu font.
- **Settings, Ngobrol, AppShell, dan Voice rapi:** 139 ukuran teks acak dipetakan ke skala baku dan label pill aman saat font yang lebih lebar dipakai.
- **Kartu pilihan warna lebih halus:** kesan border pada swatch dihapus, kartu palet tonal flat dengan Good Shadow lembut dan radius lebih besar, keadaan aktif tetap tanpa centang dan tanpa border tipis.

## [0.13.3-rc] · 2026-12-29 (Build 144)

### Fitur Baru (Tipografi Global Android 17 / Material 3 Expressive)
- **Pengaturan Font Aplikasi global (`Pengaturan → Personalisasi & Tema → Tipografi Aplikasi`):** pilih antara **NawakAi** (`Plus Jakarta Sans` + `DM Sans`, default), **Google Sans Flex** (gaya Pixel & M3 Expressive), atau **Roboto Flex** (gaya sistem Android 17).
- **Sinkronisasi instan & zero-flash:** pilihan font disimpan persisten di perangkat (`settings.appFontFamily`), diterapkan ke `document.documentElement.dataset.font` sejak pre-paint di `index.html`, dan langsung memperbarui `--font-display` serta `--font-body` di seluruh layar dengan kartu tonal flat solid tanpa border/centang.
- **Pembaruan tergabung:** mencakup perbaikan **global borderless**, **Light Mode** penuh pada Profil/Kelola Profil/Personalisasi, **Good Shadow**, dan perbaikan **NawakVoice** terbaru dari `main`.

## [0.13.2-rc] · 2026-12-29 (Build 143)

### Peningkatan UI Global (Borderless, Light Mode & Profil)
- **Token tema global (`web/src/styles/theme-tokens.css`):** menambahkan pasangan token semantik **Dark OLED** (`#000000`) dan **Light Mode** (`#FAF6F4` warm cream, kartu `#FFFFFF`, ikon wrap `#F2E5E8`, Burgundy `#6E0F22`) serta bayangan ambient **Good Shadow** yang lembut dan tersebar tanpa bayangan abu-abu kaku.
- **Perbaikan penuh Light Mode pada Profil, Kelola Profil & Personalisasi:** seluruh kanvas, header pill, tombol kembali, hero card, badge edit avatar, icon wrapper, kartu `Keluar`, pill (`Terverifikasi` bersih tanpa centang, `Developer`, `2/5`), serta bottom sheet kini sinkron penuh di Light Mode dan Dark OLED tanpa bocor hitam.
- **Global Borderless & Tipografi:** menghapus border `1px` kaku pada kartu `Keahlian`, `NawakAgent`, `Aktivitas Terbaru` (Beranda), kartu Profil, serta `nawak-subpage-header-pill`; mengunci pewarisan font `Plus Jakarta Sans` (display/judul) dan `DM Sans` (body/label) secara global (tanpa `Inter`, tanpa fungsi campur CSS).
- **Drawer, frosted header & feel sentuh:** mempertipis fade bawah Drawer agar item riwayat terbawah tetap terbaca jelas, melembutkan divider tonal, menambahkan blur ter-mask pada `nawak-header-scrim`, `contain: layout style paint` pada kartu scroll, kurva pegas M3 Expressive (`.nk-touchable`), serta haptik ringan pada toggle Notifikasi dan aksi Keluar di Profil.

### Perbaikan NawakVoice
- **Fallback suara jujur**: bila kuota suara resmi habis, aplikasi memberi tahu apa adanya dan mencoba lagi pada giliran berikutnya, bukan diam-diam mengunci suara perangkat.
- **Deteksi tugas lebih longgar**: perintah lisan alami seperti "gambarkan kucing burgundi" kini dikenali sebagai tugas gambar, begitu pula video dan dokumen.
- **Suara lebih hemat**: ElevenLabs memakai model Flash v2.5 dengan kredit setengah, suara Nadia/Arga/Sena tetap sama.
- **Subtitle tidak tumpang tindih**: area subtitle menyesuaikan panjang teks dan huruf mengecil untuk kalimat panjang.
- **Lebih realtime**: warmup saat Voice dibuka, potongan pertama lebih pendek, deteksi akhir bicara lebih cepat, dan kalimat pembuka sambil menunggu jawaban berat.

### Router
- **Z.ai fallback gratis**: GLM Flash menjadi cadangan setelah Cloudflare sebelum OpenAI, hanya model gratis yang diizinkan.

---

## [0.13.1-rc] · 2026-12-28 (Build 142)

### Perbaikan NawakVoice & server
- **Sapaan bersuara otomatis**: membuka NawakVoice kini langsung menyapa dengan suara (cache → ElevenLabs Nadia/Arga/Sena → suara perangkat) dan subtitle mengikuti, baru kemudian mulai mendengarkan; ketuk orb saat sapaan untuk langsung bicara.
- **Express 5**: server BFF bermigrasi ke Express 5.3.0 termasuk perbaikan keamanan dan fallback SPA yang benar.
- **Requesty dibatalkan**: provider yang tidak bisa didaftarkan dihapus dari router; urutan otomatis Groq → Gemini → OpenRouter → Cloudflare → OpenAI.
- **README workflow animated**: diagram alur v0.13, katalog 16 skill per pengalaman, banner grup, dan kartu pilihan suara diperbarui di GitHub.

## [0.13.0-rc] · 2026-12-28 (Build 141)

### NawakVoice siklus 0.13 tahap 1–6
- **Latensi terukur**: waktu token pertama, suara pertama, dan total sesi NawakVoice kini tercatat di server (tanpa isi percakapan), termasuk penanda cold start dan sumber suara (cache/ElevenLabs/suara perangkat).
- **Cold start lebih ringan**: sapaan yang sudah tersimpan dihangatkan saat server bangun, endpoint warmup ringan, dan jalur suara mengulang sekali saat gateway 502/503 — sapaan pertama setelah lama idle terasa lebih cepat.
- **Azure resmi tidak dipakai**: kode dan janji fallback Azure dihapus; jalur suara resmi cache → ElevenLabs (Nadia/Arga/Sena) → suara perangkat.
- **Approval otomatis tanpa UI tambahan**: tool yang aman (gambar, dokumen, suara, skill) untuk user terdaftar berjalan otomatis tanpa ditanya dan tanpa tampilan baru; video tetap ditolak jujur sebagai blueprint, tamu dan aplikasi hub tetap dibatasi server.
- **Audio-device routing + echo guard**: suara NawakVoice mengikuti Bluetooth/headset/speaker dan berpindah otomatis saat perangkat dicabut/dipasang di tengah sesi; suara TTS sendiri tidak lagi memicu interupsi palsu (barge-in tetap bisa menyela).
- **Subtitle sinkron audio nyata**: subtitle berganti mengikuti potongan suara yang benar-benar diputar di atas mata, tempo karaoke mengikuti kecepatan bicara pilihanmu, tanpa kedip/lompat.

### Hub NawakAi
- **Fase 4 sapaan suara**: sapaan aplikasi klien hub kini memakai suara master NawakAi (Nadia/Arga/Sena bergantian) lewat endpoint TTS greetings.

## [0.12.2-stable] · 2026-12-27 (Build 140)

### Audit-fix tahap 1–6
- **Persetujuan universal**: aksi berisiko dari Ngobrol, NawakVoice, dan NawakStudio kini sama-sama melewati gerbang persetujuan NawakAgent, dan proyek Studio terkunci selama eksekusi; retry/approve menjalankan ulang payload asli lengkap, tugas basi dari sesi lama direkonsiliasi, dan Build Check Studio memeriksa struktur/sintaks nyata, bukan simulasi selalu sukses.
- **@skill kustom nyata** kini instruksinya benar-benar masuk ke router dan BFF, dan perintah Studio dari NawakVoice membuat proyek Studio sungguhan.
- **Profile & Settings data nyata**: toggle notifikasi, perangkat terhubung, akun terhubung, dan status izin mikrofon/kamera membaca data sebenarnya; data contoh dan toggle simulasi dihapus, dan status tugas NawakAgent mengirim **notifikasi sistem HP** (tanpa notifbar di dalam aplikasi).
- **Keamanan & updater**: gerbang masuk memeriksa verifikasi email, cache updater offline dihitung ulang, diagnostics/security-audit wajib login, CORS memakai allowlist, token rusak ditolak tegas, label QA dibersihkan, dan versi stable kini memakai suffix `-stable` pada versi internal, tag, dan nama APK.

## [0.12.1] · 2026-12-27 (Build 139)

### Perbaikan
- Updater kini mengenali rilis stable satu siklus lebih baru dari RC terakhirnya, sehingga transisi RC ke stable terdeteksi sebagai update.

## [0.12.0] · 2026-12-27 (Build 138)

### NawakAgent
- Rilis stable siklus 0.12: route NawakNgobrol/NawakStudio/NawakVoice › NawakAgent Tier 0–3 › BFF satu pintu › Agentic Loop/NawakImage/NawakVideo › QA kini utuh di aplikasi dan server.
- Stream Studio/Voice/kalibrasi memakai autentikasi BFF dengan refresh token proaktif dan single-flight; Tier serta surface aktual dari server dibaca kembali oleh Ngobrol, Voice, dan Studio.
- Server menegakkan kontrak route (`requestedRoute`/`rerouted`/`rerouteReason`), sanitasi history/prompt, QA merata, pagar biaya, dan menutup endpoint legacy `/api/gemini/*` dengan 410.
- Server CI kini terpicu perubahan `server.ts`, dan narasi README diselaraskan dengan workflow NawakAgent tanpa mengubah desain.

## [0.12.4-rc] · 2026-12-27 (Build 137)

### NawakAgent
- Menu **Tugas & Agen** menjadi **NawakAgent**: satu kesatuan Tier 1 Cepat/Tier 2 Berpikir/Tier 3 Agentik, tugas lahir otomatis dari Ngobrol kompleks/@skill/tool, Studio, dan Voice (sapaan ringan tidak dibuatkan tugas), status mengikuti event nyata, data contoh dan timer simulasi clone dihapus, aksi Setujui/Ulang/Batal benar-benar menjalankan/menghentikan eksekusi.
- Gerbang persetujuan Studio kini tidak bisa dilewati autorun/manual/regenerate; destination Studio dari routing/planner benar-benar menjadi handoff proyek, Tier tugas/timeline/hasil sinkron, stream Studio/Voice memakai helper BFF ber-auth, dan kode direct OmniRoute/health lama dihapus (health Settings lewat BFF).
- Route satu pintu sesuai poster workflow: Ngobrol/Studio/Voice masuk NawakAgent lalu semua eksekusi lewat BFF sebelum bercabang ke Agentic Loop, NawakImage, NawakVideo blueprint/adapter, riset, dan dokumen; metadata route yang sama dipakai klien/server dan label UI, fallback eksekusi langsung di luar BFF pada Studio/Voice dihapus.

---

## [0.12.3-rc] · 2026-12-27 (Build 136)

### Ikon mata timeline 18px
- Header timeline NawakNgobrol dan NawakStudio kini memakai **ikon mata SVG 18px** dengan **12 ekspresi dinamis** (intent, thought, search, file, code, creative, voice, validate, repair, greeting, done, error) yang dipilih otomatis dari teks langkah, status, dan mode; garis vertikal sejajar tepat di tengah mata, animasi GPU halus, warna mengikuti mode gelap/terang, dan reduced-motion didukung. Titik status, antrean reveal satu-satu, dan node anti-duplikat tetap dipertahankan.

---

## [0.12.2-rc] · 2026-12-27 (Build 135)

### Timeline smooth
- Timeline berpikir dibuat lebih bersih dan smooth: node duplikat dihapus, icon per node diganti titik status, node muncul satu-satu lewat antrean reveal walau event datang berbarengan, dan loader mata proporsional ukuran/bentuknya dengan gaze, kedip, dan crossfade ekspresi yang dinamis.

### Apa yang Baru beraksen tema
- Kartu **Apa yang Baru** di Tentang NawakAi dibuat lebih menarik: badge BARU, garis aksen gradasi, marker nomor ber-ring, dan kata kunci hal yang diupdate tampil tebal berwarna mengikuti tema aktif; deskripsi tetap sama.

---

## [0.12.1-rc] · 2026-12-27 (Build 134)

### Branding resmi
- Tagline resmi **“Satu Nawak, Sejuta Solusi.”** (EN: “One Nawak, Endless Solutions.”) dan deskripsi singkat/panjang resmi diterapkan seragam di Tentang NawakAi (mobile & desktop), judul/meta web, README, dan header changelog.
- README dan 13 banner SVG diperbarui ke tema Deep Burgundy resmi; wordmark “Ai” di Tentang mengikuti warna tema aktif.

### Timeline & asset mata
- Timeline berpikir global satu komponen untuk NawakNgobrol dan NawakStudio: sapaan singkat tanpa timeline, node muncul dari milestone nyata, penutup “Selesai”, validasi output Studio dengan satu perbaikan otomatis.
- Asset mata terpusat satu lokasi resmi 111 file, duplikat dihapus.

### Bersih-bersih repo tahap 1–7
- Tahap 1: 5 PR Dependabot usang era `prototype/phase-1-web/` ditutup.
- Tahap 2: manifest jujur — `zod`, `docx`, `exceljs`, `pdf-lib` dideklarasikan; `three`, `autoprefixer`, export mati, dan script `clean` dihapus.
- Tahap 3: font TTF tak terpakai, sisa splash lama, docs sekali pakai, dan konfigurasi ESLint usang dihapus; `.gitignore` dilengkapi.
- Tahap 4: server legacy `web/server.ts` dihapus (entry lokal kini BFF root) dan script bootstrap Developer dikunci hanya untuk project `nawakai-app`.
- Tahap 5: roadmap, backlog, dan dokumentasi login Firebase diperbarui ke status v0.12.0-rc; indeks arsip ditambahkan.
- Tahap 6: asset PWA/orb/drawable v4 tak terpakai, kode test-only, fitur tak terpasang, dan rantai Supabase-auth client dihapus; PNG eyes keluar dari precache.
- Tahap 7: Dependabot per kelompok — batch web dan GitHub Actions merged, batch Gradle merged; Express 5 ditahan untuk migrasi tersendiri.

---

## [0.12.0-rc] · 2026-12-27

**Ditingkatkan**
- Header Beranda stabil saat layar digulir cepat.
- Toast popup terkunci rapi di bawah layar tanpa terpotong scroll.
- Tombol carousel & NawakVoice dibuat flat tanpa border tipis.
- Ikon maskot Tentang NawakAi lebih lega dan catatan rilis lebih ringkas.

## v0.11.99-beta · 2026-12-27

**Diperbaiki**
- Hasil Buat Prompt tampil satu blok siap salin tanpa tambahan berlebih.
- Nada suara NawakVoice konsisten sepanjang sesi wawancara.
- Navigasi sentuh lebih halus dan header Beranda tetap stabil.

## v0.11.98-beta · 2026-12-27

**Ditambahkan**
- 14 template Skills diperkuat agar lebih ringkas dan terstruktur.
- Skill baru **@BuatPrompt** & **@Wawancara** suara interaktif.
- Submode baru **Validasi Ide Bisnis** dan **Audit Aksesibilitas** di Studio.

## v0.11.97-beta · 2026-12-27

**Ditingkatkan**
- Teks “Ai” pada App Drawer mengikuti warna tema aktif & ikon Beranda presisi.
- Riwayat yang disematkan menampilkan ikon Pin berwarna aksen.
- Item paling bawah drawer terbaca penuh tanpa tertutup gradasi.

## v0.11.96-beta · 2026-12-27

**Ditingkatkan**
- Template 7 Skill katalog diperbarui.
- Popup & bottom sheet Profil lebih ramping, tonal lembut, dan halus disentuh.

---

## Versi Lawas

<details>
<summary><strong>Lihat versi lawas (120 rilis sebelumnya)</strong></summary>

### Ringkasan 3 Versi Teratas

- **v0.11.95-beta · 2026-12-26** — Bottom sheet Pilih Negara disatukan dalam satu kartu membulat bersih dan evaluasi per Skill diperluas.
- **v0.11.94-beta · 2026-12-26** — 8 avatar ekspresi mata WebP resmi, pilihan aktif tanpa centang, dan catatan pembaruan langsung.
- **v0.11.93-beta · 2026-12-26** — Bottom sheet Pilih Avatar flat solid, sinkronisasi avatar ke Beranda, dan penyelarasan kartu Suara & Audio.

### 7 Versi Berikutnya

- **0.11.92-beta** · 2026-12-26
- **0.11.91-beta** · 2026-12-26
- **0.11.90-beta** · 2026-12-26
- **0.11.89-beta** · 2026-12-26
- **0.11.88-beta** · 2026-12-26
- **0.11.87-beta** · 2026-12-26
- **0.11.86-beta** · 2026-12-26

<details>
<summary><strong>Daftar lengkap versi lebih lama (110 rilis)</strong></summary>

- `0.11.85-beta` · 2026-12-26
- `0.11.84-beta` · 2026-12-26
- `0.11.83-beta` · 2026-12-26
- `0.11.82-beta` · 2026-12-26
- `0.11.81-beta` · 2026-12-26
- `0.11.80-beta` · 2026-12-26
- `0.11.79-beta` · 2026-12-26
- `0.11.78-beta` · 2026-12-26
- `0.11.77-beta` · 2026-12-26
- `0.11.76-beta` · 2026-12-26
- `0.11.75-beta` · 2026-12-26
- `0.11.74-beta` · 2026-12-26
- `0.11.73-beta` · 2026-12-26
- `0.11.72-beta` · 2026-12-26
- `0.11.71-beta` · 2026-12-26
- `0.11.70-beta` · 2026-12-26
- `0.11.69-beta` · 2026-12-26
- `0.11.68-beta` · 2026-12-25
- `0.11.67-beta` · 2026-12-25
- `0.11.66-beta` · 2026-12-25
- `0.11.65-beta` · 2026-12-25
- `0.11.64-beta` · 2026-12-25
- `0.11.63-beta` · 2026-12-25
- `0.11.62-beta` · 2026-12-25
- `0.11.61-beta` · 2026-12-24
- `0.11.60-beta` · 2026-12-24
- `0.11.59-beta` · 2026-12-24
- `0.11.58-beta` · 2026-12-24
- `0.11.57-beta` · 2026-12-24
- `0.11.56-beta` · 2026-12-24
- `0.11.55-beta` · 2026-12-24
- `0.11.54-beta` · 2026-12-24
- `0.11.53-beta` · 2026-12-24
- `0.11.52-beta` · 2026-12-24
- `0.11.51-beta` · 2026-12-24
- `0.11.50-beta` · 2026-12-24
- `0.11.49-beta` · 2026-12-24
- `0.11.48-beta` · 2026-12-23
- `0.11.47-beta` · 2026-12-23
- `0.11.46-beta` · 2026-12-23
- `0.11.45-beta` · 2026-12-23
- `0.11.44-beta` · 2026-12-23
- `0.11.43-beta` · 2026-12-20
- `0.11.42-beta` · 2026-12-19
- `0.11.41-beta` · 2026-12-19
- `0.11.40-beta` · 2026-12-19
- `0.11.39-beta` · 2026-12-19
- `0.11.38-beta` · 2026-12-19
- `0.11.37-beta` · 2026-12-19
- `0.11.36-beta` · 2026-12-18
- `0.11.35-beta` · 2026-12-18
- `0.11.34-beta` · 2026-12-18
- `0.11.33-beta` · 2026-12-18
- `0.11.32-beta` · 2026-12-18
- `0.11.31-beta` · 2026-12-18
- `0.11.30-beta` · 2026-12-18
- `0.11.29-beta` · 2026-12-18
- `0.11.28-beta` · 2026-12-18
- `0.11.27-beta` · 2026-12-18
- `0.11.26-beta` · 2026-12-18
- `0.11.25-beta` · 2026-12-18
- `0.11.24-beta` · 2026-12-18
- `0.11.23-beta` · 2026-12-18
- `0.11.22-beta` · 2026-12-17
- `0.11.21-beta` · 2026-12-17
- `0.11.20-beta` · 2026-12-16
- `0.11.19-beta` · 2026-12-16
- `0.11.18-beta` · 2026-12-16
- `0.11.17-beta` · 2026-12-16
- `0.11.16-beta` · 2026-12-16
- `0.11.15-beta` · 2026-12-16
- `0.11.14-beta` · 2026-12-16
- `0.11.13-beta` · 2026-12-16
- `0.11.12-beta` · 2026-12-16
- `0.11.11-beta` · 2026-12-16
- `0.11.10-beta` · 2026-12-16
- `0.11.9-beta` · 2026-12-15
- `0.11.8-beta` · 2026-12-15
- `0.11.7-beta` · 2026-12-15
- `0.11.6-beta` · 2026-12-14
- `0.11.5-beta` · 2026-12-14
- `0.11.4-beta` · 2026-12-14
- `0.11.3-beta` · 2026-12-14
- `0.11.2-beta` · 2026-12-14
- `0.11.1-beta` · 2026-12-14
- `0.11.0-beta` · 2026-12-14
- `0.10.15-beta` · 2026-12-14
- `0.10.14-beta` · 2026-12-14
- `0.10.13-beta` · 2026-12-14
- `0.10.12-beta` · 2026-12-14
- `0.10.11-beta` · 2026-12-13
- `0.10.10-beta` · 2026-12-13
- `0.10.9-beta` · 2026-12-13
- `0.10.8-beta` · 2026-12-13
- `0.10.7-beta` · 2026-12-13
- `0.10.6-beta` · 2026-12-13
- `0.10.5-beta` · 2026-12-13
- `0.10.4-beta` · 2026-12-13
- `0.10.3-beta` · 2026-12-13
- `0.10.2-beta` · 2026-12-13
- `0.10.1-beta` · 2026-12-13
- `0.10.0-beta` · 2026-12-12
- `0.9.3-beta` · 2026-12-12
- `0.9.2-beta` · 2026-12-12
- `0.9.1-beta` · 2026-12-12
- `0.9.0-beta` · 2026-12-12
- `0.8.0-beta` · 2026-12-12
- `0.7.0-beta` · 2026-12-12
- `0.6.0-beta` · 2026-12-11
- `0.5.0-beta` · 2026-12-11

</details>

</details>

---

<p align="center">
  <strong>NawakAi — Satu Nawak, Sejuta Solusi.</strong><br />
  <a href="README.md">README.md</a> · Copyright © 2026 itsmefsw
</p>

---

<p align="center"><img src="docs/branding/readme/footer.svg" alt="NawakAi — Satu Nawak, Sejuta Solusi. Copyright © 2026 itsmefsw" width="100%" /></p>
