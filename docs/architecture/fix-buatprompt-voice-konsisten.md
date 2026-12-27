# Fix Buat Prompt bocor + suara interview berubah (v0.11.98)

## Buat Prompt

Kasus: `@BuatPrompt untuk ai studio pembuatan video hyper realistis
spiderman` dijawab dokumen arsitektur workflow JSON + contoh email.

Akar masalah:

1. Mention `@BuatPrompt` dibuang `heuristicPlan` dari `normalizedPrompt`,
   dan `planUserRequest` memilih template dari teks ternormalisasi itu.
   Tanpa kata "prompt" terpisah, template draf dokumen (canvas+writing)
   menang atas `nawak-buat-prompt`.
2. Suffix `[MODE CANVAS]` menyuruh menyusun draf dokumen lengkap,
   bertabrakan dengan tugas menulis prompt.
3. Verifier belum memeriksa kebocoran format Buat Prompt.

Perbaikan: mention eksplisit memilih template pasti, skor mention menang
mutlak, pemilihan template memakai prompt mentah, suffix khusus
`[MODE BUAT PROMPT]`, template membedakan Google AI Studio vs Nawak
Studio dan melarang arsitektur/workflow/tabel/JSON/email kecuali diminta,
karakter berhak cipta ditulis deskripsi generik + catatan. Verifier
`buat_prompt_leak` menolak output tanpa satu blok kode, >4500 karakter,
atau memuat bagian bocor yang tidak diminta, sehingga loop perbaikan
mengulang.

## Suara interview

Akar masalah: fallback per kalimat — kalimat dari cache/generated
ElevenLabs bergantian dengan suara perangkat untuk kalimat yang gagal
generate; `generatedDisabled` dan promise gagal di `prefetched` tidak
pernah dibersihkan, jadi sekali gagal bisa membekukan campuran itu.

Perbaikan: identitas suara dikunci selama sesi interview
(`lockSession`/`unlockVoiceSession`), provider diputuskan sekali per
sesi/giliran (`nextVoiceProviderMode`): gagal di awal = seluruh sesi
suara perangkat, sudah generated lalu gagal = pindah sekali sesudah
satu retry dan diumumkan ke pengguna. `reset()` membersihkan
`prefetched`/`generatedDisabled` di luar sesi terkunci.

Batas: kualitas/tempo suara akhir tetap perlu tes HP; bila kuota
ElevenLabs habis, sesi tetap suara perangkat tetapi konsisten dan
diumumkan.
