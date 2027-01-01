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

## M3 — Pengambilan ingatan relevan saat menjawab

- Satu pintu BFF untuk Ngobrol, Studio, dan Voice: blok konteks
  opt-in yang sama (`buildOptInMemoryBlock`) dipakai
  `/chat/completions`, `/chat/stream` (NawakVoice), dan orchestrator.
  Permukaan diteruskan pemanggil agar pelajaran permukaan yang sama
  berperingkat lebih tinggi.
- Ingatan pengguna yang relevan diambil seperti sebelumnya
  (peringkat leksikal + embedding opsional, maks 3, anggaran karakter
  bersama). Pelajaran kesalahan hanya ikut bila berstatus `active`
  (terverifikasi), belum kedaluwarsa, dan relevan dengan pertanyaan
  (tumpang tindih token konteks/kategori/letak salah melewati ambang);
  maks 2 pelajaran dengan jatah anggaran terpisah agar tidak terdesak
  daftar memori. Isi yang masuk konteks: konteks, kesalahan
  sebelumnya, dan seharusnya bagaimana, dengan perintah jangan
  mengulangi kesalahan yang sama.
- Pelajaran `pending`/`rejected` dan yang tak relevan tidak pernah
  masuk konteks jawaban. Consent mati, tamu, dan hub tidak mendapat
  apa pun; kegagalan pengambilan degradasi ke blok kosong, tidak
  pernah menggagalkan jawaban.
- Batas: belum ada endpoint pengaktifan pelajaran; status `active`
  diisi tinjauan manusia pada M4 (lingkaran belajar harian), jadi
  sampai M4 pelajaran hasil M1/M2 tetap pending dan belum mengubah
  jawaban. Fondasi ubah status ada di server tanpa rute publik.

## M4 — Lingkaran belajar harian dan golden tasks

- Kegagalan backtest (golden/live) dan koreksi pengguna menjadi
  draf pelajaran konteks, letak salah, seharusnya bagaimana lewat
  `lessonDraftFromCandidate` (`server/memoryLessonReview.ts`).
  Laporan backtest harian memuat bagian "Draf Pelajaran Kesalahan
  (M4)": jumlah draf pending, konteks, dan seharusnya bagaimana.
  Draf pending tidak mengubah jawaban, prompt, atau routing apa pun.
- Ringkasan lingkaran belajar harian (`summarizeDailyLearning`,
  endpoint terautentikasi `GET /memory/lessons/review-summary`)
  hanya mengusulkan perbaikan bila ada pola jelas dan berulang
  (kategori sama pada minimal 2 catatan, atau satu catatan terjadi
  minimal 2 kali). Hari bersih berarti tidak ada usulan; sistem
  tidak mengarang perbaikan dan model tidak dilatih otomatis.
- Pengaktifan pelajaran hanya tinjauan manusia pemilik data lewat
  `POST /memory/lessons/:id/review` dengan konfirmasi eksplisit
  `ACC`; tanpa itu status tidak berubah. Pelajaran pending tetap
  tidak masuk konteks jawaban (M3), yang active dan relevan baru
  dipakai agar kesalahan yang sama tidak diulang.
- Pelajaran active boleh diusulkan menjadi kasus golden
  (`goldenProposalFromLesson`, termasuk golden tasks coding/video
  berkategori skill/voice/routing), tetapi masuk dataset golden
  hanya lewat PR yang di-ACC Ferry, tidak pernah otomatis.
- Pagar tetap: opt-in untuk simpan/daftar/ringkasan, tamu tidak
  disimpan dan tidak bisa meninjau, hub tidak menerima memori
  pribadi, teks diredaksi. Tanpa migrasi baru; persistensi tetap
  menunggu migrasi 015 dan 016 dijalankan Ferry di Supabase.
