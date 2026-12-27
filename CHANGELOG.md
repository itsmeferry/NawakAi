<p align="center">
  <img src="web/public/icon-512.png" alt="Logo resmi NawakAi" width="84" />
</p>

<p align="center">
  <img src="docs/branding/readme/changelog-header.svg" alt="NawakAi — Riwayat Pembaruan" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/VERSION-v0.12.0--rc-7F142A?style=for-the-badge&labelColor=231B1F" alt="Version v0.12.0-rc" />
  <img src="https://img.shields.io/badge/FORMAT-RIWAYAT%20RILIS-6E0F22?style=for-the-badge&labelColor=231B1F" alt="Riwayat Rilis" />
  <img src="https://img.shields.io/badge/PLATFORM-ANDROID%20%2B%20WEB%20PWA-5A1222?style=for-the-badge&labelColor=231B1F" alt="Android and Web PWA" />
</p>

<p align="center">
  <a href="README.md">← Kembali ke README.md</a> ·
  <a href="#belum-rilis">Belum Rilis</a> ·
  <a href="#0120-rc---2026-12-27-build-133">Terbaru (v0.12.0-rc)</a>
</p>

---

# Changelog

## Belum Rilis

### Branding resmi
- Tagline resmi **“Satu Nawak, Sejuta Solusi.”** (EN: “One Nawak, Endless Solutions.”) dan deskripsi singkat/panjang resmi diterapkan seragam di Tentang NawakAi (mobile & desktop), judul/meta web, README, dan header changelog.
- README dan 13 banner SVG diperbarui ke tema Deep Burgundy resmi; wordmark “Ai” di Tentang mengikuti warna tema aktif.

### Bersih-bersih repo tahap 1–7
- Tahap 1: 5 PR Dependabot usang era `prototype/phase-1-web/` ditutup.
- Tahap 2: manifest jujur — `zod`, `docx`, `exceljs`, `pdf-lib` dideklarasikan; `three`, `autoprefixer`, export mati, dan script `clean` dihapus.
- Tahap 3: font TTF tak terpakai, sisa splash lama, docs sekali pakai, dan konfigurasi ESLint usang dihapus; `.gitignore` dilengkapi.
- Tahap 4: server legacy `web/server.ts` dihapus (entry lokal kini BFF root) dan script bootstrap Developer dikunci hanya untuk project `nawakai-app`.
- Tahap 5: roadmap, backlog, dan dokumentasi login Firebase diperbarui ke status v0.12.0-rc; indeks arsip ditambahkan.
- Tahap 6: asset PWA/orb/drawable v4 tak terpakai, kode test-only, fitur tak terpasang, dan rantai Supabase-auth client dihapus; PNG eyes keluar dari precache.
- Tahap 7: Dependabot per kelompok — batch web dan GitHub Actions merged, batch Gradle menunggu ACC merge; Express 5 ditahan untuk migrasi tersendiri.

## [0.12.0-rc] - 2026-12-27 (Build 133)

### Ditingkatkan (Release Candidate 0.12)
- **Header Beranda tetap stabil:** pill header tidak menghilang lagi saat layar digulir cepat.
- **Toast popup terkunci di bawah layar:** notifikasi singkat tampil rapi di posisi tetap tanpa terpotong area scroll.
- **Tombol carousel & NawakVoice lebih bersih:** panah geser, mic, keyboard, dan tombol tutup dibuat flat tanpa border tipis dengan efek tekan halus.
- **Tentang NawakAi lebih rapi:** ruang atas ikon maskot ditambah dan catatan **Apa yang Baru** dibuat singkat serta mudah dibaca.

## [0.11.99-beta] - 2026-12-27 (Build 132)

### Diperbaiki
- **Hasil Buat Prompt lebih rapi:** kini menampilkan satu prompt siap salin tanpa tambahan yang tidak diminta.
- **Suara NawakVoice lebih konsisten:** nada suara tetap sama sepanjang sesi latihan wawancara, tanpa berganti-ganti di tengah kalimat.
- **Kontrol dan tampilan lebih halus:** tombol navigasi lebih nyaman disentuh dan header Beranda tetap stabil saat digulir cepat.

## [0.11.98-beta] - 2026-12-27 (Build 131)

### Ditambahkan (Adaptasi prompts.chat tahap 1–5)
- **14 template skill diperkuat (PR #156):** pola input → langkah → format output → batasan → verifikasi, ringkas bahasa Indonesia, tanpa impor mentah.
- **Skill ke-15 Buat Prompt + `@BuatPrompt` (PR #157):** satu prompt siap pakai dalam blok kode dengan placeholder, format output, batasan, dan verifikasi.
- **Skill ke-16 Karier & Wawancara + `@Wawancara` (PR #158):** mode interview NawakVoice — satu pertanyaan sekali jalan lewat suara, umpan balik + skor 1-10, ringkasan akhir, transkrip tersimpan di Riwayat.
- **Validasi Ide Bisnis (PR #159):** submode riset dengan skor validasi per aspek, eksperimen termurah, dan klaim pasar wajib bersumber.
- **Audit Aksesibilitas (PR #160):** submode Studio berbasis prinsip WCAG — kontras, fokus keyboard, label screen reader/TalkBack, target sentuh, safe-area.
- **Backtest diperluas:** 22 permukaan, golden dataset 81 kasus, skor per skill harian.

## [0.11.97-beta] - 2026-12-27 (Build 130)

### Ditingkatkan (Polish App Drawer)
- **Wordmark drawer & ikon Beranda exact (PR #145):** teks "Ai" pada wordmark NawakAi di header drawer kini berwarna aksen tema aktif mengikuti palet, dan ikon Beranda diganti siluet rumah pentagon membulat dengan pintu pil vertikal di tengah (outline saat idle, filled saat aktif) persis referensi.
- **Ikon Pin riwayat disematkan:** item disematkan di drawer, hasil pencarian global, dan daftar Riwayat kini menampilkan ikon Pin kecil berwarna aksen di kiri teks.
- **Item bawah drawer terbaca penuh:** fade gradasi bawah daftar drawer dipangkas maksimal 20px dengan padding-bottom cukup sehingga item terakhir tidak pudar/tertutup tombol Obrolan; audit tipografi, feel sentuh, dan zero `color-mix()` dipertahankan tanpa regresi pill Search+Settings dan pill aktif Pustaka.

## [0.11.96-beta] - 2026-12-27 (Build 129)

### Ditingkatkan (Template 7 Skill & Popup Profil Halus)
- **Template prompt 7 skill katalog (PR #142):** mengisi template untuk Nawak Clone, Poster & Visual Concept, Android Compose Scaffolder, Table & KPI Structurer, Voice-to-Workflow Router, dan Accessible Audio Summary, serta menghubungkan Structured Document Drafter ke template draf dokumen — kini ke-14 skill katalog punya template prompt terkurasi yang terverifikasi backtest.
- **Popup/bottom sheet Profil lebih ramping & halus (PR #143):** skala font popup diperkecil dan dirapikan, baris aktif Pilih Negara menjadi tonal lembut senada palet aktif tanpa border tipis maupun checklist, serta transisi spring Material 3 dan feel sentuh taktil pada seluruh sheet.

## [0.11.95-beta] - 2026-12-26 (Build 128)

### Ditingkatkan (Bottom Sheet Pilih Negara & Backtest Skill)
- **Bottom sheet Pilih Negara sesuai Canvas (tanpa centang):** menyatukan daftar negara ke dalam 1 grouped card membulat (`border-radius: 22px`, tanpa celah/divider kasar) dengan wadah bendera lingkaran `36px`, pill kode negara, baris aktif flat solid `var(--md-primary-container)` tanpa border tipis maupun ikon centang, search pill dengan ikon kaca pembesar, tombol tonal **Kembali**, serta bobot judul `.pf-sheet h3` `font-weight: 600` (`var(--font-display)`).
- **Backtest per 18 skill (PR #141):** menambahkan evaluasi dan pelaporan backtest terperinci untuk masing-masing dari 18 skill NawakAi.

## [0.11.94-beta] - 2026-12-26 (Build 127)

### Ditingkatkan (Avatar Mata Ekspresi, Hapus Checklist & Changelog Realtime)
- **8 ekspresi mata resmi (16 WebP transparan):** mengganti aset avatar sebelumnya dengan 8 pasang WebP mata tajam (`webp-white/` & `webp-navy/`, ~50 KB total) di `web/public/assets/nawakai/eyes/`, otomatis memilih warna putih/navy sesuai luminans latar tema aktif, ukuran terpusat `64%×64% object-fit: contain`, dan bebas lingkaran outline tipis pada kartu aktif.
- **Hapus checklist pada pilihan aktif di seluruh aplikasi:** menghilangkan ikon centang (`✓`) di **Bahasa Pintar** & item bahasa, **Pilih Avatar**, **Personalisasi & Tema**, **Strategi Routing**, serta daftar perangkat audio; mengganti ikon centang pada **Apa yang Baru** menjadi bullet titik sederhana (`•`).
- **Changelog App Updates realtime:** mengambil catatan rilis langsung dari GitHub Releases API (`/releases/latest` dengan `cache: 'no-store'` dan fallback offline `nawakai_last_release_cache`), otomatis menampilkan bullet dari `CHANGELOG.md` pada GitHub Release via workflow CI, menambah ruang atas ikon maskot di **Tentang NawakAi**, dan mengubah label **MASUKAN** menjadi Title Case (**Masukan**).
- **Keselarasan global Settings:** mempertahankan tipografi `DM Sans` & `Plus Jakarta Sans` tanpa `"Inter"`, container aktif flat solid tonal tanpa border/shadow, toast minimalis tanpa centang, blur popup `.has-sheet`, serta zero `color-mix()`.

## [0.11.93-beta] - 2026-12-26 (Build 126)

### Ditingkatkan (Avatar Maskot Resmi, Sinkronisasi Home & Audit Settings)
- **Bottom Sheet Pilih Avatar flat solid & DM Sans:** menghapus border tipis dan badge centang bulat (`.pf-av-check`) pada pilihan ekspresi aktif di modal **Pilih Avatar**, mengganti indikator aktif dengan fill tonal solid `var(--md-primary-container)`, serta menyamakan font sheet ke `var(--font-sans)` (`"DM Sans"`) & `var(--font-display)` (`"Plus Jakarta Sans"`) tanpa `"Inter"`.
- **8 ekspresi maskot resmi dari pack Drive:** menambahkan 8 aset WebP transparan resmi (`256×256`, ~40 KB total) dari `NawakAi_Mascot_Complete_Pack.zip` ke `web/public/assets/nawakai/avatars/` dan memetakan seluruh 8 ekspresi (`Ramah`, `Ceria`, `Penasaran`, `Antusias`, `Sigap`, `Hangat`, `Santai`, `Aha!`) agar jelas berbeda dengan latar lingkaran dinamis mengikuti tema aktif.
- **Sinkronisasi avatar global ke Home:** menambahkan `UserAvatar.tsx` sebagai sumber kebenaran tunggal (`localStorage` + event `nawak-avatar-updated` + `activeUserProfile.avatarPreset`) dan memasangnya pada tombol avatar kanan atas di **Home** sehingga langsung menampilkan maskot aktif tanpa perlu reload manual.
- **Audit Global Settings & Suara & Audio:** menghapus border/ring/shadow tipis pada kartu aktif **Suara & Audio** (`Model & Mesin Suara`, `Thinking Level`, `Gaya Bicara`, `Pilihan Suara`, `Aktivasi Suara`), kartu **Strategi Routing**, serta kartu palet aktif di `nawak-personalization.css`; menghapus `"Inter"` di `nawak-personalization.css`; serta menambah ruang napas di bawah pill header detail Settings mobile (`+80px`).

## [0.11.92-beta] - 2026-12-26 (Build 125)

### Ditambahkan (Fase 3 Loop Belajar Backtest)
- Kegagalan golden/live backtest harian menjadi kandidat dataset pending (dedupe, occurrences, status tinjauan manusia tidak direset) di `docs/reports/backtest-candidates.json` + ringkasan kandidat di laporan harian.
- Koreksi user lewat tombol dislike masuk `POST /feedback/corrections` sebagai kandidat dataset; auth wajib + consent memori opt-in aktif, teks diredaksi server sebelum simpan, user bisa melihat dan menghapus koreksinya sendiri.
- Migration `010_user_corrections.sql` dijalankan manual di Supabase agar koreksi persisten; kandidat masuk golden dataset hanya lewat PR yang di-ACC, tanpa self-modifying.

## [0.11.91-beta] - 2026-12-26 (Build 124)

### Ditingkatkan (Polish Tipografi, Sidebar, Capsule & Toast)
- **Profil serasi dengan Pengaturan:** mengganti font `"Inter"` pada `.nawak-profile-root` menjadi token global `var(--font-sans)` (`"DM Sans"`) untuk body/baris/input/tombol dan `var(--font-display)` (`"Plus Jakarta Sans"`) untuk judul header pill, nama profil, dan heading sheet. Mengubah `.pf-sec-label` ke Title Case (`Akun Terhubung`, dsb.), menyamakan `border-radius`, padding baris, squircle ikon (`36×36`, radius `12px`), bobot `.pf-row-title` (`500`), pill header `Profil`, serta memastikan avatar hero default menampilkan maskot bulat NawakAi sesuai tema aktif.
- **Navigasi sidebar lega & rapi:** menyetel jarak vertikal seragam (`space-y-1.5 pb-3`) agar `Riwayat` tidak mepet garis divider, tinggi pill `46px`, jarak ikon-teks `14px`, transisi `180ms` + `:active scale(0.975)` smooth, mempertahankan ikon SVG idle (outline) → active (solid filled) beserta bentuk asli **Pustaka** & **Keahlian**.
- **Capsule pill Search & Settings tanpa border:** menghapus border tipis dan bayangan pada capsule kanan bawah sidebar, mengganti dengan fill tonal solid sejajar tinggi `46px` dengan pill **Obrolan** serta area tap bulat `40px` (`:active scale(0.92)`).
- **Toast global minimalis & tenang:** memperkecil toast (`padding: 8px 16px`, `13px`, `font-weight: 500`, flat solid tanpa shadow/border), menghapus ikon centang hijau di dalam toast `SettingsViews`, `HistoryLibraryView`, dan `NgobrolView`, meredam warna menjadi `var(--md-surface-container-highest, #242429)` dengan teks kontras tinggi, serta animasi GPU-only `translate3d` + `opacity` `160ms`.

## [0.11.90-beta] - 2026-12-26 (Build 123)

### Ditambahkan (PR #136)
- **Memory consolidation terjadwal (fase 2):** trigger app maks 1x/24 jam setelah splash untuk user opt-in (hanya pesan berpola eksplisit, maks 50), sweep server best-effort tiap 6 jam selama proses hidup, lock per user + due-check, consent dicek ulang di server. Migration `009_memory_consolidation_schedule.sql` dijalankan manual di Supabase agar penanda jadwal persisten.
- **Retrieval memori lebih relevan:** ranking lexical Bahasa Indonesia (stopword, stemming ringan, sinonim terbatas, IDF, boost intent, confidence, recency decay, MMR anti-duplikat); item kedaluwarsa tidak lagi terambil.

## [0.11.89-beta] - 2026-12-26 (Build 122)

### Diperbaiki & Ditingkatkan (PR #137)
- **Menu Bahasa tunggal & terkelompok:** menghapus duplikat menu Bahasa beserta sub-layar `screenLang` di `ProfileView.tsx`, dan menata ulang halaman Bahasa di `SettingsViews.tsx` dengan kartu atas `Bahasa Pintar` (`Smart Language` pill), `BAHASA DAERAH (1)` (`JV` Basa Jawa), serta `BAHASA NEGARA (8)` dalam grouped card datar tanpa border tipis.
- **Blur popup Android WebView & smoothness global:** menambahkan state `.has-sheet` + wrapper `.pf-page-content` yang mem-blur langsung konten di belakang bottom sheet (`blur(8px) brightness(0.72) scale(0.985)`), scrim gelap tipis `rgba(0, 0, 0, 0.36)`, sheet 100% solid dengan animasi `translate3d`, serta optimasi tap/scroll smoothness global (`-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, `overscroll-behavior: contain`).
- **Sidebar full-pill & ikon SVG idle/active:** memperbarui tombol `Beranda`, `Pustaka`, `Keahlian`, `Tugas & Agen`, dan `Riwayat` agar 1 pill penuh (`nawak-nav-pill`) membungkus ikon + label sekaligus, dengan ikon SVG `22×22` outline (idle) → solid filled (active) dan bentuk asli **Pustaka** & **Keahlian** tetap dipertahankan.

## [0.11.88-beta] - 2026-12-26 (Build 121)

### Fixed
- **color-mix lama dibersihkan seluruh web/src**: seluruh fungsi campur CSS diganti fallback solid/rgba (triplet RGB token tema, campuran hex di JS), grep color-mix di web/src = 0, warna permukaan kaca/header/drawer/NawakVoice dipertahankan.
- **AppLock OLED, nav idle/active, kartu kata sandi bersama, blur profil, smooth global**: layar kunci OLED solid tanpa gradasi/kartu melayang dengan 6 titik PIN + keypad tonal, Kreasi aktif tanpa border/centang dan nav sidebar idle outline vs active filled pill tonal, PasswordStrengthCard bersama Profil Ubah Kata Sandi + Sign Up (5 segmen, 5 syarat, eye inline), scrim profil blur 12px dengan sheet solid, banner offline aman safe-area, feedback sentuh + scroll anti-lag global.

## [0.11.87-beta] - 2026-12-26 (Build 120)

### Fixed
- **Kreasi seragam cerah, toast pill, padding bawah, ikon bintang empat dihapus**: wadah ikon Images/Videos/Audio identik 48x48 radius 16 warna cerah palet aktif, toast pill kecil 1 baris solid primary, padding bawah seragam tanpa dobel, ikon bintang empat diganti ikon kontekstual di seluruh aplikasi (Nawak Santai: Smile).

## [0.11.86-beta] - 2026-12-26 (Build 119)

### Fixed
- **Profil CSS v4, error Firestore ramah, scrim portal**: CSS profil v4, update profil hanya field yang diizinkan tanpa toast JSON mentah, telepon tersimpan E.164, popup sheet dengan backdrop blur tipis via portal dan permukaan solid, tombol Keluar/Simpan flat Material 3.

## [0.11.85-beta] - 2026-12-26 (Build 118)

### Fixed
- **Footer seragam, Kreasi expressive, AppLock bertema**: ruang footer seragam semua menu, tombol acak tema dihapus dari Personalisasi, kartu Images/Videos/Audio Material 3 Expressive mengikuti palet aktif, layar NawakAi Terkunci dengan maskot + keypad PIN + biometrik bertema utama.

## [0.11.84-beta] - 2026-12-26 (Build 117)

### Fixed
- **Header Pengaturan transparan, back hierarkis, footer tipis**: header Pengaturan + submenu overlay transparan model Beranda dengan konten memudar di bawahnya, greeting Beranda tidak terangkat menimpa header, swipe/Back submenu satu tingkat (tidak langsung home), footer fade diperpendek agar kartu terakhir utuh terbaca.

## [0.11.83-beta] - 2026-12-26 (Build 116)

### Fixed
- **Personalisasi & Tema parity v4 + smooth 60fps**: CSS fixed (panah chip 30x30, Aksi & Kaca/Solid 32px, padding bawah cukup), panah kiri tersembunyi di posisi awal, scroll chip/Official passive + rAF throttle, Solid tanpa backdrop blur, ganti palet/mode instan.

## [0.11.82-beta] - 2026-12-26 (Build 115)

### Fixed
- **Teks switch Login/Buat akun**: teks di bawah tombol Log in/Buat akun lebih kecil dan menarik, kata Sign up / Log in bold warna aksen palet aktif seperti Lupa kata sandi? (pola sama di view reset).

## [0.11.81-beta] - 2026-12-26 (Build 114)

### Fixed
- **Pill suggest username sejajar satu baris**: pill saran username di form Buat akun tidak lagi bertumpuk/wrap ke baris kedua; sekarang selalu sejajar satu baris dengan ukuran seragam dan bisa digeser horizontal bila username panjang, tanpa terpotong. Auto-hide setelah dipilih tetap sama.

## [0.11.80-beta] - 2026-12-26 (Build 113)

### Added
- **Form reset/lupa kata sandi khusus**: entry "Lupa kata sandi?" yang jelas di bawah field kata sandi form Masuk membuka view reset tersendiri (email terisi otomatis dari form Masuk, kirim tautan reset Firebase, kartu sukses "Cek kotak masukmu" + pengingat folder spam, cooldown kirim ulang 30 detik, kembali ke Log in, Back Android kembali ke form Masuk), menggantikan reset inline kecil di bawah form.

## [0.11.79-beta] - 2026-12-26 (Build 112)

### Fixed
- **Login parity v4**: hero Login menampilkan 8 sapaan acak yang sinkron dengan ekspresi mata maskot (tidak mengulang sapaan terakhir, ketuk sapaan untuk berganti variasi) dan titik aksen CSS murni mengikuti warna palet aktif, menggantikan sapaan tunggal dan karakter titik yang tampil aneh di font Android.

## [0.11.78-beta] - 2026-12-26 (Build 111)

### Fixed
- **Onboarding Pilih bahasa & Palet Warna rapi**: tombol Lewati pill gelap kontras di atas maskot, Bahasa Pintar (AUTO) di atas dengan Bahasa Daerah (1) di atas Bahasa Negara (8) tanpa lingkaran radio dan check badge hanya pada kartu aktif, serta Palet Warna onboarding memakai komponen Personalisasi & Tema yang sama (mode Sistem/Terang/Gelap, filter pill, carousel Official 3, grid 13 palet, drawer Material You live-preview) dengan footer transparan dan tombol Back/Next dinamis dipertahankan.

## [0.11.77-beta] - 2026-12-26 (Build 110)

### Fixed
- **Onboarding action bar transparan**: tombol Lewati turun agar tidak menempel status bar, action bar onboarding transparan tanpa border/shadow, tombol Back kolaps halus dan mengembang saat muncul, tombol Next fleksibel dengan tinggi minimum 52px, dan subtitle NawakVoice ellipsis satu baris.

## [0.11.76-beta] - 2026-12-26 (Build 109)

### Fixed
- **Splash mata tepat di tengah & tanpa looping**: rumus `tx = lerp(cx, 0, slideK)` dikembalikan (offset `cx` dibutuhkan karena wordmark-actor tetap memakan ruang flex kanan saat tersembunyi), `introScale` dikurangi ×0,82 agar kedua mata terlihat utuh dan seimbang di layar 20:9, dan `startWall`/`lastElapsed` dipindah ke `useRef` di luar effect sehingga timeline mata berjalan 1x secara monotonik ke zoom-out, morph, wordmark, dan exit tanpa mengulang dari awal.

## [0.11.75-beta] - 2026-12-26 (Build 108)

### Fixed
- **Splash smooth 60fps**: close-up frame 0 tepat di tengah (mata simetris, `tx * zoomK`), transform awal mengikuti rumus cover tanpa loncatan `scale(12)`, background selaras warna dasar palet splash tanpa kedip hitam, cache wordmark spans, skip penulisan DOM per fase, dan batas pixel ratio morph 2 — animasi splash lebih mulus dan anti-lag di WebView Android tanpa mengubah alur morph/wordmark/spinner.

## [0.11.74-beta] - 2026-12-26 (Build 107)

### Fixed
- **Splash frame loop**: hapus `render(0)` di dalam `frame()` yang me-reset tampilan ke frame 0 setiap frame rAF — animasi splash kini berjalan normal dari close-up full-bleed sampai lockup tanpa berkedip kembali ke awal.

## [0.11.73-beta] - 2026-12-26 (Build 106)

### Fixed
- **Splash frame 0**: muka maskot close-up full-bleed langsung tampil sejak paint pertama (transform awal `scale(12)` + `useLayoutEffect`), morph/wordmark/spinner tersembunyi di frame 0 — flash morph di awal boot hilang, morph tepat di tengah layar.

## [0.11.72-beta] - 2026-12-26 (Build 105)

### Fixed
- **Polish 5 layar**: proporsi/spacing/safe-area Splash, Onboarding, Login, Profil, Personalisasi & Tema diselaraskan (padding 16-20px, container 430px, tombol 52-54px, avatar 1:1); Profil bisa scroll, Onboarding Skip aman dari status bar, fade carousel Tema embedded dihilangkan.
- **Avatar maskot persist**: pilihan avatar tersimpan ke state global, cache per-UID, localStorage, dan Firestore (`avatarPreset`), langsung berubah di Profil & Kelola Profil dengan check tunggal pada pilihan aktif dan rollback bila ditolak. Perlu deploy `firestore.rules` agar sinkron Firebase berjalan.
- **Bug lain**: `color-mix()` di palet Login & kartu palet diganti solid, identitas hardcode di Profil dihapus, usia & bahasa tersimpan, biometrik wajib PIN, Onboarding menerapkan palet+bahasa terpilih.

## [0.11.71-beta] - 2026-12-26 (Build 104)

### Changed
- **Personalisasi & Tema**: hapus blok UI duplikat dan dead code `ProfileView` di `SettingsViews.tsx`, hubungkan 4 toggle interaksi ke `AppContext`, naikkan z-index tombol panah filter `>` di atas fade edge, serta tambahkan tombol shuffle **Acak tema** di pojok kanan header atas.
- **Login — Buat Akun**: ubah seluruh input ke rounded rectangle (`16px`, `#16161D`) dengan ikon kiri lengkap, subjudul, tombol dadu `12px` terpusat, centang lingkaran hijau untuk status username tersedia, kartu syarat sandi grid 2 kolom (`.nawak-login__pw-card`), hapus titik besar sapaan, dan tambahkan scroll aman safe-area pada sheet bawah.
- **Kelola Profil**: naikkan padding atas header (`max(20px, calc(env(safe-area-inset-top, 0px) + 10px))`), tombol pensil di sudut avatar maskot (`object-fit: contain`), ikon shield burgundy pada pill `Developer`, baris `Langganan` berikon bintang & pill burgundy, serta pisahkan `Tambahkan akun` ke section **AKUN TERHUBUNG**.
- **Onboarding & Splash Screen**: posisi aman tombol `Lewati` di bawah ikon baterai dengan bar tombol bawah solid Material 3 Expressive (`padding-bottom: calc(18px + env(safe-area-inset-bottom, 0px))`), serta bola morph Splash tetap tepat di tengah layar hingga wordmark muncul.

All notable changes to NawakAi are documented in this file.

The project is under active development. Until the first public release is formally declared, changes are tracked under **Unreleased**. Dates refer to repository activity, not necessarily public release dates.

The format follows the spirit of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.11.70-beta] - 2026-12-26

### Diperbaiki (Paritas Visual v3 All-in-One)
- **Personalisasi & Tema (tanpa double header):** menambahkan prop `hideHeader={true}` saat dirender di dalam `SettingsViews`, mengisolasi penuh CSS di bawah `.nawak-pers-root` (`pers-*`, mode `is-embedded` tanpa padding atas ganda), dan memberi fallback warna solid (`--pc-mid` / `--pc-ring`) pada `.pers-track` dan `.pers-bar` agar track kartu tema tidak pernah menjadi oval hitam di WebView Android.
- **Profil, Kelola Profil & Keamanan (isolasi ketat `.nawak-profile-root`):** menyelaraskan seluruh selector CSS ke prefix `pf-*` tanpa bocor `:root` / `html` / `body` / `.topbar` / `.m3-row`, memulihkan kartu merah destruktif `Keluar` (`.pf-signout-card`), pill `Developer` (`.pf-hero-badge`), pill hijau 1 baris `Terverifikasi` (`.pf-ok-pill`, `white-space: nowrap`), 5 ikon kiri baris `Kelola Profil`, 4 ikon kiri baris `Kata Sandi & Keamanan`, serta safe-area tombol kembali `<`. Seluruh integrasi Firebase Auth, Google native Credential Manager, biometrik, PIN 6-digit, dan multi-akun tetap utuh.
- **Login (ikon vektor SVG):** mengganti entitas emoji dadu `&#127922;` pada tombol username acak dan titik sapaan dengan ikon SVG vektor Material Rounded agar bebas ketergantungan font emoji Android.

## [0.11.69-beta] - 2026-12-26
- **Build Code**: `102`

### Fixed
- Delta All-in-One: splash watchdog 7500ms + tap-skip 2500ms tanpa kunci auth, hapus `color-mix()` (solid fallback), safe-area inset di 5 layar, isolasi CSS badge profil/personalisasi, check badge hanya pada item aktif.

## [0.11.68-beta] - 2026-12-25
- **Build Code**: `101`

### Added
- Integrasi 5 paket UI final (Splash, Onboarding, Login, Profile, Personalisasi & Tema) terverifikasi MANIFEST-SHA256; Official NawakAi kini 3 varian (Burgundy Klasik, Burgundy Emas, Burgundi) + 13 palet lain.
- Kunci Biometrik native (BiometricPrompt) + PIN 6 digit ter-hash SHA-256+salt dengan App Lock Gate dan fallback PIN.
- Ubah kata sandi Firebase (re-auth bila perlu, akun Google diarahkan ke tautan reset email), reset kata sandi cooldown 30 detik, validasi 5 syarat.

### Fixed
- Splash tidak lagi macet saat update APK: hard watchdog, pemulihan visibility/pageshow, fallback WebGL, tap-to-skip darurat, update checker ditunda setelah splash, ErrorBoundary splash.


## [0.11.67-beta] - 2026-12-25
- **Build Code**: `100`
- **Login Google native Android (PR #91)**: tombol Continue with Google di APK memakai Android Credential Manager (`GetSignInWithGoogleOption`) menghasilkan ID token Google yang diteruskan ke Firebase `signInWithCredential` pada auth slot aktif (termasuk Tambah Akun/multi-akun), menggantikan popup Web SDK yang gagal di WebView. `app/google-services.json` project `nawakai-app` (`com.nawakai.fsw`) kini disertakan dan SHA-1/SHA-256 keystore release terdaftar di Firebase Console. Error cancel/tidak ada akun/`account-exists-with-different-credential` tampil Bahasa Indonesia tanpa hang; web tetap `signInWithPopup`.

## [0.11.66-beta] - 2026-12-25
- **Build Code**: `99`
- **Perbaikan pesan error Auth (`loginFlow.ts`)**: `mapAuthError` kini mempertahankan pesan Bahasa Indonesia spesifik dari adapter Firebase (tidak lagi menelan semua error menjadi `Login gagal. Coba lagi.`).

## [0.11.65-beta] - 2026-12-25
- **Build Code**: `98`
- **Hotfix Login Android (Google popup hang & status username)**: mencegah tombol login macet di `Memproses…` pada APK Android dengan memguard `signInWithGoogleFirebase` saat berjalan di Capacitor native (tanpa `google-services.json`), membungkus `google()` & `submit()` di `LoginView.tsx` dengan `try/finally`, serta menambahkan urutan pembatalan `checkSeq` agar respons cek username lama tidak menimpa username yang sedang diketik.

## [0.11.64-beta] - 2026-12-25
- **Build Code**: `97`
- **Aktivasi Firebase live `nawakai-app` + audit isolasi multi-akun (PR #90)**: menyambungkan build Web & APK Release CI langsung ke project Firebase **`nawakai-app`** (database `ai-studio-nawakaivnext-1514059f-6987-4d2c-a8d8-bdc98e6a6f3c`, `firestore.rules` ter-publish & terverifikasi live, Email/Password + `localhost` authorized domain aktif, 7/7 GitHub Actions `VITE_FIREBASE_*` terkonfigurasi). Menambahkan isolasi sinkron transisi multi-akun A→B→A (`readTransitionStateForUid`), sinkronisasi `emailVerified` pada `refreshActiveClaims`, dan job CI `firestore-rules-emulator` (JDK 25, ESLint 0 error, 7/7 test emulator lulus).

## [0.11.63-beta] - 2026-12-25

- **Build Code**: `96`
- **Migrasi login ke Firebase (PR #88)**: Auth Email/Password + Google, profil Firestore realtime, username unik atomik (`@itsmefsw` direservasi untuk email developer terverifikasi), badge Developer hanya dari custom claim `role: "developer"`, menu Profil sinkron (avatar, `@username`, email/telepon/usia/langganan), tambah akun multi-akun nyata, dan Keluar/logout nyata. Firestore/Storage rules owner-only disertakan; Supabase server BFF tetap utuh. Selama env `VITE_FIREBASE_*` kosong app berjalan mode interim lokal sehingga pengguna lama tidak terkunci; aktivasi penuh menunggu setup Firebase Console (provider Email/Password + Storage, Android app `com.nawakai.fsw` + SHA, `google-services.json`, env build) dan bootstrap Developer lokal.

## [0.11.62-beta] - 2026-12-25

- **Build Code**: `95`
- **Palet global 16 + Burgundy Official (PR #79–#80)**: `burgundy_klasik` dan `burgundy_emas` sebagai warna Official NawakAi terpisah dari 14 palet lain; pilihan warna Settings jadi kartu 2 kolom identik onboarding (section Official + badge OFFICIAL); Palet Maskot Android 17 dihapus total sehingga satu sistem warna global yang berlaku.
- **Entry flow Splash → Login → Onboarding → Beranda (PR #81–#83)**: gerbang masuk tunggal dengan `isAuthResolved` (tanpa kedip Login), sesi Supabase client dicek selama splash, `onboardingCompleted` tersinkron ke profil Supabase + cache per userId + retry offline, replay onboarding aman tanpa menurunkan status akun. Layar Login port persis preview ACC (maskot mengintip, mata reaktif 27 ekspresi, username `@` dengan saran/dadu/status ketersediaan via RPC, meter kekuatan password) dan Onboarding port persis preview ACC (4 fitur unggulan beranimasi NawakVoice/NawakImage/NawakVideo/NawakAgent, setup hanya bahasa + warna Official). Migrasi `006_user_profiles_onboarding.sql` dan `007_profiles_username.sql` disertakan di repo untuk dijalankan manual di Supabase; tanpa env `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` app berjalan mode interim sesi lokal.
- **Back button + splash fullscreen (PR #84)**: Back entry-aware (root Beranda minimize, Onboarding tidak kembali ke Login, replay kembali ke Pengaturan), splash final morph di lockup tanpa bounce, system bar immersive selama splash, root `100dvw × 100lvh` + sizing muka cover `max(...)` untuk fullscreen S21 Ultra.
- **Launcher 16 palet (PR #85)**: 16 activity-alias ikon launcher mengikuti 16 palet global termasuk Official Burgundy, tepat satu alias aktif.
- **QA langkah 8 (PR #86)**: test kartu palet masuk script `npm test`.

## [0.11.61-beta] - 2026-12-24

- **Build Code**: `94`

### Changed
- **Hapus label internal di UI**: menghapus seluruh teks `Update APK`, `Build **`, dan `(**)` dari tampilan UI aplikasi (`SettingsViews.tsx`, `AboutHelpView`, subtitle pencarian, dan footer modal masukan) dengan tetap mempertahankan `versionCode = 94` di `app/build.gradle.kts`, `intentRouter.ts`, dan `tokens.ts`.
- **Perombakan kartu `App Updates` (`Tentang NawakAi`)**: menyisakan **1 indikator unduhan tunggal** berupa animasi **circular wave SVG+CSS** (GPU-accelerated, `var(--md-primary)`) pada pill kanan teks `App Updates` dengan 5 state mulus (`Up to Date`, `Memeriksa...`, `Unduh`, `circular wave XX%`, dan centang selesai pasang). Menghapus linear progress bar kedua, menghapus persen pada tombol bawah (`Periksa Update Sekarang`), serta menghapus kartu `Aplikasi Android (Capacitor) · Native APK`.
- **Ganti ikon menu `Keahlian` di drawer**: mengganti `LayoutGrid` dengan komponen inline SVG `SkillsShapesIcon` (4 bentuk geometris stroke-only: belah ketupat, segitiga, lingkaran, persegi membulat).
- **Penataan `Profil` → `Pengaturan` & search bar fixed**: memindahkan pengelompokan `Preferensi` dan `Dukungan` ke `Pengaturan` tanpa baris duplikat (halaman `Profil` fokus pada kartu identitas dan grup `Akun`), serta memindahkan search bar `Cari pengaturan` ke luar container `overflow-y-auto` agar tetap *fixed* di atas daftar dengan padding aman `env(safe-area-inset-bottom)`.

### Fixed
- **Notifikasi ganda update APK Android (`NawakSystemPlugin.kt`)**: menyatukan ID notifikasi ketersediaan update dan progres download ke 1 ID (`OTA_NOTIFICATION_ID = 4202`), membatalkan ID lama `4201`, menjaga `.setOnlyAlertOnce(true)`, menambahkan throttle progres (`≥3%` atau `≥700 ms`, selalu kirim `0%` & `100%`), serta melakukan dedupe notifikasi `"Update tersedia"` per versi via `SharedPreferences`.

### Removed
- **Fitur `Ikon Aplikasi (34 Gaya)` & 33 aset alternatif**: menghapus UI pemilih gaya ikon, state/filter `iconGroupFilter`, metadata pencarian, dan array `APP_ICON_STYLES` di `appData.ts` (resolver diarahkan aman ke `00_default_master_icon.webp`), serta menghapus 33 file `.webp` alternatif di `web/public/assets/nawakai/icons/` (seluruh 27 aset mata `web/public/assets/nawak-eyes/`, ikon launcher `res/mipmap-*`, dan ikon PWA/favicon tetap utuh).

## [0.11.60-beta] - 2026-12-24

- **Build Code**: `93`
- **NawakVoice realtime + suara desain (PR #75)**: stream delta nyata BFF Groq-first, chunk TTS pertama dari klausa pendek, prefetch audio paralel, subtitle sinkron audio, endpointing STT native dari interim stabil 650 ms, normalisasi teks lisan agar tanda baca tidak terbaca, bahasa lisan lebih luwes, dan tuning ElevenLabs lebih natural. Suara Nadia/Arga/Sena kini memakai voice hasil Voice Design owner dari master voice guide (dikonfigurasi via env Render `ELEVENLABS_VOICE_*`, terverifikasi generate live + cache).

### Changed
- **NawakVoice lebih realtime (latensi)**: jalur suara cepat kini stream delta nyata dari BFF `/chat/stream` mengikuti router Groq → Gemini → OpenRouter → OpenAI (sebelumnya OmniRoute klien lalu Gemini stream, dan `/chat/stream` sendiri menunggu jawaban penuh baru mengirim kata per kata). Chunk TTS pertama lebih kecil (klausa koma ≥18 karakter), prefetch audio dimulai paralel saat chunk masuk antrean, subtitle tampil sinkron saat audio chunk mulai diputar (bukan saat teks tiba), jeda auto-commit STT 1250→850 ms (isolation 900→700 ms), dan ElevenLabs memakai `optimize_streaming_latency=2` (model natural `eleven_multilingual_v2` dan cache per kalimat tetap; level 2 menukar sedikit kualitas prosodi demi kecepatan generate).

### Repository Maintenance
- Consolidated the NawakAi v4 asset integration guide under `docs/brand-assets/`; removed the redundant `assets/` archive/notes directory after the extracted runtime assets were confirmed in Android resources and web public assets.
- Removed verified unused UI components, duplicate launcher PNG exports, inlined splash contour JSON, and the empty root placeholder.
- Audited and documented the two server roles without changing runtime behavior: repository-root `server.ts` remains the canonical BFF/API server, while `web/server.ts` is the legacy Gemini-only local preview fallback still targeted by the web package's `dev`/`start` scripts.
- Closed outdated Dependabot pull requests #4–#12 as superseded by `main`.


### Changed
- **Perbaikan UX NawakNgobrol & NawakStudio (Hasil Uji APK):**
  - Mempercepat respon *fast_agent* di **NawakNgobrol** dengan menghapus jeda buatan dan menyembunyikan accordion langkah proses/fallback serta label teknis `OmniRoute` (tampilan proses detail hanya untuk **NawakStudio**).
  - Menyatukan *suggestion pills* menjadi 1 baris *themed carousel* di bawah grid 2×2 baik di **NawakNgobrol** maupun **NawakStudio** (menggabungkan *pill* kapabilitas Android/Web/Game 2D bersama *dynamic pills* dan mempertahankan *attachment chip* `×` di dalam *chatbox*).
  - Menghapus modal **Project Wizard** 4 langkah di **NawakStudio** agar pengguna langsung mengetik → kirim.
  - Mengubah komposer dan tombol `+` menjadi permukaan solid bertema dengan `overflow-hidden`/`min-w-0` agar chip & teks multiline tidak mendorong tombol `+` keluar layar.

### Changed (Sebelumnya)
- **Pembaruan Status Milestone Phase 0–7 & Pemisahan Backlog Lanjutan (`milestones.md`, `phase-1-implementation-backlog.md`, `NEXT-FOCUS-BACKLOG.md`, `README.md`):** Mencatat penyelesaian seluruh **Phase 0 – Phase 7** cakupan aplikasi klien Android/Web Hybrid, gateway AI lokal, dan CI/CD hingga `v0.10.15-beta` (`Build 32`), sekaligus memisahkan item yang belum dikerjakan (backend produksi, *remote build worker*, uji perangkat fisik, orkestrator server, dan audit keamanan/rilis publik) ke dokumen tersendiri [`docs/roadmap/NEXT-FOCUS-BACKLOG.md`](docs/roadmap/NEXT-FOCUS-BACKLOG.md).

## [0.11.59-beta] - 2026-12-24

- **Build Code**: `92`
- **Smart Multi-Provider LLM Router + Circuit Breaker (server BFF)**:
  - Router chat/planner kini berprioritas otomatis **Groq → Gemini (`gemini-3.5-flash-lite`) → OpenRouter (model gratis) → OpenAI (`gpt-4o-mini`) → OmniRoute**, dapat diatur lewat `LLM_PRIMARY_PROVIDER` (`auto|groq|gemini|openrouter|openai|omniroute`). Adapter Groq/OpenRouter OpenAI-compatible baru di `server/omnirouteClient.ts`; kontrak API frontend (`chat/completions`, `chat/stream`, orchestrator) tidak berubah, dan jalur vision tetap Gemini → OpenAI → OmniRoute.
  - **OmniRoute nonaktif secara bawaan**: hanya dipakai bila `OMNIROUTE_ENABLED=true` dan `OMNIROUTE_BASE_URL` terisi; selain itu dilewati sepenuhnya (0 ms) di chat, planner, riset, dan gambar — tidak ada lagi penantian ~4,5 detik untuk HTTP 503 `ALL_ACCOUNTS_INACTIVE`.
  - **Circuit breaker per provider**: gagal 429/502/503/timeout → cooldown 60 detik, 401/403 → 5 menit; request berikutnya langsung melompat ke provider sehat. Sukses membersihkan cooldown.
  - Konfigurasi baru di `server/config.ts` + `.env.example`: `GROQ_API_KEY/BASE_URL/MODELS`, `OPENROUTER_API_KEY/BASE_URL/MODELS` (kunci hanya di server). Diagnostics `/api/bff/v1/health` dan `/api/bff/v1/diagnostics/llm` menampilkan boolean `groqConfigured`/`openRouterConfigured`/`geminiFallbackConfigured`/`openaiFallbackConfigured`/`omniRouteEnabled`, urutan prioritas aktif, dan status cooldown tiap provider tanpa membocorkan nilai key.
  - Unit test baru `server/__tests__/llmRouterPriority.test.ts` (prioritas, skip OmniRoute, cooldown) dan penyesuaian tes fallback lama ke perilaku router baru.

## [0.11.58-beta] - 2026-12-24

- **Build Code**: `91`
- **NawakVoice Benar-Benar Mengerjakan Tugas (PR #71, ter-merge sebagai PR #72 setelah resolusi konflik dengan v0.11.57-beta)**:
  - Perintah kerja suara kini dieksekusi lewat pipeline NawakNgobrol yang sama: buat/edit gambar, buat video (blueprint sutradara jujur selama provider render belum terkonfigurasi), buat PDF/dokumen, ringkas dokumen, rencana tugas, riset web bersitasi, Studio Builder, Kanvas, dan Belajar Terpandu.
  - Hasil tampil di kartu hasil NawakVoice (pratinjau gambar/video, unduh, detail), tersimpan ke Pustaka, transkrip, dan riwayat, dengan konfirmasi lisan.
  - Toggle Function Calling OFF = tugas tidak dieksekusi (dijelaskan lisan); Auto Function Response OFF = hasil tampil tanpa dibacakan; Pencarian Web OFF = riset tidak jalan. Edit file/foto butuh lampiran nyata, tindakan destruktif tidak auto-jalan, dan menu bisa dibuka via suara.

## [0.11.57-beta] - 2026-12-24

- **Build Code**: `90`
- **Tema Terpadu, Burgundi, Palet Maskot Hidup, Redesign Settings Sheet & Subtitle Teleprompter**:
  - **Sinkronisasi Tema Umum ke NawakVoice**: Menghapus section "Dynamic Color NawakVoice" di `VoiceSettingsSheet.tsx`; `resolveVoicePalette` dan `deriveVoiceThemeVars` kini selalu menurunkan token warna (`--g1`, `--g2`, `--g3`, `--glow`, `--accent`, background Light/Dark) langsung dari tema umum aktif termasuk Material You wallpaper seed.
  - **Palet Warna Burgundi**: Menambahkan tema `burgundy` (`#4A0E23` / `#7B1E3A` / `#B23A5A` / highlight rose-blush `#F2B6C6`) ke `OFFICIAL_V4_COLOR_THEMES`, `MATERIAL_YOU_WALLPAPER_SEEDS`, dan mapping NawakVoice Light/Dark berkontras WCAG AA.
  - **Palet Maskot Android 17 Aktif**: Menghubungkan `root.dataset.nawakPalette` ke token CSS `--nawak-mascot-*` dan `--md-voice-orb-*` secara instan untuk seluruh 6 preset (`Samudra`, `Sakura`, `Zamrud`, `Amber`, `Plasma`, `Burgundi`) plus `Otomatis Sistem`.
  - **Redesign Pengaturan Audio & Live (M3 Expressive)**: Menghapus blok textarea "System Instructions" (perilaku karakter anti-AI otomatis dari `voiceCharacters.ts` tetap aktif) dan mengganti seluruh styling gelap hardcoded dengan token adaptif Material You / M3 Expressive (`--md-surface-container-low`, `--md-surface-container`, `--md-primary-container`, `--md-on-surface`, `--md-on-surface-variant`) tanpa divider kasar dan tanpa Global Toast.
  - **Subtitle Teleprompter Bergulir**: Menaikkan posisi blok subtitle agar lebih lega di atas mata maskot dan menambahkan efek teleprompter vertikal (`mask-image` pudar atas, animasi `translateY + opacity` easing `cubic-bezier(.22,1,.36,1)`) bergantian halus antara `NAWAKAI` dan `KAMU`, tetap hormati `prefers-reduced-motion`.

## [0.11.56-beta] - 2026-12-24

- **Build Code**: `89`
- Audit Pengaturan Audio & Live: pilihan Model & Mesin Suara, System Instructions, dan Thinking Level kini berpengaruh nyata di kedua jalur suara; Isolation memakai constraint mikrofon, Kecepatan berlaku untuk audio hasil generate, pilihan perangkat audio web sungguhan, dan toggle Pencarian Web menggerbang/memici riset suara (PR #68).
- Audit menu Images: subjek visual selalu masuk prompt, @Style diekspansi di server, hasil gambar di-cover-crop ke rasio persis, Gambar HD upscale 2x + penajaman di perangkat, koleksi dilabeli template contoh, dan Bagikan menyertakan rasio + gaya (PR #69).

## [0.11.55-beta] - 2026-12-24

- **Build Code**: `88`
- **NawakVoice v14 Patched (Spec Terkunci)**:
  - **Hapus Pill `.nv14-speaker-label`**: Label pembicara (`NAWAKAI` / `KAMU`) kini berupa teks dinamis uppercase bersih tanpa border, background pill, box-shadow, atau titik dot (`::before`).
  - **Auto-Hide `.nv14-text-row` Mengikuti Status Mic**: Kotak ketik otomatis tersembunyi (`opacity: 0`, `max-height: 0`, `pointer-events: none`, `blur()`, `tabIndex={-1}`) saat mic/sesi aktif atau state berada di `listening`, `thinking`, maupun `speaking`. Hanya terbuka saat `idle` ketika tombol keyboard ditekan, dan menutup otomatis saat mic diaktifkan atau pesan dikirim.
  - **27 Mata Asli WebP Transparan (`webp-white/`)**: Menambahkan 27 aset mata asli ke `web/public/assets/nawak-eyes/`, menonaktifkan rendering CSS `.nv14-eye-capsule` / `.nv14-eye-arc`, dan menggantinya dengan `<img className="nv14-real-eye-img" />` lengkap dengan preloading, fisika lean/gaze/breath/kedip cepat (`scaleY(0.07)`), variasi `idle`/`relaxed`/`listening`/`speaking`, reaksi *poke* 3 tahap, serta status error ringan.
  - **10 Thought Bubble SVG Intent & 9 Karakter Suara**: Menyelaraskan ikon SVG `cuaca` (awan + matahari) dan `cerita` (buku terbuka) beserta pasangan WebP untuk seluruh 10 intent, serta menambahkan metadata `pitchSemitones` exact untuk 9 kombinasi karakter suara (`Nadia`/`Arga`/`Sena` × `Santai`/`Fokus`/`Malam`).

## [0.11.54-beta] - 2026-12-24
- **Build Code**: `87`
- **Redesign NawakVoice Mockup v14 (Parity 100%)**:
  - **Dynamic Color System**: Menambahkan `web/src/styles/nawakvoice-v14.css` dengan 4 palet exact v14 (`ungu`, `samudra`, `hijau`, `terracotta`) yang tersinkron dengan tema light/dark (`--g1`, `--g2`, `--g3`, `--glow`, `--accent`, `--eye`, dll.) serta disimpan di `settings.voicePalette`.
  - **Header Pill & Voice Dock**: Merapikan header simetris `44px 1fr 44px` dengan pill aktif `Gaya · Thinking Level` di tengah, serta `voiceDock` dengan cincin aktif, tombol `kbBtn` / `closeBtn` spring staggered, dan `textRow` pill.
  - **Eye Mascot & Expression Pack (`VoiceOrb.tsx`)**: Menerapkan hierarki penuh v14 (`halo`, `ring1`, `ring2`, `orbit`, 6 `sparkle`, `eyeShadow`, `thoughtBubble` dengan icon SVG `currentColor` per intent, `eyesLean -> eyesGaze -> eyesBounce`) dengan fisika pegas rAF, gaze tracking, kedip natural ganda, poke bounce, dan baseline `santai` / `fokus` / `malam`.
  - **Subtitle Karaoke Chunk Pendek & 9 Profil Suara**: Menyamakan algoritma `chunkSubtitle` (maks 7 kata, pecah di akhir kalimat >=4 kata, rebalance orphan), memuat `Plus Jakarta Sans` bobot `400;500;600;700;800`, melengkapi 9 profil karakter suara (`Nadia`/`Arga`/`Sena` × `Santai`/`Fokus`/`Malam`) beserta aturan anti-AI lisan, tombol `Dengarkan contoh suara`, ringkasan konfigurasi, dan tanpa Global Toast floating pill.

## [0.11.53-beta] - 2026-12-24

- NawakVoice v14: pill header tengah atas Gaya Bicara + Thinking Level, mata ditelusuri ulang dari expression pack resmi, subtitle Plus Jakarta Sans chunk pendek bergantian karaoke (PR #66).
- Suara lebih natural: model bawaan eleven_multilingual_v2, voice bawaan Matilda/Charlie/River, pengaturan stability/style diturunkan (PR #66).

## [0.11.52-beta] - 2026-12-24

- NawakVoice: mata putih di mode gelap, mic idle tanpa efek, satu panggung teks karaoke di atas mata (PR #64).
- Suara hasil generate ElevenLabs dengan cache kalimat tiga lapis dan karakter 9 kombinasi Nadia/Arga/Sena x Santai/Fokus/Malam; fallback Azure Speech bila terkonfigurasi, lalu suara perangkat (PR #64).
- Perbaikan koneksi suara langsung di aplikasi native (root BFF absolut) (PR #64).

## [0.11.51-beta] - 2026-12-24

### Changed
- **Redesign NawakVoice Mata Berekspresi (PR #62)**: Layar suara kini menampilkan mata kapsul maskot langsung di tengah tanpa intro dan tanpa efek pixel, bentuk mengikuti expression pack (proud/blissful idle, curious mendengarkan, deep-thinking berpikir, happy ^ ^ berbicara, surprised saat diketuk), spring-physics dengan pandangan mengikuti sentuhan, kedip natural, reaksi amplitudo, dan glow dynamic color. Greeting mengikuti waktu dan teks jawaban tampil di atas mata; pill audio/status dan teks di atas mic dihapus. Bubble icon berpikir mungil muncul di kanan/kiri mata bergantian mengikuti perintah (ide, tanya, riset, musik, cuaca, kode, gambar, dokumen, cerita, hitung). Thinking Level mengubah rantai berpikir, urutan ekspresi, dan detail jawaban; Gaya Bicara + Pilihan Suara memengaruhi pitch/rate suara (Nadia ~1.10, Arga ~0.85, Sena ~0.95 lebih pelan). Kontrol mic tengah tanpa pause dengan halo redup saat tidak aktif dan vivid dynamic-color saat aktif; keyboard + X spring-in dan auto-hide ~3,5 detik. Logika suara/routing/settings tidak berubah.

## [0.11.50-beta] - 2026-12-24

### Changed
- **Redesign NawakVoice Fullscreen Orb Partikel (PR #60)**: Layar suara kini fullscreen dan bersih — gear pengaturan kanan atas, tombol X kiri bawah, mic kanan bawah, transkrip minimal 2 baris yang bisa diketuk untuk diperluas. Di tengah ada bola partikel pixel 850 titik yang bereaksi terhadap keadaan: mengembang mengikuti suara saat mendengarkan, mengerut-berputar saat berpikir, berdenyut saat berbicara, dengan warna dynamic color mengikuti palet tema aplikasi (light/dark). Logika suara dan routing tidak berubah.

### Fixed
- **Reframe Gambar Isi Penuh + Anti Blok Dobel + Mode Alat Tidak Nyangkut (PR #59)**: Mengubah rasio gambar kini default mengisi penuh frame dengan crop tengah tanpa bar blur (toggle "Latar blur" tetap tersedia di editor bila subjek tidak boleh terpotong); blok kode identik yang berurutan dari jawaban model tidak lagi tampil dobel; mode alat (mis. Buat Video) dibersihkan setelah kirim dan lampiran dokumen membatalkan mode media lama.

## [0.11.49-beta] - 2026-12-24

### Added
- **Vision Foto di NawakNgobrol (PR #56)**: Foto/Kamera lampiran kini benar-benar dikirim ke model (downscale maks 1568px, maks 4 gambar, ~4 MB per gambar) dengan routing vision Gemini → OpenAI → OmniRoute; gambar yang dilewati atau gagal dinyatakan jujur, tidak ditebak. Terverifikasi live di produksi: gambar lingkaran merah dikenali benar dalam ~6 detik.
- **Smart Nawak Agent Berpengaruh Nyata (PR #57)**: Toggle Labs tidak lagi sekadar label. ON: blok personalisasi (nickname, bahasa, zona waktu, gaya respons), histori percakapan 14 turn, pertanyaan ambigu/rumit lebih peka naik ke Mode Berpikir, dan memori pribadi hanya dipakai bila opt-in memori juga menyala. OFF: tanpa personalisasi, histori 4 turn, routing standar.

### Fixed
- **Isi Lampiran Benar-Benar Dibaca + Anti-Mengarang (PR #54)**: Format teks/kode dibaca di klien; DOCX/XLSX/PDF-teks diekstrak server tanpa dependensi baru; isi masuk prompt dengan batas aman, Pustaka tidak lagi hanya 80 karakter, batas 10 MB per file, dan lampiran yang tidak terbaca dinyatakan eksplisit agar model tidak mengarang isinya.
- **Belajar Terpandu & Kanvas Tidak Lagi Ditolak Verifier (PR #55)**: Verifier kini menilai intent learning/canvas dengan kriteria strukturnya sendiri, budget model untuk jawaban terstruktur diperlonggar, dan kegagalan total provider dicoba sekali lagi dengan prompt ringkas sebelum menyerah. Terverifikasi live: prompt fotosintesis dijawab langkah demi langkah dalam ~12 detik.

### Changed
- **Workflow Umum di README (PR #53)**: Gambar workflow README diganti infografik berbahasa umum untuk publik, dengan catatan status yang jujur (termasuk `@BuatVideo` yang masih blueprint).

## [0.11.48-beta] - 2026-12-23

### Changed
- **Verifier Benar-Benar Memblokir (PR #47)**: Sitasi riset yang hilang dan struktur Mode Berpikir yang lemah kini error yang memicu loop perbaikan. Gerbang akhir: keluaran terblokir (kebocoran kredensial, placeholder belum selesai, istilah internal, terlalu pendek) diganti teks aman berbahasa Indonesia, sedangkan keluaran terdegradasi setelah loop habis dikirim dengan catatan QA yang terlihat (`qaStatus: degraded`), bukan lolos diam-diam.
- **NawakVoice Sebagian Lewat BFF (PR #48)**: Suara ringan tetap jalur cepat langsung demi latensi; perbandingan/keputusan/`@Berpikir` masuk Mode Berpikir BFF dan isyarat riset masuk jalur riset BFF, memakai prompt dan verifier yang sama dengan NawakNgobrol. TTS membacakan ringkasan inti, transkrip menampilkan jawaban penuh plus label jalur, dan kegagalan BFF jatuh jujur ke jalur cepat.
- **Presedensi Intent + Heuristik Canvas/Learning (PR #49)**: Satu urutan prioritas di klien dan server (skill/@mention > media/tool eksplisit > riset eksplisit > canvas/learning kuat > Mode Berpikir > chat ringan). Prompt draf/artikel/surat kini terdeteksi sebagai `canvas` dan ajari/tutorial/kuis sebagai `learning` tanpa skill aktif, dengan template `nawak-draf-dokumen` dan `nawak-belajar-bertahap`; intent dari planner diteruskan sampai template, tidak lagi dibuang.
- **Chat Ringan Memakai Memori Opt-In (PR #50)**: Chat `fast_agent` kini menyuntikkan maks 3 item memori relevan hanya bila login, toggle opt-in menyala, dan consent server aktif; tamu tidak pernah, consent yang dicabut langsung memblokir, dan kegagalan pengambilan memori tidak menggagalkan chat. Tidak ada ekstraksi memori otomatis baru.
- **Repo Dirapikan (PR #38–#41)**: Wording prototype/demo/phase-1 dibersihkan dari README dan kode (`demoData.ts` → `appData.ts`), dokumen phase-1 lama diarsipkan ke `docs/archive/`, roadmap diperbarui sesuai status nyata, dan direktori klien `prototype/phase-1-web/` diganti nama menjadi `web/` (termasuk konfigurasi Render). Kunci localStorage lama sengaja dipertahankan agar data pengguna di HP tidak hilang.

## [0.11.47-beta] - 2026-12-23

### Fixed
- **Payload Cloudflare flux-1-schnell diperbaiki** berdasarkan error live produksi: skema model hanya menerima `prompt`/`steps`/`seed`, sehingga `width`/`height` dan retry `num_steps` ditolak HTTP 400. Generate kini mengirim `prompt` + `steps: 4`, retry prompt-saja.
- **Riset Bing RSS memakai locale Indonesia** (`cc=ID&setlang=id-ID&mkt=id-ID`) agar hasil dari server luar negeri tetap relevan untuk kueri Indonesia.

## [0.11.46-beta] - 2026-12-23

### Fixed
- Fallback gambar berlapis: setelah Cloudflare dan OmniRoute, pembuatan dan penyuntingan gambar kini mencoba Gemini (`GEMINI_IMAGE_MODEL`, bawaan `gemini-2.5-flash-image`) lalu OpenAI (`OPENAI_IMAGE_MODEL`, bawaan `gpt-image-1`); gambar referensi untuk edit selalu diteruskan ke provider mana pun.
- Pesan error gambar jujur per provider: bila semua layanan gagal, pesan menyebut tiap provider yang dicoba beserta alasannya, bukan hanya error provider terakhir.
- Fallback riset web Bing RSS tanpa API key setelah OmniRoute search dan Gemini grounding gagal, lengkap dengan sitasi sumber nyata dan ringkasan dari hasil pencarian tersebut; `local-safe` hanya bila Bing juga gagal.

## [0.11.45-beta] - 2026-12-23

### Fixed
- `@Berpikir` kini muncul otomatis di popover mention saat mengetik `@` di NawakNgobrol; memilihnya menyisipkan teks `@Berpikir` ke composer dan mengaktifkan Mode Berpikir untuk pesan tersebut.

## [0.11.44-beta] - 2026-12-23

### Added
- **Mode Berpikir (`thinking_agent`)**: Mode penalaran di antara `fast_agent` dan `agentic_full` untuk perbandingan, keputusan, dan perhitungan, dapat dipicu isyarat analisis atau `@Berpikir`, kini tersambung end-to-end dari NawakNgobrol ke orchestrator BFF (Penyusunan rencana → Eksekusi jawaban → Pemeriksaan hasil, maks 3 loop, tanpa riset web panjang). Chat ringan tetap `fast_agent`; Studio, riset mendalam, dan aksi berdampak tinggi tetap `agentic_full` dengan catatan persetujuan.
- **Skill Registry Tunggal & Dipakai Runtime**: 14 skill bawaan kini bersumber dari `skillRegistry.ts` dengan metadata intent, mode bawaan, surface, dan template; menekan "Gunakan Skill" membuat pesan berikutnya mengikuti metadata tersebut. Tool mode/@mention eksplisit tetap menang.
- **Verifier Terstruktur & Eval Per Intent/Mode**: Pemeriksaan hasil menolak keluaran kosong, pola kredensial, placeholder belum selesai, dan istilah internal; eval luring mencakup 10 intent, 3 mode, dan kasus verifier.

### Changed
- **Planner LLM Bersyarat**: Chat ringan dan intent yang jelas tidak lagi memanggil planner LLM, sehingga cukup 1 panggilan model untuk menjawab; planner tetap jalan untuk prompt kabur, rujukan riwayat, lampiran generik, bahasa daerah/Walikan/typo pekat, dan prompt panjang. Template otomatis memakai ambang skor dan dipilih sekali.
- **Satu Transport Teks NawakNgobrol**: Jawaban teks kini tunggal lewat BFF `/chat/completions`; cabang gateway langsung dari HP/web dan proxy dihapus dari jalur teks Ngobrol. NawakVoice tetap langsung demi latensi suara.
- **Label Tahap Jujur**: Tampilan tahap memakai nama nyata (Analisis maksud, Koordinasi, Penyusunan rencana, Eksekusi jawaban/kode, Pencarian web, Konteks & memori, Pemeriksaan hasil, Antarmuka suara) dan Nawak Clone disebut 11 aspek panduan; id peran internal tidak berubah.
- **Memori Pribadi (Opt-In) Tersambung**: Toggle di Pengaturan → Privasi (bawaan mati, perlu login), endpoint memori wajib autentikasi, mematikan izin memblokir pemakaian, dan memori dapat dilihat/dihapus dari aplikasi. Penyimpanan persisten memakai migrasi `server/db/migrations/005_user_memory.sql` yang **perlu dijalankan manual di Supabase SQL Editor**; sebelum itu server melaporkan mode penyimpanan sementara secara jujur.

## [0.11.43-beta] - 2026-12-20

### Fixed & Improved (Audit Fix Pass — Build 76)
- **SQL Migration (`server/db/migrations/004_shared_conversations.sql`)**: Fixed invalid `nullable` keyword to valid PostgreSQL `null` on lines 9, 10, 13, and 15 (eliminates `ERROR 42601` in Supabase / PostgreSQL 15+); audited `001_init.sql` and `002_prompt_templates.sql` with zero syntax errors.
- **Inline Feedback Replacing Silent No-Op `showToast()`**: Kept Global Toast disabled (no floating pill) while replacing silent `showToast()` calls across `NgobrolView`, `SettingsViews`, `VoiceView`, `MediaEditorModal`, `MediaLightboxViewer`, `StudioView`, `ImagesHubView`, `VideosHubView`, `AppShell`, `VoiceSettingsSheet`, `PhotoPickerModal`, and `HistoryLibraryView` with lightweight local inline status feedback (`Tersalin`, Check icons, inline error/status chips).
- **Add Account (`Tambahkan akun`)**: Added inline `Segera hadir` / `Coming soon` badge and a dedicated bottom sheet with LIFO back support explaining Google Sign-In status and local device storage.
- **Image Pipeline & Video AI Status**: Added optional `OMNIROUTE_IMAGE_MODEL` support in `server/config.ts` and `server/imagePipeline.ts` (`/images/generations` & `/images/edits`), honest `animated: false` + `notice` metadata when `webp_anim` returns a static image, and proactive `videoProviderConfigured` health banner in `VideosHubView.tsx`.
- **Render Cold-Start Resilience & Backtest Bot**: Added 1× automatic retry on HTTP `502`/`503` in `bffClient.ts` surfacing `"Server sedang bangun dari mode hemat daya, mencoba ulang..."` inline via `AppContext` -> `NgobrolView`, plus non-fatal warm-up and transient retry hardening in `.github/workflows/backtest-bot.yml` and `server/scripts/runBacktest.ts`.

## [0.11.42-beta] - 2026-12-19

### Fixed
- **Kunci Verbatim & 1 Blok Markdown untuk Reformat Multi-Turn (`server/reasoningEngine.ts`, `server/orchestrator.ts`, `server/omnirouteClient.ts`, `server/bffRouter.ts`, `server.ts`, `AppContext.tsx`, `studioContext.ts`):**
  - Mendeteksi perintah santai/typo Indonesia (`copad`, `copas`, `format ulang`, `buat dalam markdown`, `ubah ke markdown`, `salin ulang`, `versi markdown`) sebagai tugas reformat atas jawaban asisten terakhir, tanpa memicu template acak.
  - Mengunci isi, urutan, fakta, caption, hashtag, dan label asli jawaban sebelumnya secara verbatim (`Versi 1/2/3` tidak diubah menjadi `Pilihan 1/2/3`), serta menyatukan hasil Markdown ke dalam satu blok kode Markdown utuh untuk salin sekali klik.
  - Memperluas konteks multi-turn menjadi 10–14 turn (`AppContext.tsx`: `6 -> 12` turn; `server.ts`/`bffRouter.ts`/`reasoningEngine.ts`: hingga `10–14` turn) dan mempertahankan jawaban asisten terakhir secara penuh (`24.000` karakter) di Ngobrol maupun Studio.
  - Mengunci kode/fitur lama pada revisi lanjutan NawakStudio (`MODIFY_EXISTING`) agar bagian yang tidak diminta diubah tidak terhapus.
- **Open Graph Bersih & Tombol `Salin` di Halaman Publik `/s/:shareId` (`server/shareService.ts`):**
  - Menambahkan helper `plainTextSnippet()` untuk membersihkan sintaks Markdown (`**`, `###`, `>`, backtick, tautan, fence kode, dan URL panjang), merapikan spasi, memotong rapi di batas kata, dan meng-escape aman untuk `og:title`, `og:description`, `twitter:title`, `twitter:description`, serta `<meta name="description">`.
  - Memperbarui tombol ringkas **`Salin`** di pojok kanan atas setiap kartu `<pre><code>` (tab *Obrolan* Ngobrol & *Berkas Proyek* Studio) dengan tinggi sentuh mobile nyaman dan umpan balik singkat **`Tersalin`**.

### Changed
- **Release & Verifikasi:** Bump versi `0.11.41-beta` (`74`) -> `0.11.42-beta` (`75`) dengan tetap mempertahankan OLED `#000000`, `#1e1f20`, Voice di header atas, tanpa Global Toast, splash screen CSS GPU, dan konfigurasi R8 aman (`android.enableR8.fullMode=false`, `isShrinkResources=false`).

## [0.11.41-beta] - 2026-12-19

### Added
- **Sistem Share Link Publik Read-Only untuk NawakNgobrol & NawakStudio (`004_shared_conversations.sql`, `server/shareService.ts`, `server/store.ts`, `server/bffRouter.ts`, `server.ts`, `ShareLinkSheet.tsx`, `bffClient.ts`):**
  - Migrasi SQL Supabase `server/db/migrations/004_shared_conversations.sql` untuk tabel `shared_conversations` (`id`, `surface`, `owner_user_id`, `conversation_id`, `title`, `messages`, `files`, `created_at`, `expires_at`, `is_revoked`) lengkap dengan indeks dan RLS, ditambah fallback in-memory otomatis di `server/store.ts` bila migrasi belum dijalankan.
  - Endpoint REST `POST /api/bff/v1/shares`, `GET /api/bff/v1/shares/:shareId`, dan `DELETE /api/bff/v1/shares/:shareId` dengan validasi Zod, pembatasan laju permintaan, sanitasi teks/kredensial dan penyaringan berkas sensitif (`.env`, keystore, sertifikat, kredensial), serta otorisasi pencabutan via pemilik akun atau token HMAC `X-Share-Revoke-Token`.
  - Halaman HTML publik read-only `GET /s/:shareId` bertema OLED `#000000` & `#1e1f20` lengkap dengan Open Graph meta, kebijakan CSP nonce per permintaan, escaping aman, Markdown + tombol *Salin Kode*, tombol *Salin Tautan* & *Coba di NawakAi*, serta tab *Obrolan*, *Berkas Proyek*, dan pratinjau sandbox terisolasi `GET /s/:shareId/preview` khusus NawakStudio.
  - Komponen modal `ShareLinkSheet.tsx` dengan kotak pratinjau URL publik, tombol *Salin Tautan*, *Bagikan ke...* (`navigator.share`), *Nonaktifkan Tautan*, dukungan tombol `×` & LIFO swipe-back, tanpa Global Toast, serta fallback salin transkrip rapi (`Judul` + `User:`/`NawakAi:`) bila offline atau server gagal.
  - Menambahkan aksi **`Bagikan Proyek`** di menu header `⋯` **NawakStudio** (`StudioWorkspaceView.tsx` & `StudioView.tsx`).

### Changed
- **Mengganti Total Output Mentah `nawakai://handoff` + JSON (`NgobrolView.tsx`, `StudioView.tsx`, `nativeBridge.ts`):**
  - Tombol **Bagikan** di header `⋯`, ikon bagikan per pesan, dan item menu **Bagikan Tautan Obrolan** di **NawakNgobrol** kini membuka `ShareLinkSheet`.
  - Fallback clipboard di `handoffSessionToDevice()` tidak lagi menyalin URI mentah `nawakai://handoff?...`.
- **Release & Verifikasi:** Bump versi `0.11.40-beta` (`73`) -> `0.11.41-beta` (`74`) dengan tetap mempertahankan OLED `#000000`, `#1e1f20`, Voice di header atas, tanpa Global Toast, splash screen CSS GPU, dan konfigurasi R8 aman (`android.enableR8.fullMode=false`, `isShrinkResources=false`).
- **Tindakan Diperlukan (Supabase):** Jalankan `server/db/migrations/004_shared_conversations.sql` di **Supabase SQL Editor** agar tautan bagikan tersimpan permanen lintas restart server.

## [0.11.40-beta] - 2026-12-19

### Changed
- **Redesign Halaman Tentang NawakAi + Notifikasi Update APK Android (`SettingsViews.tsx`, `NawakSystemPlugin.kt`, `nativeBridge.ts`, `AppContext.tsx`):**
  - Menyederhanakan tampilan **Tentang NawakAi** (termasuk `AboutHelpView`) meniru gaya bersih About NASHIRA: deskripsi singkat terpusat tanpa daftar kartu *Fitur Unggulan NawakAi*, kartu info ringkas 3 baris (`Version`, `Application ID: com.nawakai.fsw`, dan `Owner: itsmeferry` ke GitHub), serta 1 kartu **App Updates (Update APK)** berisi status pill, versi terpasang, waktu *Last checked*, kotak checklist *Apa yang Baru*, dan 1 tombol utama penuh (*Periksa Update Sekarang* / *Unduh & Pasang*).
  - Mengirim notifikasi native Android OS tray (`CHANNEL_APP_UPDATES`) langsung saat update APK baru terdeteksi serta menampilkan progres unduhan real-time `0%–100%` hingga status siap pasang di notification bar HP.
- **Menu Pengaturan Bersih, Header Simetris & Searchbar Statis (`SettingsViews.tsx`, `index.css`):**
  - Menghapus seluruh garis pemisah (`border-t`) antar item di dalam kartu grup Pengaturan dan Profil, menggunakan padding lembut (`p-1.5 space-y-0.5`), sudut `rounded-2xl` / `rounded-[26px]`, dan efek tekan membulat halus.
  - Menjaga judul pill **Pengaturan** tetap persis di tengah (`grid-cols-[40px_minmax(0,1fr)_40px]`, `whitespace-nowrap`) dan memindahkan searchbar **Cari pengaturan** menjadi statis di dalam alur scroll (menghapus `fixed inset-x-0` & `md:sticky md:bottom-0`).

### Fixed
- **Proyek Studio Tersemat Masuk ke "Disematkan" (`AppShell.tsx`):** Menggabungkan obrolan tersemat dan proyek Studio dengan `pinned === true` ke dalam bagian **Disematkan** (ikon `Layers` + menu long-press yang sama, batas lipat maksimal 3), serta mengecualikannya dari bagian **Studio** agar tidak duplikat.
- **Audit Menyeluruh LIFO Swipe-Back / Tombol Back (`AppContext.tsx`, `AppShell.tsx`, `StudioWorkspaceView.tsx`, `StudioView.tsx`, `SettingsViews.tsx`):** Menambahkan stack riwayat rute (`routeHistoryRef`), menghubungkan `handlePopState` ke `goBack()`, dan mendaftarkan interceptor LIFO untuk seluruh modal/sheet/drawer/menu (termasuk **Berkas Proyek**, modal *Settings/Profile*, menu *Studio*, pencarian global, dan pratinjau penuh).
- **Menghapus Global Toast Popup (`AppShell.tsx`, `AppContext.tsx`):** Menghapus kapsul `toastMessage` mengambang dari UI global dan mempertahankan `showToast` sebagai no-op aman.
- **Release & Verifikasi:** Bump versi `0.11.39-beta` (`72`) -> `0.11.40-beta` (`73`) dengan tetap mempertahankan OLED `#000000`, `#1e1f20`, tombol `+` terpisah 56px, Voice di header atas, Enter = baris baru di HP, splash CSS GPU, dan konfigurasi R8 aman (`android.enableR8.fullMode=false`, `isShrinkResources=false`).

## [0.11.39-beta] - 2026-12-19

### Fixed
- **Perbaikan Menyeluruh Routing Menu Image, Deteksi 8 `@style` Tag & Payload Backend (`AppContext.tsx`, `omnirouteService.ts`, `mediaIntent.ts`, `server/imagePipeline.ts`, `ImagesHubView.tsx`, `bffClient.ts`):**
  - Membatasi regex pembersih mention di `sendMessageToConversation()` agar hanya menghapus 7 skill sistem (`@risetweb`, `@buatgambar`, `@buatvideo`, `@buatpdf`, `@ringkasdokumen`, `@studiobuilder`, `@rencanatugas`) sehingga seluruh 8 tag gaya visual (`@wrappedup`, `@evergreenfable`, `@batik-neon`, `@clay-3d`, `@editorial-glass`, `@arsitektur-tropis`, `@studio-produk`, `@anime-sinematik`) tetap utuh.
  - Meneruskan `conversationId` dari `runProgressiveReply()` melalui `sendChatViaOmniRoute()` ke `bffClient.generateImage()` dan `bffClient.editImage()`.
  - Memperbaiki `SEMANTIC_EDIT_RE` di `mediaIntent.ts` dan `server/imagePipeline.ts` agar pencocokan `@style` dipisah dari `\b` (`(?:^|\s)@[a-z0-9][a-z0-9_-]*\b`) sehingga seluruh 8 tag gaya (termasuk bertanda hubung) selalu terdeteksi sebagai `edit_image` saat gambar referensi dilampirkan meski ada petunjuk rasio seperti `9:16`.
  - Memastikan kartu **Bebas** (`img-starter-idea`) di `ImagesHubView.tsx` tetap memanggil `buildStructuredTemplatePrompt()` dan menyertakan `templateBadge` ketika `styleChipTag` bukan `'bebas'` (menggunakan `actionVerb`: `'Ubah gaya foto'` saat ada foto referensi atau `'Buat'` tanpa foto), serta merapikan label default chip ke `'gambar'` / `'bebas'`.
  - Mengubah label jujur opsi `webp_anim` menjadi **`Efek Gerak (PNG)`** dengan penjelasan bahwa output berupa gambar PNG statis berestetika gerak dinamis hingga encoder WebP animasi diaktifkan di backend.
  - Menghapus `width`/`height` dari payload JSON `/images/generations` OmniRoute (`prompt`, `n: 1`, `size`, `response_format: 'b64_json'`).
  - Menambahkan retry otomatis pada HTTP 400 untuk Cloudflare `flux-1-schnell` tanpa `width`/`height` (`{ prompt, num_steps: 4 }`) serta logging HTTP status + cuplikan error aman tanpa membocorkan token/accountId.
  - Mengganti pesan fallback mentah `HTTP_404` di `bffClient.ts` dengan pesan bahasa Indonesia yang jelas saat endpoint gambar belum tersedia di server aktif.
- **Release & Verifikasi:** Bump versi `0.11.38-beta` (`71`) -> `0.11.39-beta` (`72`), tambah unit test untuk seluruh 8 `@style` tag, Bebas card structured prompt + badge, serta konsistensi klasifikasi `mediaIntent.ts` dan `server/imagePipeline.ts`. Tetap mempertahankan OLED `#000000`, `#1e1f20`, posisi tombol Voice di header atas, splash CSS GPU, dan config R8 aman (`android.enableR8.fullMode=false`, `isShrinkResources=false`).

## [0.11.38-beta] - 2026-12-19

### Fixed
- **Fix 2 Bug Utama Studio Preview: Babel 8 Deprecated Options & Stub HTML Override (`reactPreviewRunner.ts`, `StudioPreviewStage.tsx`, `StudioWorkspaceView.tsx`):**
  - Menghapus opsi `allExtensions` dan `isTSX` dari `@babel/preset-typescript` pada `window.Babel.transform(...)` agar kompatibel dengan Babel 8 (`filename: 'App.tsx'` otomatis mengaktifkan parsing TSX tanpa error).
  - Menambahkan helper `isStubPlaceholderHtml()` untuk mendeteksi dan melewati file HTML placeholder bawaan (mis. teks judul/prompt singkat `"Web App React + Tailwind responsif..."` tanpa struktur UI/CSS/interaksi nyata).
  - Memperbarui `resolveStudioPreviewHtml(files, projectName, activeFilePath)` agar memprioritaskan `activeFilePath` yang valid (non-stub), memindai file dari **terbaru ke terlama** (`reversed`), serta mendahulukan kode React/TSX (termasuk yang tersimpan di `.html`) di atas dokumen HTML lengkap dan fragmen HTML murni.
  - Meneruskan prop opsional `activeFilePath` dari `StudioWorkspaceView.tsx` ke `StudioPreviewStage.tsx` dan `buildPreviewHtml()` serta menjaga urutan `useMemo` `srcDoc` memeriksa `isReactComponentCode(previewHtml)` sebelum `isCompleteHtmlDocument(previewHtml)`.
- **Release & Verifikasi:** Bump versi `0.11.37-beta` (`70`) -> `0.11.38-beta` (`71`), tambah unit test untuk Babel preset tanpa `allExtensions`/`isTSX`, stub override, serta prioritas `activeFilePath`, dan pertahankan config R8 aman (`android.enableR8.fullMode=false`, `isShrinkResources=false`).

## [0.11.37-beta] - 2026-12-19

### Fixed
- **Fix Studio Preview Gelap/Blank Saat Kode React TSX Tersimpan di File `.html` (`reactPreviewRunner.ts`, `StudioPreviewStage.tsx`):**
  - Memperbarui `isCompleteHtmlDocument()` agar mengembalikan `false` saat kode diawali/didominasi sintaks React/TSX (`import React`, `interface`, `export default function`, `ReactDOM.createRoot`, generic `useState<...>`) meski string/komentar memuat `<html` atau `<body>`.
  - Memperbarui urutan prioritas `resolveStudioPreviewHtml()`: (1) HTML lengkap murni yang bukan React/TSX, (2) file kode apa pun termasuk **`.html`** yang berisi React/TSX lewat `buildReactPreviewHtml()`, (3) fragmen HTML biasa tanpa `import`/`export`/`interface` dibungkus rapi dengan Tailwind CDN + `<!DOCTYPE html>` + `<body class="bg-white text-slate-900">`, (4) `null` hanya bila benar-benar belum ada kode.
  - Memakai background default aman `#ffffff` / teks `#0f172a` pada `buildReactPreviewHtml()` serta `bg-white` pada `<iframe>` di `StudioPreviewStage.tsx` (tema gelap app seperti `bg-amber-950` tetap menutup penuh layar).
  - Menambahkan indikator muat ringan `"Memuat pratinjau React..."`, kartu error kontras tinggi saat compile/runtime gagal, dan preset `@babel/standalone` `[['react', { runtime: 'classic' }], ['typescript', { allExtensions: true, isTSX: true }]]` agar `interface Product` dan generic TSX selalu ter-compile bersih.
  - Menata ulang urutan `useMemo` `srcDoc` di `StudioPreviewStage.tsx` agar memeriksa `isReactComponentCode(previewHtml)` sebelum `isCompleteHtmlDocument(previewHtml)`.
- **Release & Verifikasi:** Bump versi `0.11.36-beta` (`69`) -> `0.11.37-beta` (`70`), tambah unit test untuk TSX-in-`.html` + fragmen HTML, dan pertahankan seluruh lock (full-screen preview header bersih, histori multi-turn, OLED `#000000`, dan R8 aman).

## [0.11.36-beta] - 2026-12-18

### Fixed
- **Live React JSX/TSX Studio Preview Runner (`reactPreviewRunner.ts`, `StudioPreviewStage.tsx`, `StudioWorkspaceView.tsx`, `studioContext.ts`):**
  - Menghilangkan fallback mockup palsu (`KOMPONEN AKTIF / Pratinjau Interaktif`) saat Studio menghasilkan komponen React `.jsx`/`.tsx`/`.js`.
  - Menambahkan helper `isCompleteHtmlDocument`, `isReactComponentCode`, `transformReactSourceForPreview`, `buildReactPreviewHtml`, dan `resolveStudioPreviewHtml` dengan shim `window.React`, abaikan import CSS, `Proxy` SVG placeholder untuk `lucide-react` & pustaka ikon umum, serta konversi semua pola `export default`.
  - Membungkus `srcDoc` dengan Tailwind CSS CDN, React 18 UMD, ReactDOM 18 UMD, `@babel/standalone`, **`ErrorBoundary`** + listener `window.onerror` / `unhandledrejection` jujur (serta pesan offline jelas jika CDN gagal), tanpa background putih paksa sehingga warna tema asli aplikasi (mis. `bg-amber-950`) tampil penuh edge-to-edge.
  - Prioritas preview: **HTML lengkap → React JSX/TSX → fragmen HTML → fallback mockup (hanya bila benar-benar belum ada kode)**, dilengkapi sandbox `allow-scripts allow-forms allow-modals allow-popups` dan fingerprint remount otomatis saat kode berubah pada revisi multi-turn.
- **Release & Verifikasi:** Bump versi `0.11.35-beta` (`68`) -> `0.11.36-beta` (`69`), tambah unit test lengkap untuk `reactPreviewRunner`, dan pertahankan seluruh lock sebelumnya termasuk full-screen preview header bersih, histori multi-turn + edit inkremental, OLED `#000000`, dan R8 aman.

## [0.11.35-beta] - 2026-12-18

### Fixed
- **Otak Revisi Inkremental & Histori Multi-Turn Studio/Obrolan (`server/orchestrator.ts`, `server/omnirouteClient.ts`, `server/bffRouter.ts`, `studioContext.ts`, `StudioWorkspaceView.tsx`, `AppContext.tsx`, `omnirouteService.ts`):**
  - Menambahkan pengiriman `conversationHistory` (hingga 14 turn terakhir, merampingkan blok kode lama agar hemat token) di seluruh jalur `Studio` dan `Ngobrol`, serta menaikkan batas `history` dan `prompt` di `omnirouteClient.ts` (`36.000` karakter).
  - Menambahkan `activeProjectContext` (`projectTitle`, `activeFilePath`, `existingCode`, `fileList`) ke `/orchestrator/stream`, `/orchestrator/run`, fallback Railway OmniRoute, dan `/api/gemini/stream`.
  - Menambahkan klasifier intent **`CREATE_NEW` vs `MODIFY_EXISTING`** beserta aturan edit inkremental terkunci (mempertahankan 100% brand, palet warna, tema, tipografi, menu, harga, dan fitur lama; melarang penggantian ke template generik seperti `NawakStudio` kecuali user eksplisit meminta buat baru dari awal).
  - Menambahkan backup **Undo stack** sebelum menimpa berkas di `StudioWorkspaceView.tsx` dengan tombol **`Urungkan revisi terakhir`** agar revisi mudah dibatalkan.
- **Mode Preview Studio Full-Screen Bersih (`StudioWorkspaceView.tsx`, `StudioPreviewStage.tsx`):** Menyembunyikan tombol kiri atas Hamburger (`≡`) dan pill kanan atas Folder + Titik tiga (`📁 ⋮`) khusus saat mode `Preview` aktif agar `<iframe>` meluas edge-to-edge di atas kanvas OLED `#000000` (tetap menghormati `env(safe-area-inset-top)`), sementara pill `Chat | Preview`, device switcher, dan `Predictive Back` tetap berjalan mulus dan header normal kembali saat masuk ke mode `Chat`.
- **Release & Verifikasi:** Bump versi `0.11.34-beta` (`67`) -> `0.11.35-beta` (`68`), tambah unit test `studioContext` (`CREATE_NEW` vs `MODIFY_EXISTING`, 14-turn history, penguncian `existingCode`), dan pertahankan config R8 aman (`android.enableR8.fullMode=false`, `isShrinkResources=false`).

## [0.11.34-beta] - 2026-12-18

### Fixed
- **Fix Scroll Vertikal Macet pada Code Block & Tabel Markdown (`GeminiRichContent.tsx`, `nawakai-android17-m3-expressive.css`):** Menghapus `touch-pan-x` pada `<pre>` dan wrapper tabel markdown serta menerapkan `touch-action: pan-x pan-y; overscroll-behavior-y: auto; -webkit-overflow-scrolling: touch;` agar drag vertikal di atas blok kode/tabel langsung menggulir chat utama dengan mulus di Android WebView.
- **Tab `Obrolan | Studio` di Menu `Riwayat` (`HistoryLibraryView.tsx`, `historyFilter.ts`):** Menambahkan segmented pill dinamis `Obrolan | Studio` (dengan `layoutId="history-tab-pill"`) di atas kolom pencarian `Cari riwayat...`, mendukung pencarian, indikator pin, multi-select `Pilih`, hapus satuan/massal, dan buka langsung ke `NgobrolView` / `StudioView`, sambil menjaga header `Riwayat` tetap minimal tanpa pill aksi kanan.
- **Menu Long-Press Proyek `Studio` di App Drawer (`AppShell.tsx`, `AppContext.tsx`, `nawakai.ts`):** Menambahkan 5 aksi penuh (`Sematkan`, `Ganti nama`, `Tambahkan ke project`, `Arsipkan`, `Hapus`) untuk item `Studio` di App Drawer dengan feedback haptic, proteksi prevent-tap setelah long-press, pengurutan pin di atas, dan penyembunyian item terarsip secara persisten.
- **Perataan Header App Drawer & Dynamic Blur Gradient Fade (`AppShell.tsx`, `nawakai-android17-m3-expressive.css`):** Menyamakan `paddingTop` header App Drawer dengan baris avatar profil `F` di `HomeView` (`safe-area-inset-top + 0.625rem`), melepas box/border kaku, serta menerapkan scrim blur dinamis (`backdrop-filter: blur(14px)` + `mask-image` gradasi transparan).
- **Workflow Intent Media 4-Arah & Anti Silent Fallback (`mediaIntent.ts`, `server/imagePipeline.ts`, `server/videoPipeline.ts`, `server/bffRouter.ts`, `bffClient.ts`, `omnirouteService.ts`, `MediaEditorModal.tsx`):**
  - Memisahkan intent `generate`, `reframe_aspect_ratio`, `edit_image`, dan `generate_video` secara eksplisit serta memetakan `width`/`height` real (`1:1 -> 1024x1024`, `9:16 -> 576x1024`, `16:9 -> 1024x576`, `3:4 -> 768x1024`, `4:3 -> 1024x768`) ke Cloudflare Workers AI & OmniRoute.
  - Permintaan ubah rasio gambar (`reframe_aspect_ratio`) kini mempertahankan subjek asli utuh via smart Canvas pad-blur (dan `reframe-preserve` di server) tanpa memanggil `sd-v1-5-img2img` atau `flux-1-schnell`.
  - Menghapus silent fallback dari `edit` ke text-to-image di Cloudflare maupun OmniRoute; kegagalan provider edit kini menampilkan pesan error jujur dengan tombol `Coba lagi` tanpa mengganti foto asli pengguna.
  - Sinkronisasi forwarding `mode`, `aspectRatio`, dan `format` pada job executor dan pesan transparan saat `videoProviderConfigured === false`.
- **Release & Verifikasi:** Bump versi `0.11.33-beta` (`66`) -> `0.11.34-beta` (`67`), tambah unit test `mediaIntent` & `historyFilter`, dan pertahankan seluruh aturan permanen OLED `#000000`, tombol `+` terpisah, tombol Voice di header atas, serta R8 aman.

## [0.11.33-beta] - 2026-12-18

### Changed
- **Header Simetris Centered Title Pill (`AppShell.tsx`, `nawakai-android17-m3-expressive.css`):** Menghapus kapsul aksi kanan (toggle tema matahari + tombol biru `+ Baru`) khusus pada 4 menu (`Riwayat`, `Tugas & Agen`, `Keahlian`, `Pustaka`), dan menengahkan pill judul secara presisi via grid simetris `44px 1fr 44px` (`h-11`, `px-5`, `rounded-full`, `#1e1f20`, border `rgba(255,255,255,0.08)`, `#e6e8ec`, `font-semibold`, `whitespace-nowrap`). Header `HomeView`, `NgobrolView`, `StudioView`, `ImagesHubView`, `VideosHubView`, dan `VoiceView` tetap tidak berubah.
- **Pure Flat `#000000` OLED Canvas & Zero Ambient Glow (`NgobrolView`, `StudioView`, `StudioWorkspaceView`, `ImagesHubView`, `VoiceView`, `MediaEditorModal`, `index.css`, `nawakai-android17-m3-expressive.css`):** Menghapus seluruh top ambient radial-gradient tint, `.nawak-stream-ambient-glow` / `nawakStreamAmbientPulse`, `.nawak-ambient-layer`, serta glow latar di VoiceView & MediaEditorModal agar latar chat datar murni `#000000` tanpa bias biru-ungu.
- **Bubble Pesan User Netral `#1e1f20` & Thinking Label Tenang (`tokens.ts`, `NgobrolView`, `StudioWorkspaceView`, `VoiceView`, CSS):** Menyamakan bubble pesan user ke abu-abu gelap netral `#1e1f20`, teks `#e6e8ec`, `rounded-[24px]`, padding `14px 18px`, tanpa border di seluruh palette preset dark mode; meredupkan label `"Tampilkan proses berpikir"` ke `rgba(230,232,236,0.62)` dengan chevron tenang (`>` / `⌄`) tanpa ikon biru.
- **Composer, `+` Terpisah & Scroll `↓` Lebih Pekat Anti-Tembus:** Menaikkan opacity kapsul input & tombol `+` terpisah (`56x56`) ke `rgba(30,31,32,0.96)` (border `rgba(255,255,255,0.08)`, shadow `0 10px 28px rgba(0,0,0,0.6)`), serta tombol Scroll-to-Bottom `↓` ke solid `#1e1f20` + border `rgba(255,255,255,0.10)`. Tombol Voice tetap di header atas.
- **Release & Verifikasi:** Bump versi `0.11.32-beta` (`65`) -> `0.11.33-beta` (`66`), update unit test OLED netral, dan mempertahankan config R8 aman (`android.enableR8.fullMode=false`, `isShrinkResources=false`).

## [0.11.32-beta] - 2026-12-18

### Changed
- **Global OLED Dark Mode (`tokens.ts`, `index.html`, `AppContext.tsx`, `nawakai-android17-m3-expressive.css`, `index.css`):** Memaksa permukaan dasar mode gelap ke `#000000` (kanvas/surface), `#121417` (code block & kartu rendah), `#1C1E22` (elevated surface), `#0B0C0F` (drawer), `rgba(28,30,34,0.94)` (composer), border halus `rgba(255,255,255,0.08)`, serta teks `#E6E8EC` / muted `rgba(230,232,236,0.56)` tanpa menghilangkan aksen warna Material You.
- **Global Scrim Anti-Tembus & Tombol Scroll-to-Bottom (`AppShell`, `HomeView`, `NgobrolView`, `StudioView`, `StudioWorkspaceView`, `ImagesHubView`, `VideosHubView`, `VoiceView`, `SettingsViews`, `SkillsView`, `TasksView`, `HistoryLibraryView`):** Menyatukan gradient scrim atas `.nawak-header-scrim`, gradient scrim bawah `.nawak-bottom-scrim` / `.nawak-composer-dock-scrim`, padding bawah lebih lega, dan tombol `.nawak-scroll-bottom-btn` solid elevated (`40x40`).
- **Composer Elevated & Mobile Enter = Baris Baru Global (`composerKeyHandler.ts`, `VoiceView`, `MediaEditorModal`, dan seluruh composer):** Menyamakan kapsul composer elevated non-glassy (`min-height: 58px`, `border-radius: 30px`, `shadow`), tombol `+` terpisah `56x56` di sisi kiri luar, tombol Voice tetap di header atas, konversi input `VoiceView` ke `<textarea enterKeyHint="enter">`, serta helper `autoResizeComposerTextarea` (`42px..148px`) & `resetComposerTextareaHeight`.
- **Tipografi Respons & Code Block Flat Elevated (`GeminiRichContent.tsx`):** Menambahkan class global `.nawak-prose-body`, `.nawak-prose-heading`, `.nawak-prose-ol-num` (`#5AB4FF`, `tabular-nums`), inline code chip pill `.nawak-inline-code`, dan blok kode `.nawak-code-block` (`#121417`, `rounded-[22px]`, tanpa border keras).
- **Release & Verifikasi:** Bump versi `0.11.31-beta` (`64`) -> `0.11.32-beta` (`65`) serta tambahan unit test untuk OLED tokens dan helper `composerKeyHandler`.

## [0.11.31-beta] - 2026-12-18

### Fixed
- **Perbaikan Tombol Enter pada Keyboard Sentuh Android & IME (`composerKeyHandler.ts`, `android17Stabilization.ts`, `NgobrolView.tsx`, `ImagesHubView.tsx`, `VideosHubView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`):**
  - Menetapkan `enterKeyHint="enter"` pada seluruh `<textarea>` komposer agar Gboard / Samsung Keyboard menampilkan tombol baris baru (`↵`), serta mengabaikan submit selama komposisi IME (`isComposing` / `keyCode === 229`).
  - Memastikan tombol `Enter` pada perangkat sentuh / Capacitor Android selalu membuat baris baru (`\n`) dan hanya mengirim saat mengetuk `↑` atau `Ctrl+Enter` / `Cmd+Enter`, sementara desktop non-sentuh tetap mendukung `Enter` untuk kirim dan `Shift+Enter` untuk baris baru.
- **Auto-Resize Komposer Multi-Baris Stabil (`nawakai-android17-m3-expressive.css`):** Menyamakan tinggi kapsul `58px` hingga `148px` (textarea `42px`–`132px`), tombol `+` terpisah `56px`, dan perataan `items-end` agar tombol `+`, Mikrofon, dan Kirim tetap rapi di dasar saat teks melebar multi-baris lalu langsung menyusut kembali ke 1 baris setelah terkirim.

### Changed
- **Kanvas In-Chat OLED Hitam Murni & Gradient Scrim Anti-Teks-Tembus (`nawakai-android17-m3-expressive.css`, `NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `GeminiRichContent.tsx`):**
  - Menerapkan permukaan OLED `#000000` pada mode gelap *in-chat* **NawakNgobrol** dan **NawakStudio** tanpa mengurangi keterbacaan gelembung pengguna maupun seluruh 13 palet Material You.
  - Menambahkan *gradient scrim* atas (`.nawak-header-scrim`) dan bawah (`.nawak-composer-dock-scrim`) `pointer-events: none` agar blok kode dan konten panjang meredup halus di balik header mengambang dan komposer tanpa *blur* pada item daftar gulir.

## [0.11.30-beta] - 2026-12-18

### Fixed
- **Keselarasan Latar Chatbox Transparan & Blur Frosted (`nawakai-android17-m3-expressive.css`, `index.css`, `NgobrolView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`, `ImagesHubView.tsx`, `VideosHubView.tsx`):**
  - Mengembalikan `.nawak-composer-dock` menjadi *floating overlay* transparan di atas area gulir (`position: absolute; inset-inline: 0; bottom: 0`) dan menghapus panel gradasi/latar belakang `.nawak-bottom-fade` sehingga tampilan *idle*, *in-chat* **NawakNgobrol**, dan **NawakStudio** seragam—hanya kapsul input dan tombol `+` yang menampilkan efek *frosted blur* lembut di atas konten.
  - Menambahkan *bottom scroll clearance* dinamis pada setiap viewport gulir agar kartu, *suggestion pills*, dan pesan terakhir tetap dapat digulir bersih di atas komposer maupun *keyboard*.
- **Pill Preview & Tombol Switcher Studio (`StudioWorkspaceView.tsx`):**
  - Mengatur chip `Siap dicoba · Ketuk Preview` agar muncul hanya setelah proses pengerjaan Studio selesai, otomatis menghilang (*auto-hide*) setelah 4,5 detik, dan posisinya dipisahkan dari tombol gulir ke bawah (`↓`) agar tidak lagi bertumpukan.
  - Menampilkan pill switcher `Chat | Preview` khusus saat pengguna masuk ke mode **Preview**, serta menambahkan akses cepat ikon **Preview** di kapsul kanan atas & menu `⋯` saat di mode **Chat**.
- **Gestur Swipe Buka App Drawer (`AppShell.tsx`, `android17Stabilization.ts`, `VideosHubView.tsx`):**
  - Menghapus pembatasan gestur buka drawer di tepi `<= 28px` yang terbentur gestur navigasi sistem Android 17 dan memulihkan pengabaian `overflow-x-auto` hanya saat sudah digeser (`scrollLeft > 2`), sehingga gestur swipe pada aplikasi kembali membuka *App Drawer* dengan mulus tanpa mengganggu karusel atau *chip* horizontal.
- **Versioning (`package.json`, `package-lock.json`, `app/build.gradle.kts`, `intentRouter.ts`, `tokens.ts`, `reasoningAndRouting.test.ts`):** Bumped serentak ke `v0.11.30-beta` (`versionCode = 63`).

## [0.11.29-beta] - 2026-12-18

### Fixed
- **Chatbox Idle & Penambatan Tepi Bawah Layar (`App.tsx`, `AppShell.tsx`, `NgobrolView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`, `nawakai-android17-m3-expressive.css`):**
  - Mengubah wrapper root dari `min-h-[100dvh]` ke `h-full` + `flex-1 min-h-0` pada `AppShell` dan seluruh view imersif agar `100%` tinggi viewport terisi penuh hingga dasar layar (menghilangkan area kosong bawah `~100–217dp` di **NawakNgobrol** maupun **ImagesHubView** saat *idle*).
  - Mengalihkan `.nawak-composer-dock` menjadi *in-flow flex footer* (`position: relative; flex-shrink: 0`) dengan `.nawak-bottom-fade` tipis tepat di atasnya sehingga kotak input selalu menambat rapi di tepi bawah ketika *idle* dan terdorong bersih di atas keyboard tanpa jeda hampa.
- **Anti-Ketutup Keyboard & Anti-Bentrok Pill Saran (`MainActivity.kt`, `capacitor.config.ts`, `useAndroid17System.ts`, `NgobrolView.tsx`, `StudioView.tsx`, `SettingsViews.tsx`):**
  - Memindahkan listener `WindowInsetsCompat` di `MainActivity.kt` ke `bridge?.webView` (membaca `ViewCompat.getRootWindowInsets(window.decorView)`) agar tidak menimpa listener `SystemBars` milik Capacitor di `decorView`, melaporkan `imeBottomDp` penuh saat IME terbuka dan `bottomDp = 0` saat IME aktif, serta menghapus `resizeOnFullScreen: true` yang berkonflik di `capacitor.config.ts`.
  - Memperbarui `useAndroid17System.ts` untuk selalu menyinkronkan `insets.imeBottom`, mengkalibrasi ulang `baselineLayoutHeight` secara aman saat *idle*, mengekspor `useKeyboardOpen()`, serta menyempurnakan deteksi blur saat keyboard ditutup mulus dengan tombol Back di **NawakNgobrol** dan **NawakStudio**.
  - Menyembunyikan sementara pill `[Ngobrol | Studio]` saat komposer/keyboard aktif dan menggulirkan baris *suggestion pills* agar tetap terlihat rapi di atas chatbox ketika salah satu pill diketuk (tanpa tumpang tindih dengan kotak `+` atau kapsul input).
- **Sinkronisasi Swipe Koleksi Desain & Video dengan Menu Kategori Atas (`creativeTemplates.ts`, `ImagesHubView.tsx`, `VideosHubView.tsx`):**
  - Menyusun seluruh template **Koleksi Desain (`ImagesHubView`)** dalam satu lintasan karusel berurutan berdasarkan `IMAGE_CATEGORIES` (`buildOrderedImageCarousel`, `getImageCategoryProgress`) sehingga gestur swipe kanan/kiri langsung melintasi kategori dan otomatis menyinkronkan serta menggulirkan tab kategori atas ke tengah (`scrollIntoView`), lengkap dengan penanda `index / total` per kategori dan lompatan halus saat tab kategori diketuk.
  - Menambahkan gestur swipe horizontal lintas kategori pada **VideosHubView** beserta pemusatan otomatis tab kategori atas (`stepCategoryBySwipe`).
- **Versioning (`package.json`, `package-lock.json`, `app/build.gradle.kts`, `intentRouter.ts`, `tokens.ts`, `reasoningAndRouting.test.ts`):** Bumped serentak ke `v0.11.29-beta` (`versionCode = 62`).

## [0.11.28-beta] - 2026-12-18

### Changed
- **Splash Screen Final — `NawakAi_Splash_CSS_GPU_Bundle.zip` (`src/styles/nawak-splash.css`, `SplashBoot.tsx`, `android17Stabilization.ts`):**
  - Menerapkan `src/styles/nawak-splash.css` persis dari bundle final dengan koreografi 4.4 detik **pure CSS GPU Compositor** (kurva eksponensial 12 titik `nawakMascotZoomOut`, proporsi `--nawak-mascot-hd: min(272vw, 145dvh)`, glow indigo-cyan `opacity`-only, dan `opacity: 1` sejak Frame 0 — tanpa `<video>` dan tanpa loop `requestAnimationFrame`).
  - Memasang markup exact `.nawak-splash-root` / `.nawak-splash-glow` / `.nawak-splash-lockup` / `.nawak-mascot-slot` / `.nawak-mascot-hd` / `.nawak-splash-loader`, kalkulasi `--nawak-end-scale` & `--nawak-center-dx` saat mount & `resize`, penundaan `is-playing` maksimal `450ms` hingga aset PNG ter-decode & font siap, transisi keluar `is-exiting` (`260ms` setelah `4400ms`), fallback timeout `5200ms`, serta dukungan penuh `reducedMotion`.
  - Menghapus sisa `@keyframes` dan helper splash lama di `nawakai-android17-m3-expressive.css` dan `android17Stabilization.ts` sambil mempertahankan isolasi cold-boot (`App.tsx`) dan tema native solid `#000000`.

## [0.11.27-beta] - 2026-12-18

### Fixed
- **Zero-Lag Pure CSS GPU Splash Screen (`SplashBoot.tsx`, `nawakai-android17-m3-expressive.css`, `android17Stabilization.ts`):**
  - Menghapus seluruh animasi lirik kanan/kiri dan loop JS `requestAnimationFrame` per-frame pada splash screen; memindahkan seluruh koreografi `3.2s` ke **pure CSS `@keyframes`** (`transform` dan `opacity` saja, *ambient glow* strictly `opacity` tanpa animasi `scale`) agar berjalan langsung di GPU Compositor Thread pada 60/120fps konstan.
  - Menerapkan geometri **anti-lag scale-down**: merender kontainer maskot penuh dalam ukuran besar tajam (`fullMascotW`, sudut mata tetap aman `<= 84%` lebar viewport) lalu melakukan zoom-out (`finalScale < 1`) ke ukuran logo final, menjaga kedip 2× jernih di `220–500ms` dan `580–860ms`, geser ke lockup kiri (`1000–1620ms`), munculnya wordmark `NawakAi` (`1500–1920ms`), *loading bar* `2.5px` di bawah (`1850–3000ms`), serta *fade-out* `240ms` bersih sebelum Home tampil.
- **Cold-Boot Main-Thread Isolation (`App.tsx`):** Menunda mounting `<AppShell>`, `<HomeView>`, dan `<OnboardingFlow>` hingga `splashDone === true` sehingga main thread tidak terbebani saat animasi splash berlangsung dan tidak terjadi *ghosting* teks di atas UI Home.

## [0.11.26-beta] - 2026-12-18

### Fixed & Improved (Master Audit, Bugfix & Performance Stabilization — Android 17 / API 37)
- **Splash Screen 3-Layer GPU + Eliminasi Double Splash Native (`SplashBoot.tsx`, `MainActivity.kt`, `styles.xml`, `splash_empty_icon.xml`, `AppContext.tsx`):** Memastikan rasio pembesaran awal wajah tidak memotong sudut luar mata pada layar portrait sempit (`computeSplashLayoutMetrics`), menaikkan posisi *loading bar* putih tipis `2.5px` di atas *navigation bar* (`>= 68px`), membatasi batas aman total ke `5500ms` dengan *fade* `260ms`, menunda *warmup* IDB/jaringan berat hingga `splashDone`, serta menghilangkan *grey launcher double splash* bawaan Android 12+ via `splash_empty_icon.xml` & `onExitAnimationListener`.
- **Keyboard `@capacitor/keyboard` & Stabilitas Chatbox (`useAndroid17System.ts`, `nawakai-android17-m3-expressive.css`, `AppShell.tsx`, `MediaEditorModal.tsx`, `VoiceView.tsx`, `VoiceSettingsSheet.tsx`, `AppContext.tsx`):** Menyelaraskan `@capacitor/keyboard` + `rAF`-throttled `visualViewport` lewat helper `computeEffectiveKeyboardInset` (mencegah *double-jump* `adjustResize` sekaligus mengisi `--kb-inset` tanpa re-render React per-frame), memastikan Global Search, Media Editor, dan NawakVoice membersihkan `--kb-inset`, serta menutup/mengaburkan keyboard aktif lebih dulu pada Android Back (`hideKeyboardIfOpen`).
- **Swipe Edge-Only Drawer, Media Hub & Gestur (`AppShell.tsx`, `ImagesHubView.tsx`, `VideosHubView.tsx`, `PhotoPickerModal.tsx`, `MediaLightboxViewer.tsx`, `NgobrolView.tsx`):** Membatasi gestur buka drawer strictly ke tepi kiri (`<= 28px`, menghormati zona Predictive Back & komponen horizontal), menghapus `layoutId` pill & animasi mount Bento berulang, memperbaiki `touch-action` karusel snap, mempertahankan lampiran & draf lintas tab (**Images**, **Videos**, **NawakNgobrol**), menambah *swipe* tab **Foto ↔ Koleksi** di `PhotoPickerModal`, serta *swipe* vertikal untuk menutup `MediaLightboxViewer`.
- **Sapuan Zero-Lag 60/120Hz & Ketahanan UI (`HistoryLibraryView.tsx`, `ErrorBoundary.tsx`, `App.tsx`):** Menghapus `backdrop-blur-md` dari item grid berulang di **Pustaka** serta membungkus rute aplikasi dengan `ErrorBoundary` Material 3 Expressive.
- **Versioning (`package.json`, `package-lock.json`, `app/build.gradle.kts`, `intentRouter.ts`, `tokens.ts`, `reasoningAndRouting.test.ts`):** Bumped serentak ke `v0.11.26-beta` (`versionCode = 59`).

## [0.11.25-beta] - 2026-12-18

### Added & Changed
- **Alur Media Seamless Hub → Thread & Prompt Chip Terstruktur (`ImagesHubView.tsx`, `VideosHubView.tsx`, `NgobrolView.tsx`, `creativeTemplates.ts`, `AppContext.tsx`):** Submit dari **Images** / **Videos** langsung masuk thread **NawakNgobrol** dengan thumbnail referensi, *badge* template gaya, placeholder *shimmer* GPU progresif, tombol **`Buat Animasi / Klip`** & **`Edit`**, pill `[Gambar ×]` / `[Video ×]` dapat ditutup, *inline chips* (`[subjek ▾]`, `[@gaya ▾]`), dan `PhotoPickerModal` 2 tab (**Foto** & **Koleksi**).
- **Interactive Image Editor & Media Output Viewer (`MediaEditorModal.tsx`, `MediaLightboxViewer.tsx`, `imageEncoding.ts`, `server/bffRouter.ts`):** Editor gambar layar penuh (4 tab: **Deskripsikan**, **Ubah gaya**, **Pilih** pin koordinat, **Ubah ukuran**, *Undo/Redo*, pintasan `Ctrl/Cmd+Z`, `Esc`, dan `registerBackInterceptor`), kartu overlay 2-tombol (**⬇** & **⋮**), lightbox 3-aksi (**Bagikan · Salin · Simpan**), serta kartu *cinematic prompt* `9:16 / 60fps` jika video provider belum aktif.
- **Splash Screen GPU 3-Layer Final (`SplashBoot.tsx`, `public/splash/`):** Finalisasi koreografi splash 3-layer GPU murni 4,9 detik + penyesuaian *viewport* responsif.
- **Versioning (`package.json`, `package-lock.json`, `app/build.gradle.kts`, `intentRouter.ts`, `tokens.ts`, `reasoningAndRouting.test.ts`):** Bumped serentak ke `v0.11.25-beta` (`versionCode = 58`).

## [0.11.24-beta] - 2026-12-18

### Fixed & Changed
- **Eliminasi Lag/Stuck Android WebView pada Splash Screen (`SplashBoot.tsx`):** Mengganti redraw `<canvas>` 1129×1080 + zoom `14.5x` menjadi komposisi layer GPU `<img>` terpisah (`mascot_eyeless_ultra_hd.png`, `eye_patch_open.png`, `eye_patch_closed.png`) dengan preload + `img.decode()` tuntas sebelum frame 0, skala awal dibatasi maks. `4.5x`, serta crossfade `opacity` + `translate3d()` / `scaleY()` mulus 60/120Hz tanpa bezier CPU redraw.
- **Urutan Mata Jelas & Perbaikan Overlap `"awakAi"` (`SplashBoot.tsx`):** Memperbaiki urutan menjadi **lirik kanan (`0.00–0.65s`) → lirik kiri (`0.65–1.45s`) → kembali tengah (`1.45–1.85s`) → baru kedip 2× (`1880ms`, jeda `180ms`, `2260ms`) → zoom-out & glow (`2.60–3.30s`) → maskot geser ke kiri penuh sebelum wordmark `NawakAi` tampil dari kanan (`3.20–3.70s`) → loading bar `2.5px` (`3.65–4.70s`) → fade-out `350ms`**.
- **Full-Screen Mode Sejati Android 17 (`SplashBoot.tsx`, `app/src/main/res/values/styles.xml`, `values-night/styles.xml`, `values-v31/styles.xml`, `nawakai_v4_palette.xml`):** Root splash `fixed inset-0 w-screen h-[100dvh] bg-[#000000] z-[9999]` serta `windowBackground` & `windowSplashScreenBackground` disamakan ke `#000000`.
- **Versioning (`package.json`, `package-lock.json`, `app/build.gradle.kts`, `intentRouter.ts`, `tokens.ts`, `reasoningAndRouting.test.ts`):** Bumped serentak ke `v0.11.24-beta` (`versionCode = 57`).

## [0.11.23-beta] - 2026-12-18

### Added & Changed
- **Android 17 HD Splash Screen Bundle (`SplashBoot.tsx`, `public/splash/`, `App.tsx`, `index.html`, `vite.config.ts`):**
  - Menyalin aset HD `mascot_eyeless_ultra_hd.png`, `eye_patch_open.png`, `eye_patch_closed.png`, `eye_contours.json`, serta `splash.css` & `splash.js` ke `prototype/phase-1-web/public/splash/`.
  - Memperbarui `SplashBoot.tsx` mengikuti koreografi **4,6 detik**: gerak mata kanan → kiri → tengah dengan 2× kedipan natural (~460 ms & ~1480 ms), *zoom-out* kinetik + *ambient glow*, *wordmark* `NawakAi` memakai **`Plus Jakarta Sans`** (`wght 700`, `-0.032em`), dan **loading bar putih `2.5px`** di bagian bawah (`safe-area-inset-bottom`) yang muncul setelah teks `NawakAi` lalu terisi mulus `0% → 100%` via `transform: scaleX(...) translateZ(0)`.
  - Menerapkan optimasi zero-lag 60/120Hz: `createImageBitmap` async pre-decode dengan cleanup unmount, *cache* metrik layout di luar rAF, buffer kontur pra-alokasi, `desynchronized: true`, `contain: layout style paint`, skip redraw saat mata diam, `document.fonts.ready` dengan batas aman, `prefers-reduced-motion`, serta overlay transisi keluar `350ms` tanpa kilat putih di `App.tsx`.
- **Versioning & Parity (`package.json`, `package-lock.json`, `app/build.gradle.kts`, `intentRouter.ts`, `tokens.ts`, `reasoningAndRouting.test.ts`):**
  - Bumped ke `v0.11.23-beta` (`versionCode = 56`) dengan paritas token tema di `src/theme/tokens.ts` serta unit test rilis yang lulus.

## [0.11.22-beta] - 2026-12-17

### Added & Changed
- **Grup Menu Kreasi & Tata Letak Adaptif Android 17 (`types/nawakai.ts`, `AppShell.tsx`, `AppContext.tsx`, `App.tsx`, `i18n.ts`, `nawakai-android17-m3-expressive.css`):** Menambahkan rute `'images'` dan `'videos'` serta grup **Kreasi** (**Images**, **Videos**, **Audio**) di App Drawer dengan *tonal active pill*, *haptic* ringan, transisi Material 3 Expressive *Fade-Through* (`260ms`), penyimpanan *draft* lintas menu, *back interceptor* sistem, dan tata letak adaptif (`>= 840px` persistent rail + grid 3–4 kolom).
- **Images Creative Hub (`ImagesHubView.tsx`, `server/imagePipeline.ts`, `server/bffRouter.ts`, `bffClient.ts`):** Carousel snap horizontal berfitur kartu hero SVG, latar ambient GPU ganda, filter kategori, chip template interaktif, sheet Rasio Aspek (`1:1`, `9:16`, `3:4`, `4:3`, `16:9`) dan Format (`Gambar PNG/WebP`, `Animasi WebP`), pemilih foto kamera/galeri/Pustaka, integrasi `/images/generate` & `/images/edit`, serta *lightbox* HD + simpan ke Pustaka.
- **Videos Creative Hub (`VideosHubView.tsx`):** Bento grid asimetris 2-lebar + pasangan vertikal `4:5`, komposer + unggah *keyframe*, pemilihan rasio & format video/klip, integrasi health check `videoProviderConfigured`, serta kartu *prompt* terstruktur `9:16 / 60fps` yang langsung dapat disalin dan disimpan ke Pustaka saat layanan video belum terkonfigurasi.
- **Audio · Live & Right-Side Settings Drawer (`VoiceView.tsx`, `VoiceSettingsSheet.tsx`, `voiceStreamEngine.ts`, `nativeBridge.ts`):** *Idle hero* `Call Live` & `Stream Camera`, pill status `Menghubungkan...` → `Stream aktif` dengan penghitung waktu `mm:ss`, pemutar audio inline pada kartu transkrip, komposer bawah persisten dengan lampiran kamera, serta laci pengaturan geser kanan (Model Engine, System Instructions, Thinking Level, Device TTS Voice Picker, dan Tools toggles).

## [0.11.21-beta] - 2026-12-17
### Added & Changed
- **Pemahaman Bahasa Walikan Malangan & Bahasa Daerah Nusantara (`server/reasoningEngine.ts`, `server/promptEngine.ts`, `server/orchestrator.ts`, `prototype/phase-1-web/src/services/intentRouter.ts`, `workflowRouter.ts`, `demoData.ts`, `SkillsView.tsx`):** Menambahkan kamus normalisasi dan konteks budaya untuk Bahasa Walikan Malangan (`nawak`, `sam`, `kera`, `ngalam`, `ayas`, `umak`, `kadit`, `utab`, `kane`, `ipok`, `nakam`, `olib`, `halokes`, `helom`, `utub`), Jawa sehari-hari (`gawekno`, `golekno`, `ringkesno`, `sinau`, `dino`, `piye`, `iso ora`), Sunda (`nyieunkeun`, `pangneangankeun`), Betawi/gaul (`bikinin`, `cariin`), serta skill **Bahasa Daerah & Walikan** di katalog *Skills*.
- **NawakAi Automated Backtest Bot & Jadwal Harian (`server/evalSuite.ts`, `server/scripts/runBacktest.ts`, `package.json`, `.github/workflows/backtest-bot.yml`):** Menambahkan kategori evaluasi `walikan_daerah`, bank variasi uji acak (typo, Walikan, bahasa daerah, dan seluruh 7 `@` *skills*), verifikasi langsung `/reasoning/plan`, `/orchestrator/run`, dan maks 1 uji `@BuatGambar` PNG, laporan Markdown otomatis ke `docs/reports/backtest-latest.md`, serta workflow terjadwal harian (`08:00 WIB`) lengkap dengan ringkasan `$GITHUB_STEP_SUMMARY`, artefak 30 hari, dan notifikasi Telegram opsional yang aman.

## [0.11.20-beta] - 2026-12-16
### Fixed & Added
- **Koneksi LLM Server, Reasoning Anti-Typo & Audit `prompts.chat` (`server/config.ts`, `server/omnirouteClient.ts`, `server/reasoningEngine.ts`, `server/orchestrator.ts`, `server/bffRouter.ts`, `server/store.ts`, `server.ts`):** Mengaktifkan model Gemini Flash tier gratis yang dapat dikonfigurasi via `GEMINI_MODEL` (default `gemini-2.5-flash`) dengan *fallback* berurutan otomatis, mempercepat *timeout* OmniRoute ke `4,5 detik` disertai log kode HTTP/alasan yang aman tanpa membocorkan kredensial, memproses normalisasi typo Indonesia & *toolPrompt* bahasa Inggris di *reasoning planner* (~`6,5 detik`), mengaudit slug template `prompts.chat` di log server, serta mengganti balasan template palsu saat *offline* menjadi status galat jujur dengan tombol **Coba lagi**.
- **Stabilitas Fokus Pill Saran & Keyboard (`DynamicSuggestionPills.tsx`, `NgobrolView.tsx`, `StudioView.tsx`):** Menambahkan `onMouseDown={(e) => e.preventDefault()}` pada pill saran serta menyatukan fokus pasca-pilih ke satu `requestAnimationFrame` dengan `setSelectionRange` ke akhir teks, sambil menghormati penutupan keyboard manual oleh pengguna tanpa memantul.
- **Menu Tekan Lama Gelembung Pengguna "Salin" & "Edit" ala Gemini (`NgobrolView.tsx`, `AppContext.tsx`):** Menambahkan gestur tekan lama (~`420ms`) pada gelembung pesan pengguna di **NawakNgobrol** dengan umpan balik *haptic* dan menu pill gelap mengambang berisi **Salin** dan **Edit** (memuat pesan ke komposer dengan banner *"Mengedit pesan"* + tombol **Batal**, lalu mengirim ulang dan meregenerasi balasan dari giliran tersebut).

## [0.11.19-beta] - 2026-12-16
### Added & Changed
- **Stabilitas Keyboard & Chatbox Gemini-Style (`useAndroid17System.ts`, `nawakai-android17-m3-expressive.css`, `NgobrolView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`):** Menghilangkan efek loncat ganda saat IME Android aktif menggunakan sumber resize OS tunggal (`--nawak-keyboard-height: 0px` pada mode native `adjustResize`), menjaga kapsul komposer borderless frosted (`56px`, `28px`) tanpa perubahan scale/radius patah saat fokus, serta mempertahankan tombol `+` bulat `54px` di luar kiri yang selalu terpusat vertikal.
- **7 `@` Skill Pills Terpadu & Auto-Title Bersih (`SkillMentionPopover.tsx`, `NgobrolView.tsx`, `AppContext.tsx`, `omnirouteService.ts`):** Menyatukan `@RisetWeb`, `@BuatGambar`, `@BuatVideo`, `@BuatPDF`, `@RingkasDokumen`, `@StudioBuilder`, dan `@RencanaTugas` langsung menjadi chip pill saat dipilih atau diketik tanpa teks duplikat, sekaligus membersihkan kata awalan percakapan dan token `@skill` dari judul obrolan otomatis.
- **Reasoning Engine 5-Layer & Prompt Template Otomatis (`server/reasoningEngine.ts`, `server/promptEngine.ts`, `server/orchestrator.ts`, `server/bffRouter.ts`, `StudioWorkspaceView.tsx`):** Menghadirkan perencana intent & normalisasi prompt 5-lapisan, pemilihan template prompt kurasi otomatis berdasarkan jenis kebutuhan, penyaring istilah internal agar tidak bocor ke respons pengguna, serta mode **NawakClone 11-tahap** nyata pada workspace Studio.
- **Sinkronisasi Otomatis Pustaka & Kamera Live Layar Penuh (`AppContext.tsx`, `HistoryLibraryView.tsx`, `CameraCaptureModal.tsx`):** Setiap gambar, video, dokumen/PDF, ringkasan, dan proyek Studio otomatis tersimpan rapi di **Pustaka** dengan deduplikasi cerdas, tab filter `Video`, lightbox borderless blurred, dan kamera layar penuh berfitur flash/torch, ganti kamera, dan galeri cepat.
- **Unduhan Native Perangkat & Tuning Splash ~1.9s (`NawakSystemPlugin.kt`, `nativeBridge.ts`, `downloadArtifact.ts`, `NgobrolView.tsx`, `AppShell.tsx`, `StudioRemoteBuildPanel.tsx`, `SplashBoot.tsx`):** Menambahkan `saveFileToDevice` ke folder `Downloads/NawakAi` langsung di APK Android (tanpa melempar ke browser eksternal), memperbarui seluruh modal preview media agar bertema borderless blurred dengan tombol unduh melayang, dan menyetel tempo kedip ganda animasi Splash menjadi ~1,9 detik.

## [0.11.18-beta] - 2026-12-16
### Fixed & Changed
- **Perbaikan Media Gambar & Video Server-Client (`server/store.ts`, `server/storage.ts`, `server/imagePipeline.ts`, `server/videoPipeline.ts`, `server/bffRouter.ts`):**
  - Menyinkronkan cache lokal dan fallback metadata `attachments`/`jobs` agar permintaan `anon-preview` maupun penyimpanan Supabase tidak pernah memicu `404 FILE_NOT_FOUND` pada `GET /api/bff/v1/attachments/:id/download`.
  - Menyamakan encoding key upload/unduhan Supabase Storage dan menjaga cache biner `localBlobStore` yang terkelola.
  - Mengembalikan URL absolut (`previewUrl`, `downloadUrl`, `videoUrl`) berdasarkan origin tervalidasi serta menyertakan `previewDataUrl` instan untuk gambar <= 1,5 MB.
- **Resolusi URL Media APK & Pill `@BuatGambar` / `@BuatVideo` (`bffClient.ts`, `omnirouteService.ts`, `NgobrolView.tsx`, `AppContext.tsx`):**
  - Menambahkan `resolveBffMediaUrl` dan menerapkannya pada pratinjau gambar, modal perbesar, pemutar video, Pustaka, dan tautan unduhan agar langsung tampil normal di Capacitor APK.
  - Mengubah `@BuatGambar` dan `@BuatVideo` (saat diketik atau dipilih dari popover) langsung menjadi chip pill `Buat gambar ×` / `Buat video ×` tanpa teks duplikat, serta membersihkan awalan `@BuatGambar`/`@BuatVideo` dari gelembung pesan pengguna, prompt AI, dan pesan respons.

## [0.11.17-beta] - 2026-12-16

### Added & Changed
- **Persistent History (Anti Re-Run) + Progressive Step-by-Step Thinking (`NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `AppContext.tsx`):**
  - Membuka kembali percakapan **NawakNgobrol** atau proyek **NawakStudio** lama dari App Drawer / Riwayat kini langsung menampilkan seluruh pesan tersimpan beserta status selesai tanpa pernah memicu ulang *generate* otomatis atau panggilan API.
  - Selama pemrosesan berlangsung, **NawakNgobrol** dan **NawakStudio** menampilkan langkah berpikir progresif ala Gemini satu per satu secara berurutan (langkah sebelumnya tercentang/selesai, langkah aktif menampilkan spinner, langkah berikutnya disembunyikan hingga tiba gilirannya), lalu meringkas menjadi akordeon tertutup (*Tampilkan proses berpikir*) setelah selesai.
  - Selama proses berjalan di **NawakStudio**, chip `Files (N)` disembunyikan sementara dan baru muncul setelah generasi berkas selesai.
- **Pembuatan & Edit Gambar AI Gratis + Pembuatan Video End-to-End (`server/imagePipeline.ts`, `server/videoPipeline.ts`, `server/bffRouter.ts`, `omnirouteService.ts`, `NgobrolView.tsx`):**
  - Menambahkan integrasi Cloudflare Workers AI (kuota gratis server `CLOUDFLARE_ACCOUNT_ID` & `CLOUDFLARE_API_TOKEN`) sebagai generator gambar utama plus dukungan edit gambar dari lampiran, serta menghapus fallback placeholder SVG palsu sehingga kegagalan/konfigurasi provider ditampilkan jujur ke pengguna.
  - Menghadirkan tool **Buat video** beserta `@BuatVideo` dan endpoint asinkron `/api/bff/v1/videos/generate` + `/videos/status/:jobId` (dengan kuota `DAILY_VIDEO_QUOTA`, pemeriksaan SSRF & batas 50 MB, serta status jujur `503 VIDEO_PROVIDER_UNCONFIGURED` jika provider server belum diisi).
- **Kelola Profil & Smart App Drawer (`SettingsViews.tsx`, `AppShell.tsx`):**
  - Menambahkan sub-layar **Kelola Profil & Nama** lengkap dengan aksi **Tambahkan akun** & **Keluar**, serta menyaring sesi *"Obrolan Baru"* kosong agar App Drawer menampilkan riwayat obrolan dan proyek Studio nyata secara bersih.

## [0.11.16-beta] - 2026-12-16

### Fixed & Changed
- **Eliminasi Keyboard Double-Offset Jump di Android (`useAndroid17System.ts`, `nawakai-android17-m3-expressive.css`):**
  - Mengganti logika `baselineInnerHeight` + `delayedTimers` dengan pelacakan `maxInnerHeight` (reset otomatis pada perubahan lebar/orientasi > 20px) serta deteksi `alreadyResizedByOs = maxInnerHeight - window.innerHeight > 120`. Ketika `adjustResize` Android sudah mengecilkan viewport, `--nawak-keyboard-height` dipaksa ke `0px` sehingga chatbox tetap menempel rapi tepat di atas keyboard tanpa melompat ke tengah layar.
  - Menghapus `transition: padding-bottom` pada `.nawak-composer-shell` agar perubahan tinggi IME terasa instan tanpa animasi lompat.
- **Penyelarasan Floating Frosted Header & Menu `⋮` di NawakStudio (`StudioView.tsx`):**
  - Menyelaraskan `renderStudioHeader()` dengan `NgobrolView.tsx`: gradasi scrim atas transparan, tombol `Menu` bundar *frosted glass* di kiri, dan kapsul `[NawakVoice | MoreVertical]` di kanan tanpa teks judul tengah yang beradu dengan konten.
  - Menghadirkan dropdown Studio 5 aksi bergaya ChatGPT (`Project baru`, nama proyek aktif, `Lanjutkan di Ngobrol`, `Lanjutkan di Perangkat Lain`, dan modal `Arsip / Riwayat Project`) serta menambah *top clearance* aman pada kontainer gulir agar *"Mau bangun apa hari ini?"* tidak terpotong.
- **Peningkatan Carousel Pill Saran dengan Edge-Fade Gradient (`DynamicSuggestionPills.tsx`):**
  - Membungkus strip *pills* dengan CSS `mask-image` / `-webkit-mask-image` horizontal dinamis (`28px` fade kiri/kanan sesuai kondisi gulir) plus `ResizeObserver` dan tombol panah `<` / `>` *frosted glass* `w-8 h-8 rounded-full`.

## [0.11.15-beta] - 2026-12-16

### Fixed & Changed
- **Perbaikan Keyboard Android (IME) Menutupi Chatbox (`useAndroid17System.ts`, `nawakai-android17-m3-expressive.css`, `NgobrolView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`):**
  - Menghubungkan `--nawak-keyboard-height` secara sinkron melalui deteksi multi-sumber (`window.visualViewport`, event native `windowInsetsChanged` dari `MainActivity.kt`, plugin `Keyboard` terproteksi, dan `focusin` komposer) dengan kompensasi `baselineInnerHeight` agar bebas dari *double-offsetting* pada mode *edge-to-edge*.
  - Mengangkat `.nawak-composer-shell` secara mulus di atas papan ketik lunak (`padding-bottom: calc(max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--nawak-keyboard-height, 0px)) + 12px)`), menggunakan tinggi dinamis `h-[100dvh] max-h-full`, menambah ruang gulir bawah daftar pesan, dan menjaga auto-scroll pesan terbaru saat komposer difokuskan.
- **Penyeragaman Floating Transparent Frosted Header di Pengaturan & Profil (`SettingsViews.tsx`, `AppShell.tsx`):**
  - Mengganti header solid `sticky top-0` di **Pengaturan**, seluruh sub-menu **Pengaturan** (`Personalisasi & Tema`, `Bahasa`, `Notifikasi`, `Suara & Audio`, `Smart Routing`, `Keamanan & Privasi`, `Riwayat & Data`, `Tentang NawakAi`), serta **Profil** dengan *Floating Transparent Frosted Header* dan gradasi atas halus yang konsisten dengan **Home**, **Ngobrol**, **Studio**, dan sub-halaman utama.
  - Memberi jarak aman atas (`safe-area + 62px`) dan reset posisi gulir saat berpindah sub-menu seluler agar kartu teratas tidak pernah terpotong dan tetap menggulir halus di bawah header mengambang.

## [0.11.14-beta] - 2026-12-16

### Changed
- **Header Mengambang Transparan Terpadu Sub-Halaman (`AppShell.tsx`):**
  - Menyatukan tampilan header untuk **Keahlian**, **Tugas & Agen**, **Pustaka**, **Riwayat**, dan **Tentang** menggunakan *Floating Transparent Frosted Header* lengkap dengan gradasi atas halus, tombol `Menu` bundar melayang, pill judul terpusat, serta pill kanan `[Tema | + Baru]` yang menghindari *clipping* teks di bawah header (`safe-area + 60px`).
- **Modal "Tambah Skill Baru" & Integrasi `@mention` (`SkillsView.tsx`, `SkillMentionPopover.tsx`, `AppContext.tsx`):**
  - Menghubungkan tombol `+ Baru` di halaman **Keahlian** melalui event `nawakai:open-add-skill` untuk membuka modal Material 3 Expressive **Tambah Skill Baru** (*hidden by default*).
  - Menyediakan input **Nama Skill**, **Handle `@mention`** (otomatis *slugified*), pilihan **Kategori**, **Deskripsi Singkat**, dan **Instruksi / Prompt Skill**, lalu menyimpannya secara persisten agar langsung muncul di katalog **Keahlian** dan popover `@mention`.
- **Penyederhanaan Tombol Aksi Tunggal pada Chatbox (`NgobrolView.tsx`, `StudioView.tsx`, `StudioWorkspaceView.tsx`):**
  - Menghapus tombol gelombang suara duplikat **NawakVoice** dari dalam kapsul komposer (karena sudah tersedia di kapsul header kanan atas `[AudioLines | ⋮]`).
  - Menyederhanakan sisi kanan `.nawak-composer-capsule` menjadi 1 tombol dinamis `42×42px` (**Mikrofon** saat kosong → **Kirim** saat ada teks → **Hentikan** saat AI merespons).

## [0.11.13-beta] - 2026-12-16

### Changed
- **App Drawer Bersih & Panel Samping Membulat (`AppShell.tsx`):**
  - Menghapus pintasan `Ngobrol`, `Studio`, dan `NawakVoice` dari menu utama App Drawer sehingga hanya menyisakan `Home`, `Library`, `Skills`, `Tasks & Agents`, dan `History`.
  - Menambahkan sudut membulat kanan `rounded-r-[28px] overflow-hidden` pada panel drawer seluler serta menghapus banner OTA atas agar pengalaman layar utama tetap lega dan bersih.
- **Pencarian Sub-Pengaturan Granular & Perbaikan Highlight Kartu (`SettingsViews.tsx`):**
  - Mengganti pencarian kategori menjadi indeks sub-pengaturan granular (`SETTINGS_SEARCH_INDEX`) dengan ≥ 25 item pengaturan spesifik seperti `Mode Suara`, `Kecepatan Bicara`, `Material You`, `Bahasa`, `Gaya Bicara`, `Hapus Riwayat`, dan lainnya.
  - Memperbaiki *touch-highlight clipping* persegi panjang pada seluruh kartu `rounded-[24px]` di **Pengaturan**, **Profil**, **NawakVoice**, **Notifikasi**, dan **Tentang NawakAi** (`overflow-hidden isolate`, sudut baris awal/akhir `rounded-t-[24px]`/`rounded-b-[24px]`).
  - Memperbarui tampilan **Tentang NawakAi** dengan tampilan modern (`v0.11.13 (Build 46)`), sorotan rilis bilingual yang sinkron dengan README, dan kontrol pembaruan OTA terintegrasi yang rapi.
- **Header Mengambang Transparan & Menu Overflow Ala ChatGPT (`NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `HomeView.tsx`):**
  - Menghadirkan header mengambang transparan dengan kapsul *frosted glass* di **NawakNgobrol** (`Menu` kiri + kapsul kanan `[AudioLines | ⋮]`) dan **NawakStudio** (`Menu` kiri + kapsul kanan `[FolderOpen | ⋮]`) dilengkapi *scrim* gradasi halus dan jarak aman *safe-area*.
  - Merapikan menu `⋯` di **NawakNgobrol** ala ChatGPT (`Obrolan baru`, judul chat, `Bagikan`, `Sematkan`, `Ubah nama`, `Buka App Bubble`, `Lanjutkan di Studio`, `Cari di chat`, `Arsipkan`, dan `Hapus`) serta menghapus menu uji/duplikat (`Kembali ke Beranda`, `Uji Error`, `Pindah percakapan`).
  - Memperbarui header **Beranda** (`HomeView.tsx`) menjadi header mengambang transparan *frosted glass* yang otomatis menyembunyikan diri saat menggulir ke bawah dan muncul kembali saat menggulir ke atas, serta memperbaiki ruang atas agar tidak terpotong *status bar*.
- **Splash Screen 9:16 v2 & Silent Background APK Auto-Update (`SplashBoot.tsx`, `AppContext.tsx`):**
  - Memperbarui durasi animasi pembuka (`3400ms`), rumus `introScale` penuh layar 9:16, skala `clamp()` maskot & wordmark, serta penjadwalan kedipan dan *keyframe* kinetik versi Splash v2.
  - Mengaktifkan pengunduhan APK OTA di latar belakang secara senyap tanpa *toast* pengganggu saat startup serta langsung memicu pemasang Android native setelah APK selesai diunduh.

## [0.11.12-beta] - 2026-12-16

### Changed
- **App Drawer Polish, Kolaps Sematan & Kelancaran Scroll 60–120fps (`AppShell.tsx`, `index.css`):**
  - Mempertahankan seluruh 8 menu utama (`Home` hingga `History`) dengan sorotan aktif `rounded-full`, garis pemisah halus `1px` antar bagian, bagian **Disematkan** yang dapat dilipat (*maksimal 3 obrolan* + `Lihat selengkapnya`), serta baris obrolan satu-tombol ringan dengan penanda titik hijau untuk generasi latar belakang.
  - Menghapus `border-r` keras pada drawer mobile serta memperdalam gradasi `nawak-drawer-bottom-fade` di atas bar bawah.
- **Layar Penuh Global Search & Pencarian Pengaturan (`AppShell.tsx`, `SettingsViews.tsx`):**
  - Mengganti pencarian inline drawer dengan **Global Search Overlay Layar Penuh** yang dibuka dari tombol 🔍 pada kapsul bawah: tab filter horizontal (`Semua`, `Obrolan`, `Gambar`, `Dokumen`), daftar `File terbaru`, pencarian isi obrolan dengan *snippet* 1 baris, dan bilah pencarian mengambang di bawah dengan tombol kembali, auto-fokus, input suara, serta tombol hapus `X`.
  - Menambahkan bilah pill `Cari pengaturan` mengambang di bagian bawah halaman **Pengaturan** dengan pencocokan kata kunci sub-menu dan tampilan kosong yang bersih.
- **Skala Penuh 9:16 Portrait Intro Maskot Splash (`SplashBoot.tsx`):**
  - Menghitung `introScale` kanvas splash secara dinamis berdasarkan rasio `Math.max(vw / mw, vh / mh) * 1.58` agar maskot pembuka mengisi layar portrait 9:16 secara proporsional sebelum mengecil ke posisi logo.

## [0.11.11-beta] - 2026-12-16

### Changed

- **Kapsul Pencarian & Pengaturan di Bawah App Drawer (`AppShell.tsx`):**
  - Memindahkan tombol **Search** dari bagian kanan atas header App Drawer ke bar bawah sejajar di sebelah kiri tombol **Pengaturan**, tergabung dalam satu kapsul pill terpadu `[ 🔍 | ⚙️ ]` di sisi kanan berseberangan dengan tombol **Obrolan**.
- **Splash Screen Animasi HD 60fps Baru (`SplashBoot.tsx`, `AppContext.tsx`, `index.html`, `public/splash/assets/`):**
  - Mengganti tampilan pembuka statis dengan animasi kanvas *Kinetic Snap & Tilt* beresolusi ultra-HD 60fps lengkap dengan kedipan dua mata natural berbasis kontur vektor (`mascot_eyeless_ultra_hd.png`, `eye_patch_open.png`, `eye_patch_closed.png`), efek pendaran ambient, serta penyingkapan tipografi **NawakAi** (`Baloo 2`).
  - Mendukung *tap-to-skip* serta mode aksesibilitas *reduced motion*.

## [0.11.10-beta] - 2026-12-16

### Changed

- **Redesign UI/UX Settings, Profil, Notifikasi, Drawer & Header Beranda (`SettingsViews.tsx`, `AppShell.tsx`, `HomeView.tsx`):**
  - Menata ulang **Pengaturan** menjadi 4 kategori kartu membulat (`Umum`, `Suara & Asisten`, `Keamanan & Privasi`, `Tentang`) dengan header tombol kembali melingkar dan ikon *squircle* Material 3 Expressive.
  - Memperbarui layar **Profil** dengan Hero Card avatar 56px, ubah nama sebaris (*inline rename*), serta pengelompokan `Akun`, `Preferensi`, dan `Dukungan`.
  - Memperbarui **Pengaturan Notifikasi** dengan kartu `Notifikasi Sistem HP` (4 *toggle* terstruktur) dan `Pengaturan Lainnya`, lengkap dengan *bottom-sheet* konfirmasi `"Pengaturan Diperbarui!"` yang muncul secara langsung saat preferensi diubah.
  - Membersihkan **App Drawer** (menghapus tombol tutup `X` dan mengganti avatar kanan bawah dengan tombol cepat `Pengaturan`) serta merapikan header Beranda agar fokus pada tombol profil tanpa *toggle* tema duplikat.
- **Panel Pengaturan NawakVoice Baru (`VoiceSettingsSheet.tsx`, `VoiceView.tsx`, `voiceStreamEngine.ts`, `AppContext.tsx`):**
  - Menghadirkan *bottom-sheet* pengaturan NawakVoice (`Gaya Bicara`, preset suara `Nadia`/`Arga`/`Sena`, mode `Aktivasi Suara` `Default`/`Isolation`/`Push-to-Talk`, slider `Kecepatan` `0.8x–1.4x` 7 titik dengan badge nilai mengambang, pilihan perangkat audio & mikrofon, serta opsi `Buka Aplikasi di Mode Suara`) yang dapat diakses dari ikon *slider* kanan atas di NawakVoice maupun dari Pengaturan.
- **Unifikasi Chatbox v4 di Studio Home & Smart Scroll / Action Bar Ala Gemini (`StudioView.tsx`, `StudioWorkspaceView.tsx`, `NgobrolView.tsx`):**
  - Menyeragamkan komposer Chatbox v4 di **Studio Home** serta menyembunyikan *pill* `Chat | Preview` di **Studio Workspace** hingga asisten selesai membangun keluaran UI Android/Web yang siap dipratinjau.
  - Mengunci *auto-scroll* otomatis saat pengguna menggulir ke atas (`userScrolledUpRef`), menghadirkan tombol gulir ke bawah *frosted glass* tanpa border (`38×38px`) di atas komposer pada **Ngobrol** dan **Studio**, serta menyelaraskan urutan bar aksi respons AI (`👍`, `👎`, `↗ Bagikan`, `📋 Salin`, `⋯ Popover Regenerate`, dan `🔊 Bacakan` di sisi kanan).

## [0.11.9-beta] - 2026-12-15

### Changed
- **Chatbox Composer v4 Bergaya Gemini (`nawakai-android17-m3-expressive.css`, `index.css`, `NgobrolView.tsx`, `StudioWorkspaceView.tsx`):**
  - Menstabilkan lebar `.nawak-composer-shell` tanpa transisi padding agar tidak bergeser saat fokus atau mengetik.
  - Memperbarui kapsul `.nawak-composer-capsule` menjadi permukaan *frosted glass* tanpa border (`56px`/`28px` idle → `64px`/`32px` fokus → `64px`/`26px` multiline) serta mempertahankan tombol `+` terpisah `54×54px` (`.nawak-plus-detached`) di sisi kiri luar dengan skala `1.04` saat fokus.
  - Menyesuaikan ukuran font input & placeholder `16px → 16.5px` rata tengah vertikal (`min-h-[40px] max-h-[140px]`), tombol Voice/Send/Stop `44px` (ikon bar suara `1.6px` dengan warna orb tenang di mode gelap/terang), tombol Mic `40px`, serta latar `.nawak-bottom-fade` dengan *radial halo* halus.
- **Disclaimer Percakapan Ringkas (`NgobrolView.tsx`):** Memendekkan disclaimer menjadi `"NawakAi dapat membuat kesalahan."` (`"NawakAi can make mistakes."` dalam bahasa Inggris) di bawah bar aksi pesan AI terbaru dalam area scroll (`v0.11.9-beta` / Build `42`).

## [0.11.8-beta] - 2026-12-15

### Changed
- **Studio Preview v2 Multi-Device Stage & Floating Left Dock (`StudioPreviewStage.tsx`, `StudioWorkspaceView.tsx`):**
  - Menambahkan dock kapsul vertikal melayang (`rounded-[28px]`, frosted glass `~56px`) di sisi kiri tab `Preview` berisi 4 mode perangkat (**HP** `390×844`, **Fold** 2-Pane dengan ikon SVG ponsel lipat dua panel + engsel tengah tipis bukan ikon buku, **iPad** `4:3`, dan **Laptop** landscape penuh `aspect-ratio: 16/10` lengkap dengan header bar browser 3 titik & URL bar).
  - Menyertakan tombol `Kode` untuk membuka berkas proyek serta tombol `Sembunyikan/Tampilkan Dock` agar pratinjau di layar ponsel tetap lega tanpa halangan.
  - Menghilangkan kotak kosong statis (`MainActivity.kt` / placeholder HTML kosong) dan menggantinya dengan panggung pratinjau responsif multi-perangkat yang merender HTML proyek maupun mensintesis pratinjau Material 3 / 2-Pane interaktif secara langsung di dalam `iframe`.
- **Refactor Pane Chat Studio Ala Timeline Vertikal Gemini (`StudioWorkspaceView.tsx`):**
  - Menambahkan lipat otomatis (`line-clamp-3`) dengan tombol `ChevronDown/ChevronUp` di pojok kanan bawah bubble user panjang (`> 110` karakter atau `> 3` baris) sambil mempertahankan gaya kapsul tonal lembut rata kanan.
  - Mengganti kartu kotak proses berpikir (baik *live streaming* maupun riwayat selesai) menjadi timeline vertikal tanpa kotak langsung di atas `var(--md-background)` dengan rel kiri `1.5px`, indikator `Sparkles`, `Loader2`, `Monitor`, titik naratif, dan baris klik `Files (N)` di akhir rel.
  - Menambahkan bar aksi AI 1 baris yang ringkas di bawah respons (`Copy`, `ThumbsUp`, `ThumbsDown`, dan `RotateCcw` *Regenerate*) (`v0.11.8-beta` / Build `41`).

## [0.11.7-beta] - 2026-12-15

### Changed

- **Bubble Pesan & Tipografi Ala Gemini AI (`NgobrolView.tsx`, `StudioWorkspaceView.tsx`, `SettingsViews.tsx`):** Mengubah bubble user menjadi kapsul tonal lembut rata kanan (`rounded-[22px]` 1 baris, `rounded-[20px]` multi-baris, lebar mengikuti teks) dengan tombol lipat `▾` rapi di kanan bawah, mempertahankan balasan AI tanpa kotak dengan spasi paragraf/list lega serta indikator awal `Menjawab` yang menyatu halus.
- **Tampilan Konten Non-Teks, Blok Kode & Tabel (`GeminiRichContent.tsx`, `NgobrolView.tsx`, `StudioWorkspaceView.tsx`):** Merapikan thumbnail lampiran foto & *mini-card* file/PDF seragam tepat di atas bubble user, gambar hasil AI *edge-to-edge* dengan tombol perbesar & unduh di pojok, blok kode ber-header tipis gelap + nama bahasa + 1 tombol `Salin`, tabel dengan scroll horizontal halus, baris lipat ringkas `Tampilkan proses berpikir ▾` di **NawakNgobrol**, serta mempertahankan kartu langkah multi-tahap di **NawakStudio**.
- **Action Bar Minimalis 1 Baris & Pendaran Ambient Streaming (`NgobrolView.tsx`, `index.css`):** Menyatukan action bar pesan AI menjadi 1 baris ikon sejajar (`👍`, `👎`, `🔄 Regenerate`, `📋 Salin`, `⋮ / Handoff PC`, dan `🔊` di kanan) sambil menghapus tombol pill `Salin hasil` ganda, serta menambahkan pendaran cahaya ambient sementara saat AI mengetik jawaban yang meredup halus ketika selesai (`v0.11.7-beta` / Build `40`).

## [0.11.6-beta] - 2026-12-14

### Changed
- **Settings > Account & Profile & Smart Routing (`SettingsViews.tsx`, `i18n.ts`, `omniRouteMcp.ts`, `omnirouteService.ts`, `voiceStreamEngine.ts`):** Menyembunyikan kartu login email/password, form server manual (alamat default aktif otomatis di balik layar), dan panel memori/audit sementara sehingga **Akun & Profil Lokal** berada di paling atas; mengganti istilah teknis menjadi **Smart Routing & Workflow** yang ramah pengguna.
- **Tata Letak NawakStudio Sejajar NawakNgobrol (`StudioView.tsx`, `StudioWorkspaceView.tsx`):** Menghapus bottom bar di seluruh halaman non-Studio dan menyelaraskan geometri komposer `NawakStudio` (`56px` dock) persis dengan `NawakNgobrol`, menempatkan pill `Chat | Preview` di atas komposer (dan mengambang di bawah saat mode `Preview`), memindahkan seluruh aksi workspace ke menu `⋯` atas, serta mengaktifkan ekspor arsip `.zip` nyata.
- **Eksekusi Server BFF Asli & Thinking Loader Dinamis (`StudioWorkspaceView.tsx`, `server/orchestrator.ts`, `server/bffRouter.ts`):** Memastikan `NawakStudio` selalu memanggil `agentic_full` SSE secara nyata (termasuk toleransi cold-start dan fallback otomatis ke server utama), memvisualisasikan progres kontekstual secara real-time, dan merender preview HTML / Compose Material 3 interaktif.
- **Eksekusi Nyata Nawak Clone 11 Tahap & Pill Saran Gulir (`AppContext.tsx`, `NgobrolView.tsx`, `intentRouter.ts`, `DynamicSuggestionPills.tsx`):** Menghapus popup toast yang menutupi chatbox, mengeksekusi perintah `Nawak Clone` / `replica` 11 tahap langsung di Studio, menambahkan tombol panah gulir `‹` `›` pada pill kapsul `rounded-full`, serta menyeragamkan bahasa Indonesia di seluruh antarmuka (`v0.11.6-beta` / Build `39`).

## [0.11.5-beta] - 2026-12-14

### Changed
- **Respon Cepat & Tampilan Bersih NawakNgobrol (`omnirouteService.ts`, `AppContext.tsx`, `NgobrolView.tsx`):** Menghapus jeda buatan dan accordion langkah proses/fallback serta label teknis `OmniRoute` di **NawakNgobrol** (detail proses agen hanya ditampilkan di **NawakStudio**).
- **Dynamic Floating Pills Terpadu & Bertema (`DynamicSuggestionPills.tsx`, `NgobrolView.tsx`, `StudioView.tsx`):** Menghapus duplikat baris *pill* dan menyatukannya menjadi 1 baris *carousel* di bawah grid 2×2 yang mengikuti tema aktif, termasuk menggabungkan *pill* kapabilitas Android/Web/Game 2D dengan *attachment chip* (`×`) di **NawakStudio**.
- **Hapus Wizard Project di Studio & Komposer Solid (`StudioView.tsx`, `NgobrolView.tsx`):** Menghapus modal Project Wizard 4 langkah agar pengguna langsung mengetik → kirim, serta mengubah komposer dan tombol `+` menjadi permukaan solid bertema dengan `overflow-hidden`/`min-w-0` agar bebas *overflow*.

## [0.11.4-beta] - 2026-12-14

### Changed
- **Default BFF Produksi di APK (`bffClient.ts`, `AccountAuthCard.tsx`):** Mengatur `https://nawakai.onrender.com` sebagai alamat server BFF bawaan otomatis saat berjalan di native Android (`Capacitor.isNativePlatform()`) bila *custom server URL* dan `VITE_BFF_BASE_URL` kosong, sambil tetap menjaga *same-origin* (`/api/bff/v1`) di Web/Preview dan mempertahankan opsi ubah manual di menu Pengaturan.
- **Path Flexibel & API-Only Mode (`server.ts`):** Mengarahkan dev middleware Vite ke `prototype/phase-1-web` (fallback ke root) dan menangani mode `production` tanpa error saat folder `dist` tidak tersedia (API-only mode di Render).
- **Penutupan Backlog `18 / 18` (`NEXT-FOCUS-BACKLOG.md`, `README.md`):** Menandai seluruh **Gelombang 1–6** selesai (Task #11 checklist fisik Android 17 & Task #18 signing keystore `nawak-release.jks` aktif di GitHub Secrets, BFF live 24/7 di Render + Supabase, distribusi via GitHub Releases + In-App OTA Updater & PWA).

## [0.11.3-beta] - 2026-12-14

### Added
- **Sistem Prompt Template Latar Belakang & Dynamic Floating Pills (`002_prompt_templates.sql`, `server/promptEngine.ts`, `server/scripts/syncPromptsCsv.ts`):** Menambahkan tabel `prompt_templates` di Postgres/Supabase dengan indeks `(surface, is_featured)`, skrip sinkronisasi CLI `sync:prompts` (parser CSV RFC-4180 + klasifikasi `NGOBROL`/`STUDIO` + proteksi `is_custom = true`), serta 12 *seed* pilihan berbahasa Indonesia.
- **Endpoint `GET /api/suggestions` & Pengayaan Senyap (`server.ts`, `bffRouter.ts`, `omnirouteService.ts`):** Menyajikan 5–8 *dynamic pills* dengan fallback lokal serta menggabungkan `prompt_body` secara senyap di server saat request membawa `suggestionId`.
- **Carousel Saran Cepat 120Hz (`DynamicSuggestionPills.tsx`, `NgobrolView.tsx`, `StudioView.tsx`):** Menampilkan baris *pill* ringan di atas komposer tanpa modal/halaman katalog *prompt*, dengan *cache* lokal dan *first paint* instan.

## [0.11.2-beta] - 2026-12-14

### Changed
- **Arsitektur Dual-Mode 9 Agen di `intentRouter.ts` (`nawakai.ts`, `intentRouter.ts`, `AppContext.tsx`, `TasksView.tsx`):** Mengganti `executionMode: 'PREVIEW_ONLY'` menjadi `'fast_agent' | 'agentic_full'` lengkap dengan `activeAgents`, helper `buildBffDispatchPayload()`, sinkronisasi linimasa **Tugas & Agen** di `TasksView.tsx`, dan label ramah pengguna (**Jalur Cepat** / **Jalur Agen Penuh**) tanpa istilah teknis backend.

## [0.11.1-beta] - 2026-12-14

### Fixed
- **Koneksi Server Online pada APK Release (`server.ts`, `bffClient.ts`, `omnirouteService.ts`):** Menambahkan header CORS untuk `/api/*` agar Capacitor Android WebView dapat menghubungi server BFF, serta mengarahkan fallback `/api/gemini/health` dan `/api/gemini/generate` ke URL root server BFF yang aktif (bukan selalu path relatif `localhost`).

### Added
- **Pengaturan Alamat Server NawakAi (`AccountAuthCard.tsx`):** Menambahkan input **Alamat Server NawakAi** beserta tombol **Simpan & Cek** di **Pengaturan → Akun** agar APK dapat langsung dihubungkan ke server BFF publik tanpa harus build ulang.

## [0.11.0-beta] - 2026-12-14

### Added
- **BFF Control Plane & Supabase Produksi (Gelombang 1 / Task #1–#4):** Menambahkan server Backend-for-Frontend (`server/`) dengan skema database produksi (`server/db/migrations/001_init.sql`), autentikasi sesi JWT/refresh token + tamu, *rate limit* & kuota harian, *job queue* persisten, serta penyimpanan objek privat `nawakai-artifacts` di Supabase.
- **Pipeline Dokumen, Gambar & Riset Mendalam (Gelombang 2 / Task #5–#7):** Menambahkan generator dokumen biner (PDF, DOCX, XLSX, CSV), pipeline gambar terkelola, serta riset web dengan sitasi sumber terverifikasi.
- **NawakStudio Remote Build Sandbox & Kalibrasi Suara (Gelombang 3–4 / Task #8–#10, #12):** Menambahkan sandbox build terisolasi dengan SSE log, tombol *cancel*, dan *rollback* (`StudioRemoteBuildPanel.tsx`), serta drawer kalibrasi suara (`VoiceCalibrationDrawer.tsx`).
- **Dual-Mode 9-Agent Orchestrator, Memori Opt-In & Eval Suite (Gelombang 5 / Task #13–#15):** Menambahkan orkestrator dual-mode (`fast_agent` & `agentic_full`) dengan QA Reviewer independen (`server/orchestrator.ts`), memori jangka panjang *opt-in* (`server/memoryStore.ts`), serta suite evaluasi otomatis (`server/evalSuite.ts`).
- **GitHub Approval Gate, Push FCM & Audit Keamanan (Gelombang 6 / Task #16–#17, persiapan #18):** Menambahkan *approval gate* operasi tulis GitHub (`server/githubApproval.ts`), layanan notifikasi push FCM (`server/pushService.ts`), endpoint audit keamanan, ekspor data akun (GDPR), hapus akun (`server/securityAudit.ts`), dan kartu pengaturan akun/privasi (`AgentPrivacyToolsCard.tsx`).

### Fixed
- **Vite Middleware HMR WebSocket (`server.ts`):** Menonaktifkan HMR WebSocket (`hmr: false`) pada mode Express middleware agar preview tidak memunculkan error `WebSocket closed without opened`.

### Security
- **Hardening `.gitignore`:** Menambahkan aturan `.env`, `.env.*`, dan `!.env.example` agar kredensial lokal tidak pernah ikut ter-commit ke repositori.

## [0.10.15-beta] - 2026-12-14

### Fixed
- **Perbaikan Bug Keyboard Chatbox Mental/Menutup Otomatis (`NgobrolView.tsx`, `StudioView.tsx`):** Menghapus timer `.blur()` otomatis pada listener `window.visualViewport` yang sebelumnya memicu loop penutupan keyboard saat `window.innerHeight` menyesuaikan tinggi keyboard (Android `adjustResize` / Capacitor `SystemBars`), serta menambahkan `data-no-drawer-swipe="true"` pada area komposer agar ketukan input tetap fokus stabil.

## [0.10.14-beta] - 2026-12-14

### Added
- **Android 17 (API 37) Material 3 Expressive & 120Hz CSS Layer (`src/styles/nawakai-android17-m3-expressive.css`, `main.tsx`):** Menambahkan token safe-area & IME insets dinamis, kurva pegas GPU-only, surface scroll bebas `backdrop-filter` (`.nawak-card-surface` dengan `contain: layout style paint`), dock composer adaptif IME (`.nawak-composer-dock`, `.nawak-plus-fab`), layout kolom lebar (`.nawak-chat-column`), bento 4-kolom layar besar (`.nawak-bento-grid`), serta penyembunyian chrome non-esensial di mode Freeform/PiP (`.nawak-hide-in-pip`).
- **Hook Sistem Android 17 & Periferal (`src/hooks/useAndroid17System.ts`, `App.tsx`, `AppShell.tsx`, `AppContext.tsx`):** Mengintegrasikan manajemen back gestur/tombol ter-guard `Capacitor.isNativePlatform()` (*Predictive Back*), pintasan papan ketik (`Ctrl/Cmd+K`, `Ctrl/Cmd+Shift+S`, `Esc`), pelacakan tinggi keyboard IME (`--nawak-keyboard-height`), serta deteksi rute audio real-time.
- **Lencana Output Audio/Bluetooth & 6 Preset Palet Maskot (`VoiceView.tsx`, `SettingsViews.tsx`, `types/nawakai.ts`, `AppContext.tsx`):** Menampilkan status rute audio aktif (`Bluetooth`, `Wired`, atau `Speaker`) di dekat NawakVoice Orb serta menambahkan pemilih **Palet Maskot Android 17** (`Auto System`, `ocean`, `sakura`, `emerald`, `amber`, `plasma`) melalui atribut `data-nawak-palette` pada `<html>`.
- **Aturan ProGuard/R8 Android 17 (`app/proguard-nawakai-a17.pro`, `app/build.gradle.kts`):** Menambahkan keep-rules khusus Android 17 (`appfunctions`, `androidx.startup.Initializer`, `WorkManager`, dan plugin Capacitor `com.nawakai.fsw.*`) untuk build release yang aman.

### Changed
- **Harmonisasi Composer Dock, Pill Switcher & M3 Switch (`NgobrolView.tsx`, `StudioView.tsx`, `HomeView.tsx`, `SettingsViews.tsx`):** Menyelaraskan kelas `.nawak-pill-switcher`, `.nawak-m3-switch-thumb`, `.nawak-quick-chip`, `.nawak-scroll-region`, dan `.nawak-activity-item` tanpa dorongan IME ganda maupun `backdrop-filter` pada daftar gulir.

## [0.10.13-beta] - 2026-12-14

### Added
- **Streaming Audio Sentence-Chunked TTS & Server Gemini SSE (`voiceStreamEngine.ts`, `server.ts`):** Memecah respons streaming OmniRoute dan fallback `/api/gemini/stream` per kalimat/klausa secara real-time untuk memutar suara pertama < 800 ms melalui antrean `VoiceSpeechQueue` sambil melanjutkan streaming sisa teks.
- **Natural Voice Barge-In & 8 Ekspresi Maskot (`voiceStreamEngine.ts`, `VoiceOrb.tsx`, `VoiceView.tsx`):** Menambahkan deteksi suara pengguna lokal (*Voice Activity Detection* berbasis `AudioContext` + `AnalyserNode`, threshold terkelola 150–200 ms, terisolasi ketat pada web/non-native) untuk menginterupsi TTS secara instan dan kembali ke mode `LISTENING`, beserta 8 ekspresi vektor maskot NawakAi (`idle`, `listening`, `thinking`, `speaking`, `happy`, `focused`, `sleeping`, `error`) pada cincin GPU 120Hz.
- **3 Persona Suara & Live Transcript Handoff (`VoiceView.tsx`, `SettingsViews.tsx`, `AppContext.tsx`, `i18n.ts`):** Menghadirkan preset persona **Nawak Santai** (`1.0x`), **Nawak Fokus** (`1.12x`), dan **Nawak Malam** (latar gelap redup, kecepatan `0.88x`, volume `0.68`) lengkap dengan kartu transkrip langsung 2–3 baris (salin cepat, **Lanjut di Ngobrol**, dan **Kirim ke Studio**) serta auto-save percakapan `originSurface: 'Voice'`.
- **Voice-to-Action MCP Action Card & Penanda Mic Riwayat (`voiceStreamEngine.ts`, `VoiceView.tsx`, `AppShell.tsx`, `HistoryLibraryView.tsx`, `NgobrolView.tsx`):** Mendeteksi intent tool dari ucapan untuk menampilkan kartu aksi interaktif 1-ketuk sebelum dieksekusi serta menambahkan lencana `<Mic />` pada percakapan suara di App Drawer, Riwayat, dan Bento Grid Ngobrol.
- **Android 17 Audio Focus, Headset MediaSession, App Bubbles & Quick Settings Tile (`NawakVoicePlugin.kt`, `NawakVoiceTileService.kt`, `NawakSystemPlugin.kt`, `MainActivity.kt`, `AndroidManifest.xml`, `proguard-rules.pro`):** Mengintegrasikan manajemen fokus audio native (`AudioFocusRequest`), tombol headset Bluetooth `MediaSession`, peluncuran `BubbleMetadata` / shortcut dinamis `ShortcutInfoCompat`, Quick Settings Tile **Tanya Nawak** (`nawakai://voice`), serta kustomisasi `rate`, `pitch`, dan `volume` TTS native.

### Changed
- **Pengaturan Suara & Maskot 120Hz Bebas `backdrop-filter` (`VoiceOrb.tsx`, `SettingsViews.tsx`):** Memperbarui kontrol persona suara di Pengaturan agar tersinkron dua arah dengan `VoiceView` dan membatasi seluruh animasi orb ke properti `transform` dan `opacity`.

### Fixed
- **Pencegahan Bentrok Mikrofon Native Android (`VoiceView.tsx`, `voiceStreamEngine.ts`):** Memastikan `VoiceBargeInMonitor` Web Audio API tidak pernah membuka `getUserMedia` ketika berjalan di APK Android Capacitor agar `SpeechRecognizer` tetap stabil tanpa konflik hardware.

## [0.10.12-beta] - 2026-12-14

### Added
- **Menu Attachment `+` Aktif Penuh & Kamera Native/Web (`AttachmentPill.tsx`, `CameraCaptureModal.tsx`, `NgobrolView.tsx`, `StudioView.tsx`, `AndroidManifest.xml`, `MainActivity.kt`, `NawakSystemPlugin.kt`):** Mengaktifkan seluruh aksi lampiran (**Foto**, **Kamera**, **File** dokumen/PDF/DOCX/kode, dan **Library**), menambahkan izin `android.permission.CAMERA` serta dukungan `RESOURCE_VIDEO_CAPTURE` dan `CameraCaptureModal` real-time dengan fallback `capture`.
- **Tampilan Pill Lampiran Modern (`AttachmentPill.tsx`):** Preview file terlampir kini berbentuk kapsul (`rounded-full`) dengan thumbnail foto atau badge ikon warna per ekstensi dokumen dan tombol tutup `×` yang responsif.

### Changed
- **Pemindahan APK Updater ke Tentang NawakAi (`SettingsViews.tsx`):** Memindahkan kartu versi, status Native APK/PWA, progres OTA, dan tombol **Periksa update** dari daftar utama Pengaturan ke dalam submenu **Tentang NawakAi**.
- **Header Terpusat & Menu `⋯` Seragam (`NgobrolView.tsx`, `StudioView.tsx`, `AppShell.tsx`):** Menyeragamkan judul header menjadi **Ngobrol** dan **Studio** tepat di tengah antara tombol menu kiri (`≡`) dan menu titik tiga (`⋯`), lengkap dengan aksi buat obrolan/lembar kerja baru serta pindah riwayat percakapan/project aktif.
- **Bento Grid 2×2 Recents & Pembersihan Beranda (`NgobrolView.tsx`, `StudioView.tsx`, `HomeView.tsx`):** Mengisi Bento Grid 2×2 di Ngobrol dan Studio dengan riwayat percakapan/project terbaru bersama kartu `+ Obrolan baru` / `+ Project baru`, menghapus daftar template bawaan dan section Activities duplikat, menghapus ikon kecil di sebelah `"Hi, Nawak"`, serta membatasi placeholder chatbox agar tampil 1 baris rapi (`truncate`).
- **Konsistensi Bahasa Lintas Antarmuka (`i18n.ts`, seluruh komponen):** Melengkapi kamus 9 bahasa (`COPY`) untuk menu, modal, placeholder, filter, dan status.

### Fixed
- **Highlight Ungu Tersangkut & Tombol Tutup Lampiran (`index.css`, `AttachmentPill.tsx`, seluruh komponen):** Menghilangkan sorotan hover yang menempel setelah ketukan di perangkat sentuh melalui `.nawak-row-interactive` (`@media (hover: hover)`) serta memperbaiki area sentuh tombol `×` lampiran dengan `z-20`, `pointer-events-auto`, dan `stopPropagation()`.

## [0.10.11-beta] - 2026-12-13

### Added
- **Nawak Clone 11-Stage Autonomous Suite (`SkillsView.tsx`, `AppContext.tsx`, `demoData.ts`):** Menyatukan 11 tahap workflow dari `replica-skill` (`replica-recon` → `replica-deploy`) ke dalam satu skill unggulan **Nawak Clone** yang disorot di bagian paling atas halaman Skills, lengkap dengan sakelar `Auto-Pipeline`, sheet detail 11 tahap, serta eksekusi latar belakang non-blocking terhubung ke **Tasks**.
- **10 Bahasa Aplikasi & Bahasa Pintar (`i18n.ts`, `OnboardingFlow.tsx`, seluruh komponen UI):** Memperluas pilihan bahasa menjadi 10 opsi (`Bahasa Pintar` / *Smart Language*, `Indonesia`, `English`, `Melayu`, `Basa Jawa`, `日本語`, `한국어`, `中文`, `العربية`, dan `Español`) beserta pelokalan `SPEECH_LOCALES` untuk pengenalan suara dan text-to-speech.
- **Material You 14 Seed & Auto-Hide Tema (`tokens.ts`, `SettingsViews.tsx`):** Menambahkan lebih banyak opsi warna seed Material You menjadi 14 palet kurasi plus Kustom Seed; ketika **Dynamic Color** aktif hanya menampilkan seed Material You, dan saat nonaktif otomatis menyembunyikan seed untuk menampilkan **Palet Tema Resmi NawakAi** saja.
- **Menu `FEEDBACK`, `Fitur Unggulan NawakAi` & Info Rilis (`SettingsViews.tsx`):** Menyusun kartu **Tentang NawakAi** yang bersih, daftar **Fitur Unggulan NawakAi**, serta grup aksi `FEEDBACK` interaktif (`Laporkan Masalah`, `Kirim Masukan & Ide`, `Tentang & Lisensi`).

### Changed
- **Pemilih Ikon Horizontal & Rapi (`SettingsViews.tsx`):** Mengubah pemilih ikon aplikasi menjadi pill kategori horizontal yang dapat digeser sejajar dengan deretan strip ikon horizontal.
- **Blur Penuh & Hapus Multi-Pilih di Riwayat (`HistoryLibraryView.tsx`):** Memindahkan modal konfirmasi hapus via `createPortal(..., document.body)` sehingga efek `backdrop-blur-md` menutup 100% layar penuh dengan pratinjau item target yang terfokus, serta menambahkan mode pilih manual (`Pilih`, `Pilih semua`, hapus sebagian atau keseluruhan riwayat).
- **Kebersihan Copy & Terminologi (`src/`):** Menghapus seluruh teks penanda sementara/simulasi di antarmuka pengguna.

### Fixed
- **Pencegahan Render Berulang NawakVoice (`VoiceView.tsx`, `useSpeechDictation.ts`):** Menyelesaikan error `Maximum update depth exceeded` melalui callback stabil dan pembaruan state yang terkontrol.

## [0.10.10-beta] - 2026-12-13

### Fixed
- **Perbaikan Hang/Freeze & Memori GPU WebView NawakVoice (`public/nawakvoice-orb.png`, `VoiceOrb.tsx`, `useSpeechDictation.ts`, `VoiceView.tsx`):** Memperkecil ukuran runtime orb HD menjadi `1024x1024` px terkompresi (~257 KB PNG transparan) dengan `decoding="async"` & `loading="eager"`, menerapkan throttle `>= 65ms` pada pembaruan state React (`setBarLevels` & `setSpeakingLevel`) sambil menjaga transisi GPU 120Hz tetap halus, serta memblokir pemanggilan `getUserMedia` WebView pada Android native agar tidak berebut mikrofon dengan `SpeechRecognizer`.
- **Pemulihan Error Mic, Throttle RMS & Izin Audio WebView (`NawakSystemPlugin.kt`, `MainActivity.kt`):** Menambahkan throttle `60ms` di `onRmsChanged`, mereset `dictationActive` & melepas `SpeechRecognizer` secara bersih saat `onError` sambil mengirim status error ke UI agar `VoiceView` kembali ke `IDLE` tanpa hang, menyediakan fallback `RecognizerIntent.ACTION_RECOGNIZE_SPEECH` (`@ActivityCallback`), serta mengonfigurasi `BridgeWebChromeClient.onPermissionRequest` untuk `RESOURCE_AUDIO_CAPTURE`.

### Changed
- **Header NawakVoice Clean & Fokus (`VoiceView.tsx`):** Menyederhanakan top bar **NawakVoice** dengan tombol menu drawer di kiri, judul **NawakVoice** + sublabel status `Live` / `Siap` di tengah, dan toggle speaker di kanan (tekan-tahan/klik kanan tetap membuka opsi Output Audio & Hands-Free).

## [0.10.9-beta] - 2026-12-13

### Added
- **NawakVoice Live Listening, Barge-In & Native TTS (`VoiceView.tsx`, `NawakSystemPlugin.kt`, `nativeBridge.ts`):** Menghubungkan **NawakVoice** secara penuh ke `useSpeechDictation` (Android `SpeechRecognizer` + Web Speech API) dengan deteksi jeda otomatis, dukungan *barge-in* saat orb diketuk di tengah ucapan asisten, serta mesin suara **Text-to-Speech** native (`TextToSpeech` + `UtteranceProgressListener` event `ttsStateChanged`) dan fallback `window.speechSynthesis` untuk Preview/Web.
- **Aset HD Orb NawakVoice (`public/nawakvoice-orb.png` & `VoiceOrb.tsx`):** Memasang aset orb HD 600dpi dengan animasi GPU 120Hz (`transform` & `opacity` + cincin aura dinamis) yang bereaksi halus terhadap `state` (`IDLE`, `LISTENING`, `THINKING`, `SPEAKING`, `ERROR`) dan `audioLevel`.

### Changed
- **Tampilan NawakVoice Clean & Auto-Fit (`VoiceView.tsx` & `vite.config.ts`):** Merapikan tata letak NawakVoice dengan top bar minimalis (drawer menu, badge status live, pemilih perangkat audio/hands-free, & toggle speaker), subtitle transkrip serta jawaban ringkas di bawah orb, aksi bawah ergonomis (Keyboard, Mic/Pause, Tutup), serta dukungan precache aset HD orb pada PWA Workbox.

## [0.10.8-beta] - 2026-12-13

### Changed
- **Perbaikan Fokus Keyboard & Proteksi Auto-Blur (`NgobrolView.tsx`, `StudioView.tsx`, `MainActivity.kt`):** Memastikan ketukan pada area non-interaktif kotak komposer selalu memanggil `focus({ preventScroll: true })`, menambahkan proteksi debounce `150ms` serta jeda aman `350ms` (`lastFocusAtRef`) pada listener `visualViewport` agar keyboard tidak tertutup prematur, dan mengaktifkan `isFocusable` / `isFocusableInTouchMode` pada Android WebView.
- **Anti Double-Push IME & Auto-Fit Semua Layar (`AppShell.tsx`, `HomeView.tsx`, `VoiceView.tsx`):** Menghapus `--native-ime-bottom` ganda di atas `windowSoftInputMode="adjustResize"`, menyimpan `--native-nav-top` untuk safe-area atas, mengunci kontainer utama `100dvh` dengan `overflow-hidden` serta header `shrink-0 z-40` opak agar konten scroll tidak pernah masuk ke area status bar, serta memakai `clamp()` dan `overflow-x: clip` agar rapi di layar 320px hingga tablet.
- **High Refresh Rate 90Hz/120Hz/144Hz & Smooth Scroll (`MainActivity.kt` & `index.css`):** Menambahkan `enableHighRefreshRate()` untuk memilih mode layar dengan `refreshRate` tertinggi di Android 11+ (API 30+), menambahkan lapisan GPU `nawak-gpu-layer`, serta mengoptimalkan `nawak-scroll-160hz` (`overscroll-behavior-y: contain`, `contain: layout style`).

## [0.10.7-beta] - 2026-12-13

### Changed
- **Komposer Idle Kembar & Sejajar (`NgobrolView.tsx` & `StudioView.tsx`):** Menyelaraskan posisi vertikal dan ukuran komposer saat idle agar **NawakNgobrol** dan **NawakStudio** tampil identik (`scale(0.93)` menjadi `scale(1)` saat aktif), menyembunyikan chip kemampuan bawah di `StudioView` saat idle dan menampilkannya mulus ketika aktif, serta memulihkan gaya pill transparan `nawak-gemini-pill-track` / `nawak-gemini-pill-active` dan efek kaca `nawak-composer-active` di `index.css`.
- **Ekspansi Multiline Dinamis & Auto-Blur Keyboard:** Mempertahankan layout satu baris yang ringkas saat input masih kosong (`isComposerActive`), memperluas tinggi textarea secara dinamis mengikuti isi teks/lampiran, serta mereset fokus secara bersih ketika keyboard perangkat lunak ditutup.

## [0.10.6-beta] - 2026-12-13

### Changed
- **App Drawer Lebih Ringkas & Navigasi Langsung ke Pengaturan (`AppShell.tsx`):** Menghapus menu `Pengaturan` dari daftar navigasi utama App Drawer, meniadakan popover profil agar ketukan tombol profil langsung menutup drawer dan membuka halaman **Pengaturan**, mengecilkan ukuran tombol **Obrolan** dan profil (`44px`), serta menerapkan gaya lingkaran ganda transparan bergaya ChatGPT pada avatar profil.
- **Pengaturan Terpadu Bergaya ChatGPT (`SettingsViews.tsx`):** Mengelompokkan menu **Akun & Profil**, **Personalisasi & Tema Material You**, pengaturan inti, serta **Bantuan, Masukan & Tentang** (termasuk statistik profil lokal, form masukan, dan tombol instalasi PWA) langsung di dalam **Pengaturan**.
- **Ukuran Paket Komposer Dinamis (`NgobrolView.tsx` & `StudioView.tsx`):** Menambahkan transisi ukuran halus (~1,5% lebih ringkas saat idle sebelum disentuh/diisi) pada keseluruhan paket komposer (**NawakNgobrol**: switcher `Ngobrol | Studio`, tombol `+`, & chatbox; **NawakStudio**: switcher `Ngobrol | Studio`, tombol `+`, chatbox, & baris pill kemampuan bawah) yang kembali ke ukuran penuh 100% saat diklik atau diisi teks.

## [0.10.5-beta] - 2026-12-13

### Added
- **Web/Preview/APK 100% Parity Lock Guardrail (`.github/workflows/android-ci.yml` & `docs/MASTER_BUILDER.md`):** Menambahkan pemeriksaan otomatis di CI untuk memastikan konfigurasi normalisasi WebView Android, isolasi Service Worker native, dan aturan CSS scrollbar/overscroll tetap terkunci permanen.

### Changed
- **Normalisasi Penuh Android WebView (`MainActivity.kt`):** Menonaktifkan scrollbar native WebView, mengunci `OVER_SCROLL_NEVER`, menetapkan `textZoom = 100`, menonaktifkan kontrol zoom WebView, serta mengatur `isAlgorithmicDarkeningAllowed = false` pada Android 13+ (API 33+) agar tema CSS NawakAi tidak diubah paksa oleh sistem.
- **Isolasi Service Worker Native & Konsistensi CSS (`main.tsx` & `index.css`):** Membungkus `initSilentAutoUpdateSW()` dengan `Capacitor.isNativePlatform()` agar APK native tidak mendaftarkan Service Worker PWA (serta membersihkan registrasi lama), dan mengunci `overscroll-behavior: none` serta `-webkit-tap-highlight-color: transparent` pada `html, body`.

## [0.10.4-beta] - 2026-12-13

### Added
- **Bottom Scroll Fade Halus (`nawak-bottom-fade` & `nawak-drawer-bottom-fade`):** Menambahkan gradien pudar halus di area bawah chatbox **NawakNgobrol**, **NawakStudio**, **TasksView**, serta **App Drawer** (`AppShell.tsx`) agar konten gulir memudar rapi di balik area kontrol bawah.
- **Long-Press Context Menu di App Drawer:** Menambahkan gestur tekan lama (serta klik kanan) ala ChatGPT pada daftar obrolan drawer (`Sematkan` / `Lepas sematkan`, `Ganti nama`, `Tambahkan ke proyek`, `Arsipkan`, dan `Hapus`) lengkap dengan modal ganti nama obrolan.

### Changed
- **Penyelarasan Presisi Composer & Pill `Ngobrol | Studio`:** Menyelaraskan posisi Y chatbox, tombol `+`, dan switcher `Ngobrol | Studio` antara `NgobrolView` dan `StudioView` agar tidak bergeser saat berpindah mode, serta memusatkan baris pill kemampuan `StudioView` (`col-span-2`) tanpa bingkai/border ganda.
- **Pembaruan Bottom Bar App Drawer (`56px`), Scrollbar Tersembunyi & `Pengaturan`:** Menyesuaikan tinggi pil `Obrolan` dan avatar profil drawer menjadi `56px`, menyembunyikan seluruh scrollbar vertikal maupun horizontal tanpa memutus gulir, mengunci viewport `StudioView` secara responsif ke `100dvh`, membatasi riwayat beranda `HomeView` maksimal 5 item aktif, serta mengganti menu `"Sesuaikan"` menjadi `"Pengaturan"` yang dapat diakses langsung dari **ProfileView**.

## [0.10.3-beta] - 2026-12-13

### Added
- **Live Speech-to-Text Waveform Composer:** Mengaktifkan tombol dikte suara di chatbox **NawakNgobrol** dan **NawakStudio** dengan UI kapsul waveform interaktif (`DictationWaveformBar`), tombol `+`, tombol **Stop** untuk mengedit hasil teks, serta tombol **Kirim** langsung, didukung Web Speech API & jembatan native Android `SpeechRecognizer` (`NawakSystemPlugin.kt`).
- **Menu Tombol `+` NawakStudio Bergaya Gemini:** Mengganti tombol `+` NawakStudio agar membuka bottom sheet berisi 4 ubin lampiran (`Foto`, `Kamera`, `File`, `Library`), peluncur Wizard 4 langkah NawakStudio, serta sakelar **Smart Nawak Agent · Labs**.

### Changed
- **Penyesuaian Nama Resmi `NawakAi` & `Smart Nawak Agent`:** Menyeragamkan nama aplikasi secara mutlak menjadi **NawakAi** di seluruh UI, manifest, dan dokumentasi repository, serta memperbarui label kecerdasan personal menjadi **Smart Nawak Agent**.
- **Pill Kemampuan NawakStudio & Switcher Tanpa Latar Belakang:** Merapikan posisi pill kemampuan di bawah chatbox NawakStudio agar aman di atas gesture/navigation bar Android dengan bingkai kapsul rounded dan efek pudar tepi kiri-kanan, memperkecil pill `Ngobrol | Studio`, serta menghapus latar belakang blur pada track pill switcher.

## [0.10.2-beta] - 2026-12-13

### Fixed
- **NawakStudio Composer Attachment & Alignment:** Memindahkan chip lampiran kemampuan tugas terpilih ke dalam kapsul chatbox NawakStudio serta mensejajarkan baris pill kemampuan di bawah chatbox agar sejajar persis dengan lebar chatbox (tidak melebar ke tombol `+`).
- **Seamless Ngobrol ↔ Studio Transition:** Menghapus jeda transisi pemblokir (`AnimatePresence mode="wait"` dan delay navigasi 150ms) sehingga perpindahan antara NawakNgobrol dan NawakStudio terasa instan dan nyaris tak terlihat.
- **Zero Back Buttons & Universal Swipe-Right Drawer:** Menghapus seluruh tombol panah kembali di header menu dan sub-menu, memastikan tombol menu drawer selalu tersedia, serta mengaktifkan gestur swipe ke kanan di setiap menu (termasuk NawakVoice dan daftar horizontal) untuk membuka App Drawer.

### Changed
- **160Hz Performance & Motion Tuning:** Menyelaraskan kurva pegas drawer, chip, dan scroll momentum (`nawak-scroll-160hz`), menghapus blur pada scrim drawer yang sedang bergeser, serta mempercepat respons tekan tombol untuk target 160Hz.

## [0.10.1-beta] - 2026-12-13
### Fixed
- **Release APK Startup Crash:** Menonaktifkan `android.enableR8.fullMode` serta menambahkan aturan ProGuard lengkap untuk Capacitor, AndroidX Startup (`Initializer`), WorkManager, dan `NawakSystemPlugin` agar `NawakAi-release.apk` tidak force close saat dibuka.
- **OTA Release APK Selection & In-App Installer:** Memperbaiki filter aset GitHub Releases agar selalu memilih `-release.apk` (bukan `NawakAi-debug.apk`), serta menambahkan pengunduh dan pemasang APK langsung di dalam aplikasi via `FileProvider` lengkap dengan progres unduhan.

### Changed
- **Haptic Feedback Setting:** Menonaktifkan getar sentuhan secara bawaan dan menambahkan sakelar **Getar Sentuhan (Haptic Feedback)** di Pengaturan agar pengguna bebas mengatur sesuai selera.

## [0.10.0-beta] - 2026-12-12

### Added
- **Auto-Update Engine Latar Belakang & Sinkronisasi OmniRoute**: Menambahkan `NawakSyncWorker` (`WorkManager` berkala 6 jam dengan constraint jaringan/baterai), Service Worker PWA `autoUpdate` (`skipWaiting` + `clients.claim` + cache rilis GitHub OTA), serta `.github/dependabot.yml` untuk pembaruan otomatis dependensi `npm`, `gradle`, dan `github-actions`.
- **Android 17 Material You & 13 Palet Resmi (`NawakSystemBridge`)**: Menghubungkan jembatan warna dinamis Monet real-time (`system_accent1..3`, `system_neutral1`), ikon adaptif resmi + `<monochrome>` dari paket aset v4, serta dukungan penuh 13 palet seed NawakAi (`Sky Blue Horizon`, `Twilight Iridescent`, `Elan Velvet Gold`, `Slate Monochrome`, `Sage Mineral`, `Coral Blossom`, `Deep Sea Dusk`, `Unique Fae Opal`, `Terracotta Sun`, `Forest Canopy`, `Neon Cobalt`, `Violet Storm`, `Monochrome Carbon`).
- **Orb Suara 3D Three.js & Rute Audio Bluetooth SCO/BLE**: Mengganti orb suara menjadi shader gyroid Pastel Plasma 3D Three.js interaktif (dengan fallback 2D otomatis pada GPU lunak), pemrosesan spektrum di Web Worker (`nawakWorker.ts`), serta pemilih perangkat output audio & toggle `MODE_IN_COMMUNICATION` untuk TWS/headset Bluetooth.
- **Multi-Surface Android 17 & Companion Split**: Menambahkan Interactive Picture-in-Picture (`enterVoicePip`), App Bubbles (`openChatBubble`), Continue On Handoff (`handoffSession`), Live Updates notifikasi tugas (`publishLiveUpdate`), panel eksekusi 25 MCP tools/AppFunctions di `OmniRoute` (`agent-itsmefsw`), mode Companion Split (`Ngobrol` | `Studio`) pada layar lebar/tablet/foldable, dan pintasan keyboard (`Ctrl/Cmd+K`, `Ctrl/Cmd+Shift+S`).

### Changed
- **Kinerja Zero-Lag 60/120Hz & Penyimpanan Lokal**: Mengaktifkan R8 Full Mode (`android.enableR8.fullMode=true`), Baseline Profiles & Startup Profiles, pemisahan chunk Vite (`vendor-three`, `vendor-motion`, `vendor-virtual`, `vendor-capacitor`), virtualisasi daftar `@tanstack/react-virtual` di chat & explorer file, offloading cache ke IndexedDB (`idbStore.ts`), serta layer hardware WebView & event `windowInsetsChanged` untuk keyboard IME mulus.

## [0.9.3-beta] - 2026-12-12
### Fixed
- **CI `VERSIONING.md` Gate (`.github/workflows/android-ci.yml`)**: Memperbaiki error sintaks bash pada step `Enforce VERSIONING.md policy` akibat nested single-quote di regex `APP_CURRENT_VERSION` dengan memindahkannya ke heredoc `node <<'NODE'` serta memvalidasi konsistensi versi `package-lock.json`.
- **Overflow Horizontal Pesan & URL Panjang (`NgobrolView`)**: Menambahkan pembungkusan kata/URL (`[overflow-wrap:anywhere]`, `min-w-0`, `overflow-x-hidden`) di viewport chat, bubble pengguna, markdown asisten, inline `<code>`, langkah berpikir, dan komposer agar URL panjang tidak lagi melebar keluar layar.

### Changed
- **Bubble Pengguna Full-Rounded Android 17 & Dropdown Kolapsibel**: Memperbarui `UserMessageBubble` agar pesan pendek memakai kapsul `rounded-full` dan pesan panjang memakai `rounded-[28px]` bergaya Gemini dengan batas ringkas (~4 baris), gradasi bawah halus, serta tombol dropdown bulat di kanan bawah untuk memperluas atau menciutkan isi teks penuh.
- **Tombol Gulir ke Bawah Bergaya Gemini**: Menambahkan tombol panah melayang di atas komposer saat pengguna menggulir naik ke riwayat chat.

## [0.9.2-beta] - 2026-12-12

### Fixed
- **Chatbox Gemini Multiline & Newline Behavior (`v0.9.2-beta`, Build 15)**: Memperbaiki bug pada komposer `NgobrolView` di mana teks panjang ikut terpotong/tertutup ketika baris meluas (menghapus `flex-1` collapse di `flex-col`, menambah dependensi ukuran di `useLayoutEffect`, serta melacak tinggi overlay komposer via `ResizeObserver` untuk padding daftar pesan dinamis). Menekan `Enter` kini membuat baris baru, sedangkan tombol Kirim atau `Ctrl/Cmd+Enter` mengirim pesan.

### Changed
- **Redesign Pengaturan Appearance Material You (Android 17)**: Merombak tampilan *Appearance & Material You* pada `SettingsViews.tsx` dengan kartu mode bertema pratinjau ponsel (System/Light/Dark), switch `M3Switch` Material 3 Expressive, grid 2-kolom **NawakAi Seed Palette** dengan `NawakAppIcon` di swatch aktif dan pemilih **Custom Seed**, serta kartu konsisten untuk Notifikasi, Privasi, Data, dan Bahasa.
- **Kelonggaran Motion, Responsivitas & Kelengkapan Menu Android 17**: Menambahkan transisi `AnimatePresence` yang menghormati `reducedMotion` di routing `App.tsx`, `AppShell`, `HomeView`, `VoiceView`, `StudioView`, `SkillsView`, `TasksView`, `HistoryLibraryView`, dan `OnboardingFlow`; mengaktifkan Undo/Redo per file di `NawakStudio`; menghubungkan peluncuran skill suara ke input `NawakVoice`; serta melindungi strip filter horizontal dari konflik swipe drawer.

## [0.9.1-beta] - 2026-12-12

### Fixed
- **Safe Clipboard & Share Fallback (`v0.9.1-beta`, Build 14)**: Menambahkan helper `copyTextSafely` di `nativeBridge.ts` untuk menangani `NotAllowedError` saat dokumen tidak fokus (misalnya setelah menutup dialog `navigator.share`), dengan fallback `execCommand("copy")` yang aman di `NgobrolView` dan `AppShell`.

## [0.9.0-beta] - 2026-12-12

### Added
- **Standar Versi Permanen (`VERSIONING.md`)**: Menambahkan `VERSIONING.md` di root repositori beserta gate validasi otomatis di CI (`.github/workflows/android-ci.yml`) untuk menyelaraskan `versionName` (`0.9.0-beta`), `versionCode` (`13`), `package.json`, `APP_CURRENT_VERSION`, dan `CHANGELOG.md` secara permanen pada setiap rilis.
- **Swipe-Right App Drawer Gesture**: Menambahkan gestur geser kanan interaktif yang mengikuti jari secara real-time di `AppShell` (dan di dalam chat `NawakNgobrol`) dengan spring physics, backdrop scrim adaptif, serta gestur geser kiri untuk menutup drawer dengan mulus.

### Changed
- **Redesign Chatbox Bergaya Gemini**: Merombak komposer `NgobrolView` agar lebih bersih, responsif, dan bebas lonjakan layout saat fokus; mempertahankan tombol `+` terpisah di kiri dengan animasi spring tactile, transisi mulus 1-baris ke 2-baris saat multiline/lampiran/tool aktif, serta gradien fade halus di belakang komposer.
- **Animasi & Responsivitas Menu `+` (Modal Sheet)**: Menambahkan spring physics, dukungan drag-to-dismiss vertikal pada ponsel, panel mengambang responsif pada layar lebih lebar, serta transisi halus antara menu utama dan picker `Library`.
- **Jawaban Bot Tanpa Latar Belakang**: Menghapus seluruh background gradient dan kotak card pada blok berpikir langsung (`"Sedang berpikir"`), proses berpikir kolapsibel, dan teks balasan asisten agar tampil menyatu langsung di atas kanvas seperti Gemini.

## [0.8.0-beta] - 2026-12-12

### Changed
- **Hybrid Web-to-Native Capacitor Architecture (`v0.8.0-beta`, Build 12 / `versionCode 12`)**: Migrated Android APK packaging to Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`, `@capacitor/browser`, `@capacitor/status-bar`, `@capacitor/haptics`) serving the single unified bundle from `prototype/phase-1-web/` so Google AI Studio Preview, Web/PWA, and Android Release APK render 100% identically.
- **Android Engine & Build Pipeline**: Converted `MainActivity.kt` into Capacitor `BridgeActivity` with `enableEdgeToEdge()`, runtime `RECORD_AUDIO` + `POST_NOTIFICATIONS` permission checks, Android 17 (`compileSdk = 37`, `compileSdkMinor = 2`, `targetSdk = 37`, `minSdk = 26`), R8 minification & resource shrinking (`isMinifyEnabled = true`, `isShrinkResources = true`), and dedicated release keystore signing in Gradle + GitHub Actions CI (`NawakAi-v0.8.0-beta-release.apk` & `NawakAi-debug.apk`).
- **Edge-to-Edge Safe-Area & Native Bridge Guards**: Added `Capacitor.isNativePlatform()` guards across all native plugins (preserving 100% browser/PWA compatibility), synchronized Android hardware Back button with drawers/modals/submenus before app exit, synced StatusBar dark/light icons with active Material You themes, added light haptics on key actions, and wired external APK download links to `@capacitor/browser`.

### Removed
- Removed duplicated Jetpack Compose UI/data/peripheral Android files (`app/src/main/java/com/nawakai/fsw/ui`, `data`, `peripherals`) and Compose compiler/BOM dependencies while retaining all launcher icon assets (`mipmap-*`, `drawable-nodpi/`).

## [0.7.0-beta] - 2026-12-12

### Added
- **In-App OTA APK Updater & Android Notifications**: Added real GitHub Releases API polling, dismissible update banner, high-priority Android notification deep-linking directly into the in-app updater dialog, live APK download progress bar, `REQUEST_INSTALL_PACKAGES` handling, and direct `FileProvider` APK installer (`v0.7.0-beta`, `versionCode 11`).
- **Gemini-Exact Live Thinking Timeline & Collapsible Process Disclosure**: Added progressive multi-step `"Sedang berpikir"` gradient aurora block during generation, collapsible `"Menampilkan proses berpikir · N langkah"` timeline on responses, clean markdown bold/inline-code formatting, and Gemini action row (`👍`, `👎`, `Bagikan`, `Salin`, `⋯`, `🔊`).
- **Gemini `+` Modal Bottom Sheet & Camera/Gallery/Library Attachments**: Replaced floating pill menu with Gemini-style bottom sheet featuring `Foto`, `Kamera`, `File`, inline `Library` picker, 4 tool modes (`Buat gambar`, `Canvas`, `Deep Research`, `Pembelajaran terpandu`), and `Kecerdasan Personal [Labs]` switch, plus inline image thumbnail strip and fullscreen lightbox preview.

### Changed
- **100% Web, Preview & Android APK UI Parity**: Morphing Gemini chatbox (`28dp` idle pill <-> `22dp` focused multiline composer) with detached `52dp` `+` button, borderless header buttons, hidden hamburger menu on stacked subheaders (`Settings / Personalization`, `NawakStudio / Project`), filled `primary` `+ Baru` pill, and unified Chrome-style `Personalization` wireframe thumbnails, borderless palette circles, and 4-column 34 App Icons grid.


## [0.6.0-beta] - 2026-12-11

### Changed
- **100% Preview, Web & Release APK Visual Parity (`v0.6.0-beta`, `versionCode 10`)**: Synced Material You default seed (`#2563EB` Pixel Blue with explicit Android 17 Wallpaper option), all 6 palettes, Glass/Solid surface styles, Typography (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`), 34 grouped `.webp` App Icons, 6-step Onboarding, RectangleShape App Drawer, Gemini 2-row Ngobrol composer, and Studio 4-step wizard + 5-tab workspace.
- **Persistent State & Complete Interactive Flows**: Added local JSON state persistence (`NawakStateStore`) for conversations, Studio projects, tasks, and library items, working Like/Dislike message toggles, Artifact Preview sheets, JSON ShareSheet exports, and 6-step Onboarding BackHandler.

### Added
- **Full Android Intent & Recommendation Engines**: Ported whole-sentence intent routing (approval gates, clarification prompts, code attachment escalation) and habit/focus-weighted zig-zag recommendations cleanly to Kotlin.
- **Real Android Hardware & OS Peripherals**: Integrated `AudioRecord` live RMS/band orb reactivity, `SpeechRecognizer` voice dictation & commands, `TextToSpeech` read-aloud (`Bacakan` & voice feedback), `PickVisualMedia`/`OpenDocument` image and file attachments, and Android `NotificationCompat` alerts with just-in-time runtime permissions (`RECORD_AUDIO`, `POST_NOTIFICATIONS`).

## [0.5.0-beta] - 2026-12-11

### Changed
- **1000% UI/UX & Theme Parity (Preview, Web & Android APK)**: Defaulted all three surfaces to **Android 17 Material You** + **Material 3 Expressive** (`SDK 37`, `versionCode 9`, `versionName "0.5.0-beta"`), matching Bento colors, dark/light system surfaces, and component hierarchy identically.
- **Home Screen Cleanup**: Removed the Quick Intent Router bar and decorative SVG waves/ambient blur for a clean theme-driven background, while showing 4 recent History items (`conversations` + `projects`).
- **Auto-Scrambled Ngobrol Shortcuts**: Removed the manual `"Acak"` button; adaptive zig-zag prompt pills now auto-scramble on every app/chat open based on local habit cache.
- **Single-Back Stacked Submenu Headers & Global Back Guard**: Removed duplicate mobile back buttons and lifted parent titles (`Settings` / `NawakStudio`) cleanly above submenu titles; implemented full `BackHandler` / `popstate` guard so Back steps through drawers, submenus, and tabs to Home before exiting.
- **Transparent Floating Composer & Drawer Footer**: Made the Ngobrol bottom composer wrapper and detached `+` button 100% transparent over scrollable chat content with smooth dynamic multiline expansion, and removed the gradient backdrop + avatar outer border ring in the App Drawer footer.

### Added
- Upgraded Android project globally to **Android 17 (API/SDK 37)** with AGP `9.5.3`, Gradle `9.9.3`, Compose BOM `2026.11.01`, Material 3 `1.5.0` (`MaterialExpressiveTheme`), `enableEdgeToEdge()`, and predictive back (`android:enableOnBackInvokedCallback="true"`).
- Added **Material You** as an official sixth app theme across both Android and Web, synced with dynamic wallpaper seed generation (`#2563EB` / system wallpaper + live seed swatches).
- Redesigned the App Drawer with a compact header (circular Search toggle & Light/Dark theme toggle), grouped **Disematkan** & **Obrolan** sections with persistent pin/unpin controls, and a floating bottom **Obrolan** pill CTA + user initials popover.
- Replaced static Ngobrol suggestion cards with adaptive **zig-zag staggered shortcut recommendations** ranked dynamically from local user habit cache and manual shuffle controls.
- Fixed silent dynamic-color sync, local history privacy cleanup on `saveLocalHistory = false`, toast timeout races, and consolidated active branches into `main`.
- Expanded the repository overview with the product vision, tagline, three core experiences, agent orchestration, Skills, architecture, development status, roadmap, and collaboration guidance.
- Added detailed end-to-end workflows for NawakAi routing, NawakNgobrol, NawakStudio, NawakVoice, approval gates, and task lifecycle/status transparency.
- Added a brand story explaining **Nawak** as the Malang *Boso Walikan* form of **kawan** (friend/companion), and its meaning as the identity behind NawakAi.
- Added PWA manifest and install icon assets for 192×192, 512×512, and maskable 512×512 variants.
- Added a Workbox-backed service-worker/PWA setup to the web prototype.
- Added a web PWA install experience and related install-state handling.
- Added Android application foundation using Kotlin and Jetpack Compose.
- Added web prototype foundation for the NawakAi workspace.

### Changed
- Updated the product shell and visual system toward Android 17 / Material 3 Expressive with semantic theme tokens.
- Added five palette families with light/dark variants and theme persistence/pre-paint hydration.
- Expanded Settings with theme preview and grouped icon choices.
- Refined NawakNgobrol composer behavior, mobile header layout, Studio brief navigation, and NawakVoice orb responsiveness.
- Removed bottom navigation in favor of the app-drawer-centered navigation model, consistent with the owner's product decision.
- Updated web build dependency alignment for Vite 8 compatibility.

### Fixed
- Addressed the web preview's PWA installability configuration gap by adding the manifest, icon references, and service-worker setup.
- Improved mobile composer attachment-menu positioning and prevented the header title from clipping on narrow layouts.

### Documentation
- Added and maintained the Master Builder, product vision, navigation map, onboarding workflow, architecture/security notes, roadmap, and phase handoff/review documents.
- Recorded the PWA installability investigation, implementation, and verification evidence in the Phase 1 review document.

## Release policy

- No semantic version or public release is declared yet.
- A release entry will be added when the owner approves a version and its verified artifacts.
- Features that are only represented by UI, mock data, or architecture documents must not be described as production-ready.
