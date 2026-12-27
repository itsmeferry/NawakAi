# Verifier Faktual @RisetWeb (Optimasi Engine Tahap 4)

Verifier QA (`server/verifier.ts`) untuk intent `research` kini memeriksa
keterlacakan klaim ke sumber, bukan hanya keberadaan sitasi:

1. **Sumber harus valid dan terverifikasi** — sitasi tanpa URL http(s) yang
   valid atau berstatus `verified: false` tidak dihitung. Penanda `[n]` atau
   URL di teks jawaban saja tidak cukup tanpa daftar sumber hasil pencarian,
   karena rujukan seperti itu tidak bisa diverifikasi.
2. **Penanda dalam jangkauan** — setiap `[n]` harus menunjuk sumber yang ada
   di daftar (`research_citation_marker_invalid`).
3. **Tautan cocok dengan hasil pencarian** — URL di teks jawaban harus ada
   pada daftar sumber (URL penuh atau domainnya); tautan di luar daftar
   ditolak (`research_source_mismatch`).
4. **Klaim angka/tanggal ditandai** — kalimat berisi persen, nominal uang,
   tahun, atau angka berunit tanpa penanda sitasi ditandai
   `research_claims_unsupported`: error (loop perbaikan) bila penanda sitasi
   dipakai di jawaban, warning bila tidak ada penanda sama sekali (mis.
   ringkasan grounding; daftar sumber tetap tampil di UI).

Isu error yang lolos loop perbaikan dikirim dengan catatan QA terlihat
(status `degraded`), tidak pernah diam-diam.

Batas jujur: pemeriksaan ini heuristik luring — ia memastikan klaim
tertelusur ke sumber yang benar-benar ditemukan, bukan membuktikan isi
sumber mendukung klaim tersebut. Verifikasi semantik klaim-vs-isi-sumber
butuh pembacaan isi halaman/LLM judge dan belum dikerjakan.
