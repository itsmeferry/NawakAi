# Transport Teks NawakNgobrol

Jawaban teks biasa NawakNgobrol memakai satu transport: BFF
`POST /chat/completions` melalui `bffClient.chatCompletion`.
Gateway model, fallback penyedia, template planner, dan scrub istilah
internal ditangani server, sehingga klien tidak lagi memanggil gateway
langsung dari perangkat atau proxy generate terpisah.

Jalur khusus tetap terpisah: Mode Berpikir ke orchestrator BFF, serta
gambar, video, riset, dan dokumen ke endpoint BFF masing-masing. Bila BFF
tidak terjangkau atau mengembalikan `local-safe`, Ngobrol jatuh ke fallback
lokal jujur (`local-offline`, `isError: true`) agar UI menawarkan coba lagi.

Konfigurasi gateway klien (`omniRouteEnabled`, `omniRouteBaseUrl`,
`omniRouteApiKey`) tidak lagi dipakai transport teks Ngobrol. Pengaturan
itu masih dipakai NawakVoice dan fallback NawakStudio, jadi UI Pengaturan
tidak diubah pada langkah ini.

## NawakVoice (penyatuan sebagian)

NawakVoice memakai keputusan router yang sama untuk prompt berat saja
(`decideVoiceRoute` di `web/src/services/voiceStreamEngine.ts`, di atas
`decideNgobrolDispatch`):

- Sapaan/pertanyaan ringan: jalur stream suara langsung yang sudah ada
  (`direct_fast`, label "Suara Cepat") demi latensi TTFA.
- Isyarat Mode Berpikir, perbandingan/keputusan, atau cue eksplisit
  `@Berpikir` / "mode berpikir" / "pikirkan dulu": orchestrator BFF
  `thinking_agent` (label "Mode Berpikir · BFF"), anggaran maks 2 loop.
- Isyarat riset web: orchestrator BFF mode `research` (label
  "Riset Web · BFF"), anggaran maks 3 loop, sitasi di transkrip.

Jawaban BFF ditampilkan penuh di transkrip; TTS hanya membacakan
ringkasan inti (`summarizeForSpeech`). Batas tunggu suara 30 detik;
bila BFF gagal/kosong/timeout, suara jatuh ke jalur langsung dengan
catatan jujur di transkrip (tidak dibacakan). Barge-in dan antrean
TTS tidak berubah karena chunk lisan tetap lewat `onSentenceChunk`.
