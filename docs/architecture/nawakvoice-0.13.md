# Siklus 0.13 NawakVoice

Audit awal: NawakVoice ±70% (jalur jawab 80%, subtitle 75%, jalur
dengar 70%, tugas langsung 70%, barge-in 65%, approval voice 55%).
Cold start Render terbukti nyata (502 lalu 200 setelah ±40 detik),
Azure fallback belum aktif.

## Tahap 1 — ukur latensi voice (server, tanpa bump)

Metrik per run dicatat ke ringkasan run (`server/runTelemetry.ts`,
migration 013), tanpa isi percakapan/PII:

- `first_token_ms`: token/chunk pertama LLM pada jalur stream voice.
- `first_tts_ms`: chunk TTS pertama siap di server (`/voice/tts`).
- `voice_total_ms`: total jawaban stream / total TTS.
- `tts_source`: `cache`, `elevenlabs`, `azure`, atau `device`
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
  ElevenLabs jadi titik lambat; pertimbangkan Azure fallback aktif.
- Cold start sering: mitigasi pemanasan BFF atau pindah hosting
  (Oracle) lebih berdampak daripada optimasi kode voice.
- Total tinggi padahal token pertama rendah: jawaban terlalu panjang
  untuk voice; persingkat gaya jawaban lisan.

## Tahap berikutnya (belum dikerjakan)

2. Mitigasi cold start berdasarkan angka tahap 1.
3. Keputusan Azure fallback aktif atau resmi tidak dipakai.
4. Klien v0.13.0-rc: UI approval menyatu permission server,
   audio-device routing, polish subtitle. Bump terakhir.
