# Tahap 3 prompts.chat — Karier & Wawancara + interview NawakVoice

Sumber pola: audit prompts.chat (dataset prompt CC0; pola saja, tidak
diimpor mentah) — `Job Interviewer`, `Recruiter`, `Cover Letter`
diadaptasi ringkas bahasa Indonesia. Ferry: skill interview paling
cocok di NawakVoice, jadi mode utamanya suara, bukan chat.

## Yang ditambah

- Skill katalog ke-16 **Karier & Wawancara**
  (`skill-karier-wawancara`, intent `learning`, `fast_agent`,
  template `nawak-karier-wawancara`, target NawakVoice) +
  `@Wawancara` di popover composer (tanpa toolMode).
- Routing natural: "latihan wawancara/interview …" → `learning`;
  "perbaiki/buatkan CV/surat lamaran …" → `canvas`.
- **Mode interview NawakVoice** (`web/src/services/voiceInterview.ts`):
  ucapan "mulai latihan wawancara …" memulai sesi; pewawancara
  bertanya SATU pertanyaan sekali jalan lewat suara, pengguna
  menjawab lisan, balasan berikutnya umpan balik + skor 1-10 lalu
  pertanyaan berikutnya. "Selesai wawancara" menutup dengan
  ringkasan skor keseluruhan + langkah latihan. Selama sesi aktif,
  perintah tugas/menu tidak dieksekusi (jawaban interview tidak
  disalahartikan sebagai perintah), konteks transkrip diperdalam,
  badge mode tampil di layar suara, dan tiap giliran tersimpan ke
  Riwayat dengan label `NawakVoice · Interview`.
- Backtest: permukaan skill 19 → 20, @skill eksplisit 9 → 10,
  golden 74 → 77, baseline per skill + `skill-karier-wawancara`.

## Batas jujur

- Skor/umpan balik dari model atas transkrip jawaban; bukan penilaian
  HR resmi dan tidak mengarang pengalaman pengguna.
- Tempo interupsi (barge-in), endpointing jawaban panjang, dan
  kejelasan suara pewawancara tetap perlu tes HP Ferry.
- Menyentuh web client: katalog/@Wawancara/mode interview terasa
  setelah APK berikutnya. Tanpa bump versi di PR ini.
