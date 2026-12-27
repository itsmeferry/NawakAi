# Video Provider — Tahap 5

Audit 2026-12-27. Tidak ada pendaftaran/pembayaran yang dilakukan; aktivasi
tetap keputusan Ferry di Render.

## Kondisi sebelumnya

Adapter lama hanya generik gaya OpenAI (`POST {base}/videos/generations`,
Bearer, poll `{submit}/{id}`). Provider populer tidak cocok dengan bentuk
itu, jadi mengisi env saja belum cukup.

## Opsi gratis/murah (harga publik, cek ulang sebelum bayar)

| Opsi | Perkiraan biaya | Catatan |
| --- | --- | --- |
| Gratis API | Tidak ditemukan | Veo/Gemini API tanpa free tier video; Cloudflare Workers AI tidak punya model text-to-video |
| Replicate (Wan) | ±$0,05–0,10/detik 720p | 5 detik ±$0,25–0,50; pay-per-use |
| fal.ai (Wan/LTX/PixVerse) | ±$0,025–0,10/detik | 5 detik ±$0,13–0,50; kredit prabayar |
| Gemini Omni Flash | ±$0,07/detik 720p | Kunci Gemini yang ada, tetapi bentuk API berbeda (belum diadapter) |
| Veo 3.1 Lite (Google Cloud) | $0,05/detik 720p | Perlu proyek Google Cloud berbayar |

Harga berubah cepat dan berbeda antar sumber; angka di atas kisaran publik
Desember 2026, bukan janji. Kuota harian server (`DAILY_VIDEO_QUOTA`,
bawaan 10) tetap membatasi biaya tak terduga.

## Adapter sekarang

`VIDEO_PROVIDER` memilih bentuk API, bawaan `generic` (perilaku lama):

```text
# fal.ai — base URL boleh kosong (default queue.fal.run)
VIDEO_PROVIDER=fal
VIDEO_API_KEY=<kunci fal>
VIDEO_MODEL=<id model fal>

# Replicate — base URL boleh kosong (default api.replicate.com/v1)
VIDEO_PROVIDER=replicate
VIDEO_API_KEY=<token replicate>
VIDEO_MODEL=<owner/model>

# Generik gaya OpenAI (lama)
VIDEO_PROVIDER=generic
VIDEO_API_BASE_URL=<base>
VIDEO_API_KEY=<kunci>
VIDEO_MODEL=<model opsional>
```

Keamanan: URL status/hasil/video tetap melewati guard SSRF yang sama
(https publik atau origin provider), batas unduhan 50 MB, pesan error
provider tidak lagi diteruskan mentah ke pengguna/log, kunci hanya di
header server. Tanpa env lengkap, `@BuatVideo` tetap blueprint jujur.
