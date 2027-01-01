# Video V1 — Audit Kandidat Provider Gratis

Audit 1 Januari 2027, tahap V1 blueprint coding/video (Bagian 5 dan 10.8
nomor 6). Dokumen saja, tanpa kode: tidak ada pendaftaran, kunci, atau
pembayaran yang dilakukan. Aktivasi provider tetap keputusan Ferry.
Kondisi NawakAi saat audit: adapter `generic`/`fal`/`replicate` ada di
`server/videoPipeline.ts`, belum ada provider terkonfigurasi di produksi
(`videoProviderConfigured: false`), kuota harian server
`DAILY_VIDEO_QUOTA` (bawaan 10), kuota blueprint 2 render/hari/pengguna
terdaftar dan tamu tidak bisa render.

Kriteria audit per blueprint: syarat produksi/komersial, privasi dan
pelatihan data, wilayah akun Indonesia, kartu pembayaran, batas gratis
dan masa berlakunya, watermark, resolusi/durasi, API async dan polling.

## Tabel audit

| Kriteria | Agnes AI (`agnes-video-2.5-flash`) | CogVideoX-Flash (Zhipu BigModel) | Seedance (BytePlus ModelArk) |
| --- | --- | --- | --- |
| Harga gratis | $0/detik harga trial pengguna default; harga daftar $0,025/detik 720P | Gratis per panggilan di platform BigModel (Tiongkok daratan) | Tidak ada tier gratis Seedance; berbayar per token/video |
| Masa berlaku gratis | Terbatas waktu, tanggal akhir mengikuti pengumuman platform dan tagihan akun; bukan paket permanen | Model Flash ditandai gratis tanpa batas panggilan terpublikasi; kebijakan bisa berubah | Trial inferensi pengguna baru tidak mencakup aktivasi Seedance |
| Kartu/saldo awal | Tidak ditemukan syarat kartu untuk kunci trial di halaman harga resmi; wajib diverifikasi saat Ferry mendaftar sendiri | Pendaftaran BigModel daratan butuh nomor ponsel daratan dan verifikasi nama asli menurut pelacak pihak ketiga; belum terverifikasi dari akun Indonesia | Aktivasi Seedance butuh saldo/paket sekitar US$30 menurut dokumentasi dan pelacak; tidak cocok dengan batas dana saat ini |
| Wilayah Indonesia | Situs internasional berbahasa Inggris, operator Singapore Sapiens Technology; tidak ditemukan larangan wilayah di halaman harga | Jalur internasional Z.ai hanya menawarkan `cogvideox-3` berbayar US$0,2/video, bukan Flash gratis | BytePlus internasional tersedia, tetapi berbayar |
| Resolusi/durasi | 720P saja untuk Flash, klip 4–12 detik; text/keyframe/referensi gambar-audio | 5/10 detik, 720p/1080p menurut dokumentasi plugin pihak ketiga; prompt maks. 512 karakter | 480p–4K tergantung model, durasi lebih panjang, kualitas tertinggi dari tiga kandidat |
| API async/polling | Async: `POST /v1/videos` lalu poll hasil dengan task/video id | Async: submit `videos/generations` lalu query status tugas | Async task ModelArk dengan polling status |
| Watermark/komersial | Tidak dinyatakan di halaman harga; wajib dibaca di syarat layanan sebelum produksi | Syarat komersial model gratis daratan belum terverifikasi untuk pengguna Indonesia | Berbayar: tanpa watermark dan hak komersial menurut pelacak; syarat khusus video BytePlus berlaku |
| Privasi/pelatihan data | Kebijakan privasi yang dikutip pelacak: konten pelanggan Enterprise/Token Plan berbayar tidak dipakai melatih secara bawaan; tier API gratis dapat dipakai untuk pelatihan kecuali opt-out. Prompt/gambar pengguna tidak boleh sensitif sampai opt-out terverifikasi | Belum terverifikasi untuk akun luar daratan | Dokumen pemrosesan data ModelArk tersedia; tetap berbayar |
| Kecocokan adapter | Bentuk submit/poll mirip pola generik, tetapi path hasil berbeda; perlu adapter baru di V2, bukan sekadar env | Bentuk `videos/generations` + query tugas mirip adapter generik, tetapi akses akunnya yang jadi penghalang | Perlu adapter ModelArk sendiri di V2 bila suatu saat dipilih |

Sumber resmi yang dibaca 1 Januari 2027:

- Harga Agnes AI: https://www.agnes-ai.com/en/docs/pricing
  (diperbarui 31 Desember 2026; Flash $0 trial, daftar $0,025/detik,
  trial hanya pengguna default, akhir promosi mengikuti pengumuman).
- Syarat layanan Agnes: https://app.agnes-ai.com/terms
  (operator Singapore Sapiens Technology Pte. Ltd.).
- Video Z.ai internasional: https://docs.z.ai/api-reference/video/generate-video
  dan https://docs.z.ai/guides/overview/pricing
  (hanya `cogvideox-3`, US$0,2/video, 5/10 detik, maks. 4K).
- Aktivasi Seedance BytePlus:
  https://docs.byteplus.com/en/docs/ModelArk/seedance-model-activation-usage-and-refund
  (halaman resmi aktivasi/pemakaian/pengembalian; isi detail butuh
  JavaScript, angka saldo aktivasi dari pelacak pihak ketiga Desember
  2026, wajib diverifikasi di konsol sebelum membayar apa pun).

Angka pihak ketiga di tabel ini ditandai sebagai belum terverifikasi dan
tidak boleh jadi dasar pembayaran. Harga dan kebijakan gratis berubah
cepat; cek ulang halaman resmi pada hari pendaftaran.

## Rekomendasi

1. **Agnes AI layak dicoba sebagai kandidat pertama, dengan pagar.**
   Satu-satunya yang gratisnya bisa dijangkau akun internasional tanpa
   saldo awal yang terpublikasi. Pagarnya: hanya model Flash trial,
   kuota blueprint 2 render/hari/pengguna terdaftar tetap ditegakkan
   server, tamu tidak bisa, prompt/gambar sensitif dilarang dikirim
   sampai status opt-out pelatihan tier gratis terverifikasi di akun
   Ferry, dan begitu harga trial berakhir render berhenti jujur atau
   meminta persetujuan biaya (harga daftar 5 detik 720P sekitar
   US$0,125) — tidak ada tagihan diam-diam.
2. **CogVideoX-Flash ditolak untuk sekarang.** Gratisnya hanya di
   platform daratan dengan penghalang nomor ponsel/verifikasi nama
   asli; jalur internasional Z.ai yang sudah dipakai NawakAi untuk teks
   hanya menjual `cogvideox-3` US$0,2/video. Bila Ferry suatu saat
   bersedia membayar per video, ini opsi termurah yang akunnya sudah
   ada, tetapi itu keputusan biaya terpisah.
3. **Seedance ditolak untuk sekarang.** Tidak ada gratis, aktivasi
   butuh saldo awal, biaya per klip tertinggi. Kualitasnya diakui,
   tetapi bertabrakan dengan batas dana saat ini.

## Keputusan yang diminta dari Ferry

- Setuju mendaftar Agnes AI sendiri dan memasukkan kuncinya ke Render
  (kunci tidak lewat chat), lalu V2+V3 dibangun di atas adapter Agnes
  dengan pagar di atas; atau
- Tolak semua kandidat, V2+V3 tetap dibangun dengan adapter yang ada
  dan render menunggu provider lain; atau
- Pilih jalur berbayar CogVideoX-3 lewat akun Z.ai yang sudah ada
  (US$0,2/video, persetujuan biaya sebelum render).

Sampai keputusan itu ada, `@BuatVideo` tetap blueprint jujur dan tidak
ada render pura-pura.
