import type { SkillItem } from '../types/nawakai';

/**
 * Skill Registry NawakAi — sumber tunggal skill bawaan (built-in).
 *
 * File ini menyatukan tiga hal yang sebelumnya tersebar:
 * 1. katalog skill yang tampil di aplikasi (`SKILLS_CATALOG`),
 * 2. intent penalaran server (`server/reasoningEngine.ts`), dan
 * 3. slug template prompt (`server/promptEngine.ts`, bila ada padanannya).
 *
 * Aturan sinkronisasi: bila menambah/mengubah skill, intent, atau slug
 * template, perbarui file ini, `server/reasoningEngine.ts`, dan
 * `server/promptEngine.ts` dalam perubahan yang sama.
 * Lihat `docs/architecture/skill-registry.md`.
 */

/** Intent penalaran server; harus sama dengan `ReasoningIntent` di server. */
export type SkillReasoningIntent =
  | 'chat'
  | 'research'
  | 'image'
  | 'video'
  | 'pdf'
  | 'summarize'
  | 'studio'
  | 'task_plan'
  | 'canvas'
  | 'learning';

export const SKILL_REASONING_INTENTS: readonly SkillReasoningIntent[] = [
  'chat',
  'research',
  'image',
  'video',
  'pdf',
  'summarize',
  'studio',
  'task_plan',
  'canvas',
  'learning',
];

/**
 * Mode eksekusi bawaan skill, mengikuti istilah repo:
 * `fast_agent` (Mode Cepat), `thinking_agent` (Mode Berpikir),
 * `agentic_full` (Mode Agentik), dan `nawak_clone_11_stage` khusus
 * pipeline Nawak Clone. Belum ada skill yang memakai `thinking_agent`
 * sebagai mode bawaan; mode itu dipilih router untuk tugas analisis.
 */
export type SkillExecutionMode =
  | 'fast_agent'
  | 'thinking_agent'
  | 'agentic_full'
  | 'nawak_clone_11_stage';

export const SKILL_EXECUTION_MODES: readonly SkillExecutionMode[] = [
  'fast_agent',
  'thinking_agent',
  'agentic_full',
  'nawak_clone_11_stage',
];

export interface SkillRegistryMetadata {
  /** Intent yang diteruskan ke penalaran server saat skill aktif. */
  reasoningIntent: SkillReasoningIntent;
  /** Mode eksekusi awal; router tetap boleh menaikkan mode bila perlu. */
  defaultExecutionMode: SkillExecutionMode;
  /** Slug template di `server/promptEngine.ts`, atau `null` bila belum ada. */
  templateSlug: string | null;
}

export interface SkillRegistryEntry extends SkillItem, SkillRegistryMetadata {}

export const NAWAK_CLONE_SUBSKILLS = [
  {
    id: 'replica-recon',
    name: 'Recon',
    summary: 'Memetakan layar, alur pengguna, komponen UI, & model data target (recon.md).',
  },
  {
    id: 'replica-architect',
    name: 'Architect',
    summary: 'Merancang arsitektur, skema data, indeks & kontrak API bersih (architecture.md).',
  },
  {
    id: 'replica-design',
    name: 'Design',
    summary: 'Membangun token warna, skala tipografi, & standar kontras WCAG (tokens.json).',
  },
  {
    id: 'replica-build',
    name: 'Build',
    summary: 'Membangun ulang antarmuka layar demi layar dari peta recon & token desain.',
  },
  {
    id: 'replica-backend',
    name: 'Backend',
    summary: 'Menyiapkan autentikasi, migrasi basis data, integrasi API, & audit keamanan.',
  },
  {
    id: 'replica-test',
    name: 'Test',
    summary: 'Menguji alur ujung-ke-ujung, happy path, serta kasus batas (bugs.md).',
  },
  {
    id: 'replica-diff',
    name: 'Diff',
    summary: 'Membandingkan paritas fitur berbobot & struktur tata letak hasil (parity.md).',
  },
  {
    id: 'replica-entrepreneur',
    name: 'Entrepreneur',
    summary: 'Menganalisis celah ulasan pengguna & menyusun keunggulan produk (fixes.md).',
  },
  {
    id: 'replica-brand',
    name: 'Brand',
    summary: 'Menyusun identitas merek orisinal, palet warna baru, & panduan gaya bahasa.',
  },
  {
    id: 'replica-launch',
    name: 'Launch',
    summary: 'Menyiapkan materi peluncuran, strategi harga, & metadata toko aplikasi.',
  },
  {
    id: 'replica-deploy',
    name: 'Deploy',
    summary: 'Verifikasi preflight, konfigurasi environment, pemantauan, & rilis produksi.',
  },
];

export const SKILLS_CATALOG: SkillItem[] = [
  {
    id: 'skill-nawak-clone',
    name: 'Nawak Clone',
    shortDescription:
      'Panduan lengkap 11 aspek (Recon hingga Deploy) untuk menganalisis, membangun ulang, mengetes, rebranding, dan merilis aplikasi; aspek-aspek itu memandu satu eksekusi, bukan 11 tahap eksekusi terpisah.',
    fullDescription:
      'Menggabungkan seluruh 11 kapabilitas terstruktur dari Nawak Clone (Recon, Architect, Design, Build, Backend, Test, Diff, Entrepreneur, Brand, Launch, Deploy) menjadi satu mesin orkestrasi otomatis. Saat diaktifkan, setiap perintah Anda akan dieksekusi bertahap di latar belakang dari tahap pertama hingga selesai tanpa mengganggu layar aktif.',
    category: 'Coding & Development',
    availability: 'Built-in',
    targetSurface: 'studio',
    samplePrompt:
      'Jalankan pipeline Nawak Clone lengkap: analisis arsitektur, bangun ulang antarmuka Material 3, uji alur, dan siapkan rilis produksi.',
    iconName: 'Layers',
    featured: true,
    badge: '11 Aspek Panduan',
    subSkills: NAWAK_CLONE_SUBSKILLS,
  },
  {
    id: 'skill-copywriter',
    name: 'Social & Brand Copywriter',
    shortDescription: 'Susun caption, pengumuman produk, dan variasi nada komunikasi.',
    fullDescription:
      'Membantu menulis caption media sosial, copy landing page, serta variasi gaya bahasa yang ringkas dan alami.',
    category: 'Writing & Communication',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: 'Buatkan 3 variasi caption Instagram yang hangat untuk peluncuran produk baru.',
    iconName: 'PenLine',
  },
  {
    id: 'skill-bahasa-daerah-walikan',
    name: 'Bahasa Daerah & Walikan',
    shortDescription: 'Pahami Bahasa Walikan Malangan, Jawa, Sunda, Betawi, & bahasa santai.',
    fullDescription:
      'Memahami kosakata Bahasa Walikan Malangan (nawak, sam, ayas, kera ngalam, kadit, utab, kane, ipok, nakam), bahasa Jawa sehari-hari (gawekno, golekno, ringkesno, sinau), Sunda (nyieunkeun, pangneangankeun), dan Betawi/slang secara alami tanpa kaku.',
    category: 'Writing & Communication',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: 'Sam nawak, ayas pengen ngerti resep ipok kane khas Ngalam.',
    iconName: 'Languages',
    badge: 'Lokal Nusantara',
  },
  {
    id: 'skill-doc-writer',
    name: 'Structured Document Drafter',
    shortDescription: 'Ubah catatan mentah menjadi proposal, memo, atau dokumen rapi.',
    fullDescription:
      'Mengubah poin-poin acak menjadi struktur dokumen yang siap dibaca atau diekspor ke Library.',
    category: 'Documents & PDF',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: 'Susun catatan rapat berikut menjadi memo keputusan 1 halaman.',
    iconName: 'FileText',
  },
  {
    id: 'skill-pdf-summary',
    name: 'PDF & File Summarizer',
    shortDescription: 'Ekstrak inti keputusan, risiko, dan tindak lanjut dari lampiran.',
    fullDescription:
      'Meringkas dokumen panjang menjadi daftar keputusan dan pertanyaan lanjutan di NawakNgobrol.',
    category: 'Documents & PDF',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: 'Ringkas PDF ini menjadi 5 poin tindakan untuk tim minggu ini.',
    iconName: 'FileSearch',
  },
  {
    id: 'skill-research',
    name: 'Topic & Market Explorer',
    shortDescription: 'Peta konsep cepat, perbandingan opsi, dan daftar pertanyaan riset.',
    fullDescription:
      'Membantu memahami topik baru secara terstruktur dengan ringkasan pro/kontra dan rekomendasi terarah.',
    category: 'Research & Learning',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: 'Bandingkan arsitektur aplikasi offline-first vs cloud-first untuk produktivitas.',
    iconName: 'Compass',
  },
  {
    id: 'skill-image-concept',
    name: 'Poster & Visual Concept',
    shortDescription: 'Rancang arahan visual, palet warna, dan tata letak poster.',
    fullDescription:
      'Menyusun konsep poster, hierarki tipografi, dan komposisi warna sebelum aset dibuat.',
    category: 'Image & Creativity',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: 'Buat konsep poster acara komunitas teknologi dengan nuansa minimalis modern.',
    iconName: 'Image',
  },
  {
    id: 'skill-task-planner',
    name: 'Daily Focus & Task Breakdown',
    shortDescription: 'Pecah target besar menjadi langkah harian yang realistis.',
    fullDescription:
      'Menyusun rencana kerja bertahap lengkap dengan prioritas dan estimasi durasi.',
    category: 'Productivity',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: 'Pecah rencana peluncuran MVP 2 minggu menjadi checklist harian.',
    iconName: 'CheckSquare',
  },
  {
    id: 'skill-android-scaffold',
    name: 'Android Compose Scaffolder',
    shortDescription: 'Siapkan struktur layar Kotlin & Jetpack Compose Material 3.',
    fullDescription:
      'Membuat kerangka project Android beserta file layar, state dasar, dan rencana kerja di NawakStudio.',
    category: 'Coding & Development',
    availability: 'Built-in',
    targetSurface: 'studio',
    samplePrompt: 'Buat aplikasi Android dengan login dan dashboard kebiasaan harian.',
    iconName: 'Smartphone',
  },
  {
    id: 'skill-web-builder',
    name: 'Responsive Web Workspace',
    shortDescription: 'Bangun struktur web app, toko online, atau portofolio multi-file.',
    fullDescription:
      'Menyiapkan project web interaktif di NawakStudio dengan editor file terintegrasi dan pratinjau langsung.',
    category: 'Coding & Development',
    availability: 'Built-in',
    targetSurface: 'studio',
    samplePrompt: 'Bangun website toko online kopi lokal dengan katalog dan keranjang.',
    iconName: 'Globe',
  },
  {
    id: 'skill-code-debug',
    name: 'Multi-File Bug Investigator',
    shortDescription: 'Telusuri akar masalah dan rencana perbaikan lintas file.',
    fullDescription:
      'Menganalisis file project di NawakStudio untuk memetakan langkah perbaikan secara bertahap.',
    category: 'Coding & Development',
    availability: 'Built-in',
    targetSurface: 'studio',
    samplePrompt: 'Perbaiki bug navigasi pada project multi-file ini.',
    iconName: 'Bug',
  },
  {
    id: 'skill-data-matrix',
    name: 'Table & KPI Structurer',
    shortDescription: 'Rapikan data mentah menjadi ringkasan metrik dan tabel perbandingan.',
    fullDescription:
      'Menyusun data operasional menjadi tabel perbandingan yang bersih, akurat, dan siap dipresentasikan.',
    category: 'Data & Analysis',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: 'Bantu susun tabel perbandingan 3 paket langganan untuk halaman harga.',
    iconName: 'BarChart3',
  },
  {
    id: 'skill-voice-command',
    name: 'Voice-to-Workflow Router',
    shortDescription: 'Mulai tugas lewat suara dan arahkan otomatis ke Ngobrol atau Studio.',
    fullDescription:
      'Antarmuka suara terpadu yang membaca intent dan meneruskan konteks tugas ke workspace tujuan.',
    category: 'Voice & Accessibility',
    availability: 'Built-in',
    targetSurface: 'voice',
    samplePrompt: 'Halo Nawak, buatkan ringkasan PDF dan siapkan drafnya.',
    iconName: 'Mic',
  },
  {
    id: 'skill-read-aloud',
    name: 'Accessible Audio Summary',
    shortDescription: 'Bacakan ringkasan hasil kerja dengan kontrol jeda dan kecepatan.',
    fullDescription:
      'Membantu pengguna meninjau hasil tulisan secara auditori dengan pengatur kecepatan bicara fleksibel.',
    category: 'Voice & Accessibility',
    availability: 'Built-in',
    targetSurface: 'voice',
    samplePrompt: 'Bacakan hasil ringkasan rapat pagi ini dengan tempo santai.',
    iconName: 'Volume2',
  },
  {
    id: 'skill-buat-prompt',
    name: 'Buat Prompt',
    shortDescription: 'Ubah tujuanmu menjadi prompt siap pakai yang jelas dan terstruktur.',
    fullDescription:
      'Membantu menyusun atau memperbaiki prompt untuk AI: peran, konteks, input, instruksi, format output, batasan, dan contoh singkat — siap disalin dan dipakai.',
    category: 'Writing & Communication',
    availability: 'Built-in',
    targetSurface: 'ngobrol',
    samplePrompt: '@BuatPrompt buatkan prompt untuk guru yang membuat kuis Bahasa Indonesia kelas 5.',
    iconName: 'Wand2',
    badge: 'Baru',
  },
  {
    id: 'skill-karier-wawancara',
    name: 'Karier & Wawancara',
    shortDescription: 'Latihan wawancara suara satu pertanyaan sekali jalan, plus CV dan surat lamaran.',
    fullDescription:
      'Paling terasa di NawakVoice: pewawancara bertanya satu per satu lewat suara, kamu menjawab lisan, lalu dapat umpan balik dan skor tiap jawaban serta ringkasan akhir; transkripnya tersimpan di Riwayat. Di Ngobrol bisa juga untuk memperbaiki CV dan menyusun surat lamaran dari pengalaman nyata.',
    category: 'Voice & Accessibility',
    availability: 'Built-in',
    targetSurface: 'voice',
    samplePrompt: 'Mulai latihan wawancara untuk posisi kasir.',
    iconName: 'Briefcase',
    badge: 'Baru',
  },
];

/**
 * Metadata registry per skill bawaan, dikunci oleh `id` skill.
 * Setiap skill di `SKILLS_CATALOG` wajib punya satu entri di sini;
 * kelengkapannya dijaga oleh test registry.
 */
export const SKILL_REGISTRY_METADATA: Readonly<
  Record<string, SkillRegistryMetadata>
> = {
  'skill-nawak-clone': {
    reasoningIntent: 'studio',
    defaultExecutionMode: 'nawak_clone_11_stage',
    templateSlug: 'nawak-clone-11-aspek',
  },
  'skill-copywriter': {
    reasoningIntent: 'canvas',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-tulis-caption',
  },
  'skill-bahasa-daerah-walikan': {
    reasoningIntent: 'chat',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-bahasa-daerah-walikan',
  },
  'skill-doc-writer': {
    reasoningIntent: 'canvas',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-draf-dokumen',
  },
  'skill-pdf-summary': {
    reasoningIntent: 'pdf',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-rangkum-cepat',
  },
  'skill-research': {
    reasoningIntent: 'research',
    defaultExecutionMode: 'agentic_full',
    templateSlug: 'nawak-cek-fakta',
  },
  'skill-image-concept': {
    reasoningIntent: 'image',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-konsep-poster',
  },
  'skill-task-planner': {
    reasoningIntent: 'task_plan',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-susun-todo',
  },
  'skill-android-scaffold': {
    reasoningIntent: 'studio',
    defaultExecutionMode: 'agentic_full',
    templateSlug: 'nawak-android-compose',
  },
  'skill-web-builder': {
    reasoningIntent: 'studio',
    defaultExecutionMode: 'agentic_full',
    templateSlug: 'nawak-buat-webapp',
  },
  'skill-code-debug': {
    reasoningIntent: 'studio',
    defaultExecutionMode: 'agentic_full',
    templateSlug: 'nawak-audit-kode',
  },
  'skill-data-matrix': {
    reasoningIntent: 'canvas',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-tabel-kpi',
  },
  'skill-voice-command': {
    reasoningIntent: 'chat',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-perintah-suara',
  },
  'skill-read-aloud': {
    reasoningIntent: 'summarize',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-ringkasan-audio',
  },
  'skill-buat-prompt': {
    reasoningIntent: 'canvas',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-buat-prompt',
  },
  'skill-karier-wawancara': {
    reasoningIntent: 'learning',
    defaultExecutionMode: 'fast_agent',
    templateSlug: 'nawak-karier-wawancara',
  },
};

/**
 * Registry lengkap: katalog skill beserta metadata intent, mode, dan
 * template. Inilah daftar yang sebaiknya dibaca kode baru; `SKILLS_CATALOG`
 * tetap diekspor untuk kompatibilitas pemanggil lama.
 */
export const SKILL_REGISTRY: SkillRegistryEntry[] = SKILLS_CATALOG.map(
  (skill) => {
    const metadata = SKILL_REGISTRY_METADATA[skill.id];
    if (!metadata) {
      throw new Error(`Metadata skill registry belum ada untuk: ${skill.id}`);
    }
    return { ...skill, ...metadata };
  }
);

const SKILL_REGISTRY_BY_ID: ReadonlyMap<string, SkillRegistryEntry> = new Map(
  SKILL_REGISTRY.map((entry) => [entry.id, entry])
);

/** Ambil satu entri registry berdasarkan `id` skill, bila ada. */
export function getSkillById(
  skillId: string
): SkillRegistryEntry | undefined {
  return SKILL_REGISTRY_BY_ID.get(skillId);
}

/** Alias eksplisit untuk pemanggil yang membaca metadata registry. */
export function getSkillRegistryEntry(
  skillId: string
): SkillRegistryEntry | undefined {
  return getSkillById(skillId);
}

export interface ActiveSkillDispatch {
  skillId: string;
  reasoningIntent: SkillReasoningIntent;
  defaultExecutionMode: SkillExecutionMode;
  templateSlug: string | null;
  targetSurface: SkillItem['targetSurface'];
}

/**
 * Metadata dispatch skill bawaan yang sedang aktif. Skill buatan pengguna
 * dan id tak dikenal mengembalikan null agar jalur lama tidak berubah.
 */
export function resolveActiveSkillDispatch(
  skillId?: string | null
): ActiveSkillDispatch | null {
  if (!skillId) return null;
  const entry = getSkillById(skillId);
  if (!entry) return null;
  return {
    skillId: entry.id,
    reasoningIntent: entry.reasoningIntent,
    defaultExecutionMode: entry.defaultExecutionMode,
    templateSlug: entry.templateSlug,
    targetSurface: entry.targetSurface,
  };
}
