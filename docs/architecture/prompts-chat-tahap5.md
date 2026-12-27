# Tahap 5 prompts.chat — Audit Aksesibilitas (submode Studio)

Adaptasi pola `Accessibility Auditor` dari prompts.chat (dataset CC0, pola
saja, bukan impor mentah) sebagai **submode Studio/Web/Android**, bukan skill
katalog ke-17 dan bukan @skill baru — sesuai rekomendasi audit: nilai tinggi
untuk NawakAi sendiri, terlalu niche sebagai skill katalog terpisah.

## Yang ditambahkan

- Template kurasi `nawak-audit-aksesibilitas` (surface `STUDIO`, kategori
  `accessibility`): mengacu prinsip WCAG — kontras teks/ikon, urutan dan
  indikator fokus keyboard, label screen reader/TalkBack, target sentuh
  minimal 48dp, safe-area/notch, skala font besar, reduced motion, dan state
  loading/kosong/error yang terumumkan. Temuan terstruktur (tingkat
  keparahan, lokasi, bukti, dampak, perbaikan minimal, verifikasi ulang),
  diurutkan dari paling berdampak, ditutup ringkasan prioritas.
- Routing natural: "audit/cek/periksa/uji aksesibilitas …" dan
  "aksesibilitas website/aplikasi/android/ui/tampilan/halaman" masuk intent
  `studio`. Pertanyaan umum tentang aksesibilitas tanpa konteks audit/target
  tidak diseret ke Studio.
- Pemilihan template: isyarat aksesibilitas/WCAG/screen reader/TalkBack/
  VoiceOver memberi skor ekstra sehingga template ini menang atas
  `nawak-audit-kode` dan `nawak-desain-ui` generik.
- Backtest: permukaan 21 → 22 (`submode-audit-aksesibilitas`, di luar 16
  katalog), golden 79 → 81, baseline per skill diperbarui.

## Batas jujur

- Audit berbasis bahan yang diberikan (kode, deskripsi, screenshot): temuan
  yang belum terbukti ditandai dugaan, dan template melarang klaim lulus WCAG
  resmi atau sudah diuji di perangkat/screen reader bila belum benar-benar
  diuji. Verifikasi akhir tetap tes perangkat + TalkBack oleh manusia.
- Server/docs saja: aktif setelah merge + deploy Render, tanpa bump versi/APK.
