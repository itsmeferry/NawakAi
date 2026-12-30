# Memori dan pelajaran kesalahan (M1)

## Audit keadaan sebelum M1

- Memori jangka panjang sudah opt-in dan mati secara bawaan
  (`server/memoryStore.ts`): tanpa consent tidak ada yang disimpan
  atau diambil; mencabut consent menghentikan daftar/ambil/tambah,
  item lama tetap ada sampai pengguna menghapusnya sendiri.
- Konsolidasi (`server/memoryConsolidation.ts`) mengenal episodik
  90 hari dan semantik/prosedural 180 hari, dedupe terbaru menang,
  ekstraksi masih pola eksplisit. Embedding hibrida mati kecuali
  diaktifkan lewat env.
- Koreksi pengguna dan kegagalan backtest sudah menjadi kandidat
  dataset berstatus pending (`server/correctionStore.ts`,
  `server/backtestCandidates.ts`), teks diredaksi, ditinjau manusia,
  tidak pernah mengubah prompt/routing otomatis.
- Pengambilan memori relevan sudah dipakai Ngobrol dan orchestrator
  lewat satu blok konteks opt-in; tamu tidak pernah mendapat memori.
- Kekurangan yang ditutup M1: belum ada catatan terstruktur
  konteks, letak salah, dan seharusnya bagaimana, sehingga NawakAi
  belum bisa belajar dari kesalahannya sendiri per pengguna.

## Skema M1

Tabel `memory_lessons` (migrasi 016) dan `server/memoryLessons.ts`:

- Sumber: `thumbs_down`, `user_correction`, `backtest_failure`.
- Permukaan: `ngobrol`, `studio`, `voice`, `backtest`. Permukaan hub
  sengaja tidak ada: memori pribadi tidak masuk/keluar lewat hub.
- Isi: kategori, konteks, letak salah, seharusnya bagaimana.
  Teks diredaksi dan dibatasi 500 karakter sebelum simpan.
- Status awal selalu `pending`; kejadian sama menaikkan
  `occurrences`, bukan membuat baris baru.
- Retensi 180 hari lewat `expires_at`.
- Endpoint terautentikasi `POST/GET/DELETE /memory/lessons`:
  simpan hanya saat consent opt-in aktif, daftar hanya saat consent
  aktif, hapus tetap bisa saat consent mati.

## Batas tahap

M1 hanya audit dan skema. Belum ada ekstraksi otomatis (M2), belum
ada pengambilan pelajaran saat menjawab (M3), dan belum ada kaitan
ke lingkaran belajar harian/golden (M4). Pelajaran berstatus pending
tidak mengubah jawaban apa pun.

## M2 — Ekstraksi otomatis dan koreksi menang

- Ekstraksi otomatis dari pesan pengguna (tetap hanya saat consent
  opt-in aktif): nama, panggilan, pekerjaan, domisili, proyek, gaya
  bahasa, kesukaan/ketidaksukaan, kebiasaan, dan perintah ingat.
  Pesan asisten tidak diekstrak; data sensitif (password, PIN, OTP,
  NIK, rekening, token, dan sejenisnya) tidak pernah masuk memori.
- Slot fakta tunggal (nama, panggilan, pekerjaan, domisili, gaya
  bahasa): nilai terbaru menggantikan yang lama, tidak menumpuk.
  Koreksi pengguna ("koreksi:", "sebenarnya", "bukan X tapi Y")
  berconfidence tertinggi dan menggantikan ingatan lama yang
  bertentangan; jumlah yang tergantikan dilaporkan sebagai
  `superseded` pada hasil konsolidasi.
- Hasil ekstraksi tampil di daftar memori pengguna dan bisa dihapus
  seperti biasa. Tamu tidak disimpan; hub tidak menerima memori
  pribadi. Tanpa migrasi baru: memakai tabel memori yang sudah ada.
- Batas: belum pengambilan pelajaran kesalahan saat menjawab (M3)
  dan belum kaitan lingkaran belajar harian (M4).
