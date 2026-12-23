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
