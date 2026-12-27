# Prompts.chat Tahap 4 — Validasi Ide Bisnis (Submode Riset)

Basis: main `da8fdd4` (PR #158 merged), versi tetap v0.11.97-beta.
Dataset prompts.chat berlisensi CC0; yang diadaptasi polanya saja
(`Startup Idea Generator` + `Idea Validation and Scoring Market Research`),
ditulis ulang ringkas bahasa Indonesia, tanpa impor mentah.

## Keputusan bentuk

Validasi Ide Bisnis adalah **submode riset**, bukan skill katalog ke-17 dan
bukan @skill baru. Ia hidup di jalur `@RisetWeb` / intent `research` yang
sudah punya pencarian web + verifier faktual (tahap 4 optimasi), sehingga
klaim pasar/harga/pesaing wajib bersumber, bukan dari ingatan model.

## Yang berubah

- Template kurasi baru `nawak-validasi-ide-bisnis` di
  `server/promptEngine.ts`: persona + masalah, nilai tawar, segmen/ukuran
  pasar, pesaing, kanal, sumber pendapatan, biaya awal/jalan, risiko,
  skor validasi 1–10 per aspek beserta alasan, eksperimen validasi
  termurah minggu ini, kriteria lanjut/berhenti. Data hilang ditandai
  `[perlu data: ...]`; dilarang mengarang URL/sitasi/angka dan menjanjikan
  keuntungan pasti.
- Routing natural di `server/reasoningEngine.ts`: "validasi ide bisnis …",
  "ide bisnis", "peluang usaha/bisnis", "kelayakan usaha/bisnis",
  "riset pasar", "analisis pasar" → intent `research`.
- Pemilihan template: isyarat validasi bisnis memberi skor tambahan ke
  template submode sehingga menang atas `nawak-cek-fakta` generik; riset
  umum (mis. tren baterai) tetap memakai cek fakta.
- Backtest: permukaan 20 → 21 (`submode-validasi-ide-bisnis`, di luar 16
  skill katalog), golden 77 → 79, baseline per skill diperbarui.
  Test kualitas template menjaga penanda submode + batas 45–220 kata.

## Batas

- Skor validasi adalah penilaian model atas bukti yang ditemukan, bukan
  jaminan usaha berhasil; ukuran pasar lokal sering tidak punya sumber
  publik sehingga akan ditandai `[perlu data: ...]`.
- Server-side: aktif setelah merge + deploy Render, tanpa bump versi dan
  tanpa APK baru. Tidak ada perubahan web client di tahap ini.
