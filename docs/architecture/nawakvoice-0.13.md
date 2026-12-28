# Siklus 0.13 NawakVoice

Audit awal: NawakVoice ±70% (jalur jawab 80%, subtitle 75%, jalur
dengar 70%, tugas langsung 70%, barge-in 65%, approval voice 55%).
Cold start Render terbukti nyata (502 lalu 200 setelah ±40 detik).

## Tahap 1 — ukur latensi voice (server, tanpa bump)

Metrik per run dicatat ke ringkasan run (`server/runTelemetry.ts`,
migration 013), tanpa isi percakapan/PII:

- `first_token_ms`: token/chunk pertama LLM pada jalur stream voice.
- `first_tts_ms`: chunk TTS pertama siap di server (`/voice/tts`).
- `voice_total_ms`: total jawaban stream / total TTS.
- `tts_source`: `cache`, `elevenlabs`, atau `device`
  (server gagal, klien jatuh ke suara perangkat).
- `cold_start`: run pertama sejak proses hidup atau setelah idle
  lebih dari 10 menit.

Diagnostics terproteksi `/diagnostics/llm` menampilkan agregat
`runTelemetry.voice`: rata-rata + p95 token pertama, TTS pertama,
total, hit rate cache TTS, dan jumlah cold start hari berjalan.
Pencatatan fire-and-forget; kegagalan tidak menggagalkan jawaban.
Sebelum migration 013 dijalankan, insert dicoba ulang tanpa kolom
voice agar pencatatan lama tetap persisten.

### Cara membaca angka untuk keputusan tahap 2

- p95 token pertama tinggi, TTS pertama rendah: masalah di LLM/stream
  atau cold start, bukan TTS.
- TTS pertama tinggi dan hit rate cache rendah: kuota/generate
  ElevenLabs jadi titik lambat; perbanyak cache sapaan/kalimat umum.
- Cold start sering: mitigasi pemanasan BFF atau pindah hosting
  (Oracle) lebih berdampak daripada optimasi kode voice.
- Total tinggi padahal token pertama rendah: jawaban terlalu panjang
  untuk voice; persingkat gaya jawaban lisan.

## Tahap 2 — mitigasi cold start (server, tanpa bump)

- Endpoint `GET /api/bff/v1/warmup` ringan dan cepat: memicu
  pemanasan async, respons status/uptime seketika. Klien boleh
  memanggilnya saat aplikasi dibuka; keep-alive eksternal manual
  Ferry juga boleh menembaknya.
- Pemanasan internal saat proses hidup + lewat `/warmup`: hanya
  memuat sapaan 9 kombinasi yang SUDAH ada di cache (memori/
  Supabase) ke memori proses. Tidak generate, jadi tidak membakar
  kuota LLM/TTS. Sapaan belum ter-cache dilewati jujur.
- Jalur TTS retry jujur sekali pada error gateway 502/503 dengan
  timeout 30 detik per percobaan, agar proses baru bangun tidak
  langsung gagal dan request tidak menggantung.
- Cold start + jumlah retry tercatat di ringkasan run
  (`gateway_retries`, migration 014) dan agregat diagnostics
  `runTelemetry.voice.gatewayRetries`, tanpa isi percakapan.
- Health memuat `uptimeSec` + `warmupState`.

Batas jujur: sleep proses hosting gratis tidak bisa dihilangkan
dari kode server saja. Mitigasi ini mengurangi dampak yang terasa
(sapaan dari cache, retry sekali, warmup saat aplikasi dibuka),
bukan menghilangkan cold start. Solusi tuntas: hosting selalu
hidup (Oracle VM yang sedang diwar / tier berbayar) atau
keep-alive eksternal yang Ferry pasang sendiri.

## Tahap 3 — Azure resmi tidak dipakai (tanpa bump)

Keputusan Ferry 2026-12-28: Azure Speech tidak dipakai. Kode Azure
dihapus dari server (generate SSML, env `AZURE_SPEECH_*`, field
health `azureSpeechConfigured`, label sumber TTS `azure`), janji
UI/docs dibersihkan. Jalur suara resmi: cache -> ElevenLabs
Nadia/Arga/Sena -> suara perangkat. Env Azure tidak lagi diminta
di Render. Perubahan web masuk APK berikutnya.

## Tahap 4 — approval otomatis server, tanpa UI (tanpa bump)

Keputusan Ferry 2026-12-28: "Otomatis setujui semua tool yang
aman, tanpa tanya", tanpa UI tambahan, UI tidak diubah sama
sekali. Aturan server (`server/toolPermission.ts`):

- `buat-gambar`, `buat-dokumen`, `suara-tts`, `skill-mention`
  dan skill katalog: user terdaftar (member/user/developer) di
  app NawakAi sendiri otomatis `allow`, chat dan voice tampil
  persis seperti sebelumnya.
- `riset-web` tetap `allow`; `buat-video` tetap `deny` terkunci
  (blueprint).
- Tamu, Tier 0/1 lewat model, dan hub eksternal tetap dibatasi
  seperti harness tahap 4; usulan aksi hub (agenda, kas nota)
  tetap `ask` di aplikasi pemanggil.
- Tanpa konteks terdaftar default tetap `ask` (tidak permissive).

Nol file web/UI berubah di tahap ini.

## Tahap 5 — audio-device routing + echo guard (tanpa bump)

Routing di belakang layar, tampilan UI tidak diubah:

- Android 12+ memakai `setCommunicationDevice`; Android 8-11
  (minSdk 26) fallback jujur Bluetooth SCO / speakerphone.
  Prioritas: pilihan manual user -> Bluetooth (bila auto-route
  aktif) -> headset kabel/USB -> speaker. Pilihan utama gagal
  jatuh ke speaker dan dilaporkan apa adanya, tidak diklaim
  Bluetooth.
- `AudioDeviceCallback` mendeteksi device dicabut/dipasang tengah
  sesi, me-reroute otomatis (pilihan manual yang hilang jatuh ke
  fallback), lalu memberi tahu web (`audioDevicesChanged`) untuk
  menyegarkan daftar perangkat. Callback dilepas saat mode
  asisten mati / plugin dihancurkan; route dibersihkan
  (`clearCommunicationDevice`, SCO berhenti, mode normal).
- Audio focus + MediaSession yang ada tidak diubah.
- Echo guard barge-in (`web/src/services/bargeInEchoGuard.ts`):
  kalibrasi noise 260 ms dan sustained ±170 ms dipertahankan,
  ditambah lantai gema adaptif agar suara TTS sendiri lewat
  speaker tidak memicu interupsi palsu. Monitor tetap khusus web;
  di Android native mikrofon tetap milik SpeechRecognizer, jadi
  barge-in native belum diklaim.

Masuk APK berikutnya. Tes HP Ferry: speaker saja, Bluetooth,
headset kabel bila ada, bicara menyela saat TTS bicara, cabut
device tengah sesi lalu pasang lagi.

## Tahap 6 — polish subtitle sync (tanpa bump)

Audit menemukan jalur ngobrol utama belum memasang `onChunkStart`,
jadi subtitle tidak mengikuti chunk audio yang diputar. Polish
konservatif, tampilan dipertahankan:

- Jalur stream utama + preview suara memasang `onChunkStart`;
  subtitle berganti mengikuti chunk yang benar-benar diputar,
  bukan teks stream yang datang lebih dulu.
- Audio generated mengumumkan chunk pada event `playing` (audio
  benar-benar bunyi), bukan saat fetch selesai; suara perangkat
  tetap diumumkan saat chunk mulai diucapkan.
- Karaoke kata pertama tanpa jeda buatan dan tempo kata mengikuti
  `speechRate` user (0.8x-1.4x) selain tempo persona.
- Animasi masuk chunk/cue sebelumnya diperkecil ke fade 12px
  (aturan fade maks 20px) dan lebih singkat agar tidak kedip/
  lompat; posisi di atas mata, safe-area, chunk maks 7 kata,
  dan tanda baca tidak dibacakan tetap seperti sebelumnya.

Masuk APK berikutnya. Tes HP Ferry: jawaban panjang subtitle
berganti seiring suara, ganti kecepatan bicara, speaker mati,
barge-in di tengah kalimat, jawaban tugas (gambar/dokumen).

## Tahap berikutnya (belum dikerjakan)

Bump v0.13.0-rc terakhir setelah verifikasi dan tes HP tahap 5-6.
