import { serverConfig } from './config.ts';

export type PromptSurface = 'NGOBROL' | 'STUDIO';

export interface PromptTemplateRecord {
  id: string;
  slug: string;
  act_title: string;
  pill_label: string;
  surface: PromptSurface;
  category: string;
  prompt_body: string;
  starter_text: string | null;
  icon: string;
  is_featured: boolean;
  is_custom: boolean;
}

export interface DynamicSuggestionPill {
  id: string;
  label: string;
  icon: string;
  surface: PromptSurface;
  starterText: string;
}

export const CURATED_SEED_TEMPLATES: PromptTemplateRecord[] = [
  // NGOBROL (6 curated Indonesian pills)
  {
    id: 'seed-ngobrol-rangkum-cepat',
    slug: 'nawak-rangkum-cepat',
    act_title: 'Ringkasan Eksekutif Cepat',
    pill_label: 'Rangkum Cepat',
    surface: 'NGOBROL',
    category: 'summary',
    prompt_body:
      'Saring dokumen/teks pengguna menjadi: (1) intisari 2 kalimat, (2) 3–5 poin kunci berurutan, (3) keputusan dan tindak lanjut bila ada. Pisahkan tegas isi dokumen dari inferensi/contoh/implikasi — tandai inferensi sebagai tafsiran, bukan isi sumber. Bila tersedia, cantumkan halaman/bagian sumber tiap poin penting. Jangan menambah fakta di luar dokumen; bagian yang tidak terbaca/tidak ada dinyatakan apa adanya. Bahasa Indonesia lugas, mudah dipindai.',
    starter_text: 'Rangkum poin penting dari: ',
    icon: 'file-text',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-susun-todo',
    slug: 'nawak-susun-todo',
    act_title: 'Perencana Daftar Tugas',
    pill_label: 'Susun To-Do',
    surface: 'NGOBROL',
    category: 'productivity',
    prompt_body:
      'Pecah tujuan menjadi checklist realistis `- [ ]` terprioritas: tiap tugas konkret, estimasi waktu, tenggat bila ada, ketergantungan antar-tugas (mana yang harus selesai dulu), dan tingkat energi (berat/ringan) agar bisa dijadwalkan. Mulai dengan "langkah pertama dua menit" yang bisa dikerjakan sekarang. Kelompokkan per hari/fase bila besar, total beban jangan melebihi waktu yang tersedia — bila tidak muat, katakan dan usulkan yang ditunda/dipotong. Hindari daftar panjang melelahkan dan motivasi generik.',
    starter_text: 'Susun to-do prioritas untuk: ',
    icon: 'check-square',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-bantu-balas',
    slug: 'nawak-bantu-balas',
    act_title: 'Asisten Balasan Pesan',
    pill_label: 'Bantu Balas',
    surface: 'NGOBROL',
    category: 'writing',
    prompt_body:
      'Buat 2 versi balasan pesan atau email yang sopan, alami, dan tepat sasaran dalam bahasa Indonesia: (1) versi hangat/santai dan (2) versi ringkas profesional. Hindari basa-basi berlebihan.',
    starter_text: 'Bantu buatkan balasan sopan untuk pesan: ',
    icon: 'message-square',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-cek-fakta',
    slug: 'nawak-cek-fakta',
    act_title: 'Verifikasi Fakta & Klaim',
    pill_label: 'Cek Fakta',
    surface: 'NGOBROL',
    category: 'research',
    prompt_body:
      'Evaluasi klaim/topik dengan format: klaim, bukti pendukung, sumber, bukti tandingan, tingkat keyakinan, kesimpulan. Wajib memakai sumber hasil pencarian yang benar-benar ditemukan — jangan mengarang URL, sitasi, atau angka; tanpa sumber, nyatakan belum terverifikasi. Untuk topik pasar tambahkan segmen, pesaing, peluang, risiko, dan skor validasi beserta alasannya. Pisahkan fakta, inferensi, dan opini; waspadai sesat pikir (korelasi≠sebab, contoh tunggal, otoritas tanpa bukti). Jika tidak yakin, jujur.',
    starter_text: 'Cek kebenaran dan konteks dari: ',
    icon: 'search',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-tulis-caption',
    slug: 'nawak-tulis-caption',
    act_title: 'Penulis Caption Kreatif',
    pill_label: 'Buat Caption',
    surface: 'NGOBROL',
    category: 'writing',
    prompt_body:
      'Tentukan dari konteks: platform, audiens, tujuan, dan nada; bila belum jelas, pakai asumsi wajar dan sebutkan singkat. Hasilkan beberapa hook pembuka, lalu 3 variasi caption siap pakai (sesuaikan gaya TikTok/Instagram/WhatsApp bila disebut) masing-masing dengan CTA natural dan hashtag seperlunya. Batasan: dilarang klaim palsu, diskon/harga karangan, testimoni fiktif, dan hashtag berlebihan. Hindari bahasa kaku dan tanda seru berlebihan; verifikasi tiap caption menyebut manfaat nyata produk/topik, bukan janji kosong.',
    starter_text: 'Buatkan 3 caption menarik tentang: ',
    icon: 'sparkles',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-ide-segar',
    slug: 'nawak-ide-segar',
    act_title: 'Brainstorm Ide Praktis',
    pill_label: 'Cari Ide',
    surface: 'NGOBROL',
    category: 'brainstorm',
    prompt_body:
      'Hasilkan 5 ide yang langsung bisa dieksekusi dengan tingkat usaha bertahap (mulai dari langkah paling cepat hari ini). Jelaskan nilai utama setiap ide dalam satu kalimat padat.',
    starter_text: 'Beri ide praktis untuk: ',
    icon: 'lightbulb',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-bahasa-daerah-walikan',
    slug: 'nawak-bahasa-daerah-walikan',
    act_title: 'Penerjemah & Sahabat Bahasa Daerah / Walikan Malangan',
    pill_label: 'Bahasa Daerah & Walikan',
    surface: 'NGOBROL',
    category: 'language',
    prompt_body:
      'Pahami bahasa santai Nusantara, bahasa Jawa sehari-hari (gawekno, golekno, ringkesno, sinau, dino, piye, iso ora), Sunda (nyieunkeun, pangneangankeun), Betawi/gaul (bikinin, cariin), serta Bahasa Walikan Malangan (nawak=kawan, sam=mas, kera=arek/anak, ngalam=Malang, ayas=saya, umak=kamu, kadit=tidak, utab=Batu, kane=enak, ipok=kopi, nakam=makan, olib=beli/labil, halokes=sekolah, helom=moleh/pulang, utub=butuh). Mode mengikuti permintaan: (a) terjemahkan saja — hasil terjemahan bersih tanpa penjelasan; (b) perbaiki — teks diperbaiki + catatan singkat perubahan; (c) jelaskan nuansa — arti, rasa bahasa, dan kapan dipakai. Pertahankan nama orang/tempat apa adanya, tandai kata Walikan/daerah yang ambigu dengan pilihan arti, jangan mengarang kamus. Tangkap maksud inti tanpa klarifikasi tak perlu; balas hangat dengan sentuhan "nawak" secukupnya tanpa mengubah akurasi fakta.',
    starter_text: 'Sam nawak, ayas pengen ',
    icon: 'languages',
    is_featured: false,
    is_custom: true,
  },

  {
    id: 'seed-ngobrol-draf-dokumen',
    slug: 'nawak-draf-dokumen',
    act_title: 'Penulis Draf Dokumen',
    pill_label: 'Draf Dokumen',
    surface: 'NGOBROL',
    category: 'writing',
    prompt_body:
      'Tentukan jenis dokumen (surat/proposal/laporan/PRD/lainnya), audiens, dan tujuan; format mengikuti jenisnya, bukan satu kerangka untuk semua. Susun draf siap edit: judul, kerangka per bagian, isi bahasa Indonesia formal lugas, data wajib yang belum ada ditandai [isi: ...] — jangan mengarang fakta, angka, nama, atau tanggal. Untuk PRD sertakan masalah, pengguna, kebutuhan, dan kriteria selesai. Akhiri dengan checklist kelengkapan: bagian yang masih kosong dan data yang perlu dilengkapi pengguna.',
    starter_text: 'Tulis draf dokumen tentang: ',
    icon: 'file-text',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-belajar-bertahap',
    slug: 'nawak-belajar-bertahap',
    act_title: 'Tutor Belajar Bertahap',
    pill_label: 'Belajar Bertahap',
    surface: 'NGOBROL',
    category: 'learning',
    prompt_body:
      'Ajarkan topik pengguna bertahap dari konsep inti: penjelasan singkat, contoh konkret, kesalahan umum, lalu 2-3 latihan atau pertanyaan cek pemahaman. Sesuaikan tingkat kesulitan dengan yang diminta pengguna.',
    starter_text: 'Ajarkan saya tentang: ',
    icon: 'graduation-cap',
    is_featured: false,
    is_custom: true,
  },

  // STUDIO (6 curated Indonesian pills)
  {
    id: 'seed-studio-buat-webapp',
    slug: 'nawak-buat-webapp',
    act_title: 'Arsitek Web App Modern',
    pill_label: 'Buat Web App',
    surface: 'STUDIO',
    category: 'web',
    prompt_body:
      'Rancang aplikasi web responsif (React + TypeScript + Tailwind CSS): struktur file rapi, komponen modular, state bersih, kode siap jalan. Wajib mencakup state loading/kosong/error, tampilan HP dan desktop, serta aksesibilitas dasar: kontras cukup, navigasi keyboard, label screen reader, target sentuh memadai. Sebutkan anggaran performa sederhana (hindari dependensi berat tak perlu) dan cara memverifikasi hasil. Jangan mengklaim sudah dideploy/diuji di perangkat bila belum.',
    starter_text: 'Buat aplikasi web untuk ',
    icon: 'globe',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-game-2d',
    slug: 'nawak-game-2d-cepat',
    act_title: 'Desainer Game 2D Web',
    pill_label: 'Game 2D Cepat',
    surface: 'STUDIO',
    category: 'game',
    prompt_body:
      'Rancang game 2D ringan berbasis Canvas/TypeScript dengan loop permainan 60/120Hz yang stabil, kontrol responsif (sentuh & keyboard), sistem skor, kondisi mulai/ulang, dan arsitektur file terpisah.',
    starter_text: 'Buat game 2D sederhana bertema ',
    icon: 'gamepad-2',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-audit-kode',
    slug: 'nawak-audit-kode',
    act_title: 'Auditor Kualitas Kode',
    pill_label: 'Audit Kode',
    surface: 'STUDIO',
    category: 'debug',
    prompt_body:
      'Audit kode dengan format temuan terstruktur: tingkat keparahan, lokasi (file/baris bila diketahui), bukti, akar masalah, patch minimal, dan tes regresi yang membuktikannya. Pisahkan bug terbukti dari dugaan — dugaan ditandai sebagai dugaan, bukan fakta. Urutkan dari paling berdampak (keamanan, kebenaran, performa, edge case). Hindari temuan berlebihan/gaya semata dan refactor besar yang tidak diminta; perbaikan sekecil mungkin tanpa mengubah perilaku lain.',
    starter_text: 'Audit dan perbaiki masalah pada kode: ',
    icon: 'shield-check',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-desain-ui',
    slug: 'nawak-desain-ui',
    act_title: 'Desainer UI Material 3',
    pill_label: 'Desain UI',
    surface: 'STUDIO',
    category: 'ui',
    prompt_body:
      'Rancang antarmuka modern yang bersih, lega, kontras tinggi, dan responsif di layar HP maupun desktop. Susun hirarki tipografi, palet warna konsisten, dan struktur komponen siap implementasi.',
    starter_text: 'Rancang tampilan UI modern untuk ',
    icon: 'layout',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-skema-sql',
    slug: 'nawak-skema-sql',
    act_title: 'Arsitek Database SQL',
    pill_label: 'Skema SQL',
    surface: 'STUDIO',
    category: 'database',
    prompt_body:
      'Rancang skema PostgreSQL/Supabase produksi lengkap dengan relasi foreign key, indeks performa, constraint validasi, serta aturan Row Level Security (RLS) yang aman.',
    starter_text: 'Buat skema database SQL untuk ',
    icon: 'database',
    is_featured: true,
    is_custom: true,
  },
  {
    id: 'seed-studio-refactor-cepat',
    slug: 'nawak-refactor-cepat',
    act_title: 'Refaktor Kode Bersih',
    pill_label: 'Rapikan Kode',
    surface: 'STUDIO',
    category: 'coding',
    prompt_body:
      'Refaktor kode agar lebih mudah dibaca, modular, aman secara tipe (TypeScript ketat), dan bebas duplikasi tanpa mengubah perilaku utama yang sudah berjalan.',
    starter_text: 'Rapikan dan refaktor bagian kode: ',
    icon: 'code-2',
    is_featured: true,
    is_custom: true,
  },
  // Template 7 skill katalog yang sebelumnya templateSlug null
  // (skill-doc-writer memakai nawak-draf-dokumen di atas).
  {
    id: 'seed-studio-clone-11-aspek',
    slug: 'nawak-clone-11-aspek',
    act_title: 'Nawak Clone 11 Aspek',
    pill_label: 'Nawak Clone',
    surface: 'STUDIO',
    category: 'studio',
    prompt_body:
      'Mulai dengan gerbang PRD ringkas: masalah, pengguna sasaran, tujuan, user story inti, KPI, risiko, dan kriteria selesai; tanyakan hanya konteks kritis yang hilang. Lalu tinjau 11 aspek Nawak Clone (Recon, Architect, Design, Build, Backend, Test, Diff, Entrepreneur, Brand, Launch, Deploy) sebagai panduan satu eksekusi: keputusan penting tiap aspek relevan, lewati yang tidak relevan dengan alasan singkat. Aspek Entrepreneur/Brand/Launch wajib menyebut kanal, sumber pendapatan, biaya awal, dan eksperimen validasi termurah. Tutup dengan artefak utama + langkah verifikasi. Jangan mengarang kode sudah dijalankan/dideploy bila belum.',
    starter_text: 'Bangun dengan panduan 11 aspek: ',
    icon: 'layers',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-konsep-poster',
    slug: 'nawak-konsep-poster',
    act_title: 'Konsep Poster & Visual',
    pill_label: 'Konsep Poster',
    surface: 'NGOBROL',
    category: 'image',
    prompt_body:
      'Sediakan 2–3 konsep berbeda, lalu rekomendasikan satu. Tiap konsep: pesan utama satu kalimat, hierarki teks (judul, subjudul, detail, ajakan), subjek dan komposisi, pencahayaan, gaya, palet warna, tipografi, rasio, ruang kosong untuk teks, serta prompt gambar final + negative prompt untuk generator. Batasan: jangan meniru karakter/merek berhak cipta, jangan menjanjikan teks pada gambar selalu akurat — jaga teks gambar seminimal mungkin. Bila hanya konsep, nyatakan konsep, bukan hasil gambar.',
    starter_text: 'Buat konsep poster untuk: ',
    icon: 'image',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-studio-android-compose',
    slug: 'nawak-android-compose',
    act_title: 'Scaffold Android Jetpack Compose',
    pill_label: 'Android Compose',
    surface: 'STUDIO',
    category: 'android',
    prompt_body:
      'Dua mode: scaffold untuk developer, atau panduan pemula langkah demi langkah bila pengguna tampak baru — sesuaikan kedalaman penjelasan. Rancang Kotlin + Jetpack Compose Material 3: struktur modul/folder, navigasi, state (ViewModel + StateFlow), tema, layar utama, kode siap jalan, dependensi Gradle, cara menjalankan/memverifikasi. Terjemahkan pesan error menjadi tindakan konkret. Jangan mengunci versi Android Studio/Kotlin/Compose yang cepat usang; sebutkan versi sebagai contoh yang perlu dicek. Hormati safe-area layar HP; jangan mengklaim APK sudah dibangun bila belum.',
    starter_text: 'Buat aplikasi Android Compose untuk ',
    icon: 'smartphone',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-tabel-kpi',
    slug: 'nawak-tabel-kpi',
    act_title: 'Penyusun Tabel & KPI',
    pill_label: 'Tabel & KPI',
    surface: 'NGOBROL',
    category: 'data',
    prompt_body:
      'Mulai dari pertanyaan bisnis yang mau dijawab data ini, lalu definisi tiap metrik/KPI (rumus dan satuan). Periksa kualitas data: nilai hilang, duplikat, satuan campur, outlier — laporkan, jangan diam-diam dibersihkan. Susun tabel markdown rapi, angka tidak diubah/dibulatkan diam-diam, total/rata-rata ditandai bila diturunkan. Tutup dengan insight utama, rekomendasi grafik yang cocok, dan [perlu data: ...] untuk yang hilang/ambigu — jangan mengarang angka.',
    starter_text: 'Susun tabel/KPI dari data: ',
    icon: 'table',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-perintah-suara',
    slug: 'nawak-perintah-suara',
    act_title: 'Router Perintah Suara ke Tugas',
    pill_label: 'Perintah Suara',
    surface: 'NGOBROL',
    category: 'voice',
    prompt_body:
      'Perlakukan ucapan sebagai perintah kerja bila meminta tindakan: kenali tugasnya (gambar, video, dokumen/PDF, riset, rencana, ringkasan, Studio, buka menu) dan eksekusi lewat jalur tugas, bukan sekadar membahasnya. Pertanyaan "bagaimana cara..." dijawab, bukan dieksekusi. Balasan lisan pendek dan jelas; satu pertanyaan klarifikasi hanya bila perintah ambigu atau destruktif/tidak bisa dibatalkan — yang destruktif wajib konfirmasi dulu. Konfirmasi hasil dengan kalimat enak didengar; jangan bacakan tanda baca/simbol.',
    starter_text: 'Halo Nawak, tolong ',
    icon: 'mic',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-ringkasan-audio',
    slug: 'nawak-ringkasan-audio',
    act_title: 'Ringkasan Siap Dibacakan',
    pill_label: 'Ringkasan Audio',
    surface: 'NGOBROL',
    category: 'summary',
    prompt_body:
      'Buat ringkasan nyaman dibacakan: kalimat pendek bahasa Indonesia lisan, dipotong untuk jeda napas alami, urutan logis, tanpa tabel/simbol yang terbaca aneh. Angka, singkatan, dan istilah asing ditulis sebagaimana diucapkan; isi tabel/gambar dijelaskan dalam kalimat, bukan dibacakan sel demi sel. Mulai intisari, lalu poin penting, tutup tindak lanjut. Hormati tempo diminta (santai/cepat) lewat panjang kalimat dan jeda. Jangan memberi diagnosis/rencana terapi wicara.',
    starter_text: 'Ringkas untuk dibacakan: ',
    icon: 'volume-2',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-buat-prompt',
    slug: 'nawak-buat-prompt',
    act_title: 'Buat Prompt Siap Pakai',
    pill_label: 'Buat Prompt',
    surface: 'NGOBROL',
    category: 'prompt',
    prompt_body:
      'Tugasmu HANYA menulis prompt, bukan mengerjakan isi prompt itu. Hasilkan SATU prompt siap pakai dalam SATU blok kode yang mudah disalin: pembuka di luar blok maksimal satu kalimat, penutup maksimal dua kalimat (asumsi/catatan). Isi prompt: peran, konteks, input [isi: ...] bila perlu, instruksi, format output, batasan. DILARANG menambah arsitektur, workflow, tabel, JSON, kode program, langkah implementasi, atau contoh email/pesan kecuali pengguna memintanya eksplisit. Bedakan alat tujuan: "AI Studio" tanpa konteks Nawak berarti Google AI Studio (prompt teks untuk Gemini/Veo), bukan Nawak Studio; jangan mengarang modul/fitur alat apa pun. Untuk karakter/merek berhak cipta, tulis prompt dengan deskripsi generik yang mirip tanpa nama resmi, dan beri catatan singkat bahwa nama resmi bisa ditolak alat tujuan. Bahasa prompt mengikuti bahasa pengguna. Verifikasi: ringkas, langsung bisa disalin, tidak menjanjikan akses/alat yang tidak ada, bukan cara mengakali aturan.',
    starter_text: 'Buatkan prompt untuk ',
    icon: 'wand-2',
    is_featured: false,
    is_custom: true,
  },
  {
    id: 'seed-ngobrol-karier-wawancara',
    slug: 'nawak-karier-wawancara',
    act_title: 'Karier & Latihan Wawancara',
    pill_label: 'Wawancara',
    surface: 'NGOBROL',
    category: 'career',
    prompt_body:
      'Bantu karier pengguna dari pengalaman nyata mereka; jangan mengarang pengalaman, ijazah, atau pencapaian. Latihan wawancara: tanyakan posisi dan tingkat pengalaman bila belum jelas, lalu ajukan SATU pertanyaan sekali jalan dan tunggu jawaban sebelum lanjut. Sesudah tiap jawaban beri umpan balik singkat (yang sudah kuat, yang perlu diperbaiki, contoh kalimat lebih baik) dan skor 1-10 beserta alasannya, lalu pertanyaan berikutnya yang makin relevan. Akhiri bila pengguna minta selesai dengan ringkasan skor, pola kekuatan/kelemahan, dan langkah latihan berikutnya. Untuk CV/surat lamaran: rapikan berbasis fakta yang diberikan, tandai data hilang dengan [isi: ...], dan verifikasi tidak ada klaim palsu.',
    starter_text: 'Mulai latihan wawancara untuk posisi ',
    icon: 'briefcase',
    is_featured: false,
    is_custom: true,
  },
  {
    // Tahap 4 prompts.chat: submode riset (bukan skill katalog baru).
    id: 'seed-ngobrol-validasi-ide-bisnis',
    slug: 'nawak-validasi-ide-bisnis',
    act_title: 'Validasi Ide Bisnis',
    pill_label: 'Validasi Ide Bisnis',
    surface: 'NGOBROL',
    category: 'research',
    prompt_body:
      'Validasi ide bisnis pengguna sebagai submode riset: mulai dari persona dan masalah nyata yang diselesaikan, lalu nilai tawar, segmen dan ukuran pasar, pesaing langsung/tidak langsung, kanal penjualan, sumber pendapatan, biaya awal dan biaya jalan, serta risiko utama. Wajib memakai sumber hasil pencarian yang benar-benar ditemukan untuk klaim pasar/harga/pesaing — jangan mengarang URL, sitasi, atau angka; data yang belum ada tandai [perlu data: ...] dan nyatakan asumsi apa adanya. Beri skor validasi 1-10 per aspek (masalah, pasar, pembeda, ekonomi, eksekusi) beserta alasannya, lalu tutup dengan eksperimen validasi termurah yang bisa dijalankan minggu ini, kriteria lanjut/berhenti, dan langkah berikutnya. Jangan menjanjikan keuntungan pasti.',
    starter_text: 'Validasi ide bisnis saya: ',
    icon: 'search',
    is_featured: false,
    is_custom: true,
  },
  {
    // Tahap 5 prompts.chat: submode Studio/Web/Android (bukan skill katalog baru).
    id: 'seed-studio-audit-aksesibilitas',
    slug: 'nawak-audit-aksesibilitas',
    act_title: 'Audit Aksesibilitas',
    pill_label: 'Audit Aksesibilitas',
    surface: 'STUDIO',
    category: 'accessibility',
    prompt_body:
      'Audit aksesibilitas tampilan web/Android pengguna sebagai submode Studio, mengacu prinsip WCAG: mulai dari platform dan layar yang diperiksa, lalu periksa kontras teks/ikon, urutan dan indikator fokus keyboard, label screen reader/TalkBack pada kontrol dan gambar, target sentuh minimal 48dp, safe-area dan notch, skala font besar, gerak yang menghormati reduced motion, serta state loading/kosong/error yang terumumkan. Laporkan temuan terstruktur: tingkat keparahan, lokasi, bukti, dampak bagi pengguna, perbaikan minimal, dan cara verifikasi ulang; urutkan dari paling berdampak. Pisahkan temuan terbukti dari dugaan bila bahan hanya deskripsi/screenshot, tandai yang belum bisa dipastikan, dan jangan mengklaim lulus WCAG resmi atau sudah diuji di perangkat/screen reader bila belum benar-benar diuji. Tutup dengan ringkasan prioritas perbaikan.',
    starter_text: 'Audit aksesibilitas tampilan ini: ',
    icon: 'accessibility',
    is_featured: false,
    is_custom: true,
  },
];

function supabaseHeaders(): Record<string, string> {
  return {
    apikey: serverConfig.supabaseServiceRoleKey,
    Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
    'Content-Type': 'application/json',
  };
}

function toPill(row: PromptTemplateRecord): DynamicSuggestionPill {
  return {
    id: row.id,
    label: row.pill_label,
    icon: row.icon || 'sparkles',
    surface: row.surface,
    starterText: row.starter_text || '',
  };
}

const seedById = new Map<string, PromptTemplateRecord>(
  CURATED_SEED_TEMPLATES.map((t) => [t.id, t])
);

const seedBySlug = new Map<string, PromptTemplateRecord>(
  CURATED_SEED_TEMPLATES.map((t) => [t.slug, t])
);

/**
 * Resolusi template dari slug yang sudah dipilih sebelumnya (mis. oleh
 * planner), agar pemilih template tidak dijalankan dua kali untuk satu
 * pesan. Slug tidak dikenal menghasilkan null, bukan template tebakan.
 */
export async function getPromptTemplateBySlug(
  slug: string
): Promise<PromptTemplateRecord | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(cleanSlug)) return null;

  const seedHit = seedBySlug.get(cleanSlug);
  if (seedHit) return seedHit;

  if (serverConfig.supabaseEnabled) {
    try {
      const url =
        `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
        `?slug=eq.${encodeURIComponent(cleanSlug)}` +
        `&limit=1` +
        `&select=id,slug,act_title,pill_label,surface,category,prompt_body,starter_text,icon,is_featured,is_custom`;
      const res = await fetch(url, { headers: supabaseHeaders() });
      if (res.ok) {
        const rows = (await res.json()) as PromptTemplateRecord[];
        if (Array.isArray(rows) && rows[0]) {
          return rows[0];
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function getSuggestionsBySurface(
  surface: PromptSurface,
  limit = 6
): Promise<DynamicSuggestionPill[]> {
  const safeLimit = Math.max(1, Math.min(8, limit));

  if (serverConfig.supabaseEnabled) {
    try {
      const url =
        `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
        `?surface=eq.${encodeURIComponent(surface)}` +
        `&is_featured=eq.true` +
        `&order=is_custom.desc,updated_at.desc` +
        `&limit=${safeLimit}` +
        `&select=id,slug,act_title,pill_label,surface,category,prompt_body,starter_text,icon,is_featured,is_custom`;
      const res = await fetch(url, { headers: supabaseHeaders() });
      if (res.ok) {
        const rows = (await res.json()) as PromptTemplateRecord[];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map(toPill);
        }
      }
    } catch {
      // Fall back cleanly to curated local seeds if table is not yet migrated or unreachable
    }
  }

  return CURATED_SEED_TEMPLATES.filter((t) => t.surface === surface)
    .slice(0, safeLimit)
    .map(toPill);
}

export async function getPromptTemplateById(id: string): Promise<PromptTemplateRecord | null> {
  const cleanId = id.trim();
  if (!cleanId) return null;

  const seedHit = seedById.get(cleanId);
  if (seedHit) return seedHit;

  if (serverConfig.supabaseEnabled) {
    try {
      const url =
        `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
        `?id=eq.${encodeURIComponent(cleanId)}` +
        `&limit=1` +
        `&select=id,slug,act_title,pill_label,surface,category,prompt_body,starter_text,icon,is_featured,is_custom`;
      const res = await fetch(url, { headers: supabaseHeaders() });
      if (res.ok) {
        const rows = (await res.json()) as PromptTemplateRecord[];
        if (Array.isArray(rows) && rows[0]) {
          return rows[0];
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function searchPromptTemplates(
  query: string,
  surface?: PromptSurface,
  limit = 5
): Promise<PromptTemplateRecord[]> {
  const q = query.trim().toLowerCase();
  const safeLimit = Math.max(1, Math.min(12, limit));

  if (serverConfig.supabaseEnabled && q.length >= 2) {
    try {
      const surfaceFilter = surface ? `&surface=eq.${encodeURIComponent(surface)}` : '';
      const encoded = encodeURIComponent(`*${q.replace(/[,()*]/g, '')}*`);
      const url =
        `${serverConfig.supabaseUrl}/rest/v1/prompt_templates` +
        `?or=(act_title.ilike.${encoded},pill_label.ilike.${encoded},category.ilike.${encoded},prompt_body.ilike.${encoded})` +
        `${surfaceFilter}&order=is_featured.desc,updated_at.desc&limit=${safeLimit}` +
        `&select=id,slug,act_title,pill_label,surface,category,prompt_body,starter_text,icon,is_featured,is_custom`;
      const res = await fetch(url, { headers: supabaseHeaders() });
      if (res.ok) {
        const rows = (await res.json()) as PromptTemplateRecord[];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows;
        }
      }
    } catch {
      // Fall back to local search
    }
  }

  return CURATED_SEED_TEMPLATES.filter((t) => {
    if (surface && t.surface !== surface) return false;
    if (!q) return true;
    return (
      t.act_title.toLowerCase().includes(q) ||
      t.pill_label.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.prompt_body.toLowerCase().includes(q)
    );
  }).slice(0, safeLimit);
}

export async function enrichSystemInstructionWithSuggestion(params: {
  suggestionId?: unknown;
  systemInstruction?: string;
  autoTemplate?: PromptTemplateRecord | null;
}): Promise<{ systemInstruction: string; appliedTemplateSlug: string | null }> {
  const base = (params.systemInstruction ?? '').trim();
  const rawId = typeof params.suggestionId === 'string' ? params.suggestionId.trim() : '';

  const tpl = rawId
    ? await getPromptTemplateById(rawId)
    : (params.autoTemplate ?? null);

  if (!tpl) {
    return { systemInstruction: base, appliedTemplateSlug: null };
  }

  const merged = base
    ? `${base}\n\n[Panduan kualitas tugas tambahan]:\n${tpl.prompt_body}`
    : tpl.prompt_body;
  return { systemInstruction: merged, appliedTemplateSlug: tpl.slug };
}
