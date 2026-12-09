import type {
  AppColorTheme,
  AppIconStyle,
  AttachmentItem,
  Conversation,
  LibraryItem,
  SharedTask,
  SkillItem,
  StudioProject,
} from '../types/nawakai';

export const APP_COLOR_THEMES: AppColorTheme[] = [
  {
    id: 'dinamis',
    name: 'Dinamis',
    swatchGradient: 'linear-gradient(135deg, #A7F3D0 0%, #67E8F9 100%)',
    accentHex: '#0D9488',
    accentSoftHex: 'rgba(13, 148, 136, 0.14)',
    ringColor: '#5EEAD4',
  },
  {
    id: 'samudra',
    name: 'Samudra',
    swatchGradient: 'linear-gradient(135deg, #38BDF8 0%, #2563EB 100%)',
    accentHex: '#2563EB',
    accentSoftHex: 'rgba(37, 99, 235, 0.14)',
    ringColor: '#60A5FA',
  },
  {
    id: 'zamrud',
    name: 'Zamrud',
    swatchGradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    accentHex: '#059669',
    accentSoftHex: 'rgba(5, 150, 105, 0.14)',
    ringColor: '#34D399',
  },
  {
    id: 'violet',
    name: 'Violet',
    swatchGradient: 'linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)',
    accentHex: '#7C3AED',
    accentSoftHex: 'rgba(124, 58, 237, 0.14)',
    ringColor: '#A78BFA',
  },
  {
    id: 'koral',
    name: 'Koral',
    swatchGradient: 'linear-gradient(135deg, #FB923C 0%, #EA580C 100%)',
    accentHex: '#EA580C',
    accentSoftHex: 'rgba(234, 88, 12, 0.14)',
    ringColor: '#FB923C',
  },
];

export const APP_ICON_STYLES: AppIconStyle[] = [
  {
    id: 'default',
    name: 'Default',
    backgroundStyle: '#FFFFFF',
    markTone: 'iridescent',
    borderClass: 'border-slate-200 dark:border-white/15',
  },
  {
    id: 'iridescent',
    name: 'Iridescent',
    backgroundStyle:
      'radial-gradient(circle at 20% 20%, #38BDF8, #6366F1 45%, #EC4899 80%, #111827 100%)',
    markTone: 'light',
  },
  {
    id: 'diamond',
    name: 'Diamond',
    backgroundStyle:
      'linear-gradient(135deg, #1E1B4B 0%, #7E22CE 42%, #F472B6 78%, #FDBA74 100%)',
    markTone: 'light',
  },
  {
    id: 'balloon',
    name: 'Balloon',
    backgroundStyle:
      'radial-gradient(circle at 30% 25%, #FFFFFF 0%, #E2E8F0 52%, #CBD5E1 85%, #F1F5F9 100%)',
    markTone: 'dark',
    borderClass: 'border-slate-300/80 dark:border-white/25',
  },
  {
    id: 'gradient',
    name: 'Gradient',
    backgroundStyle:
      'conic-gradient(from 40deg, #EC4899, #8B5CF6, #3B82F6, #34D399, #FACC15, #EC4899)',
    markTone: 'light',
  },
  {
    id: 'levitate',
    name: 'Levitate',
    backgroundStyle: 'radial-gradient(circle at 50% 50%, #2E1065 0%, #11111B 80%)',
    markTone: 'iridescent',
    borderClass: 'border-violet-500/30',
  },
  {
    id: 'candy',
    name: 'Candy',
    backgroundStyle: '#09090B',
    markTone: 'candy',
    borderClass: 'border-white/15',
  },
  {
    id: 'holographic',
    name: 'Holographic',
    backgroundStyle:
      'linear-gradient(135deg, #E0F2FE 0%, #FCE7F3 35%, #F3E8FF 65%, #DCFCE7 100%)',
    markTone: 'dark',
  },
  {
    id: 'wavy',
    name: 'Wavy',
    backgroundStyle: 'linear-gradient(160deg, #EFF6FF 0%, #DBEAFE 55%, #E0E7FF 100%)',
    markTone: 'iridescent',
  },
  {
    id: 'cloud',
    name: 'Cloud',
    backgroundStyle: 'linear-gradient(180deg, #3B82F6 0%, #93C5FD 55%, #FCE7F3 100%)',
    markTone: 'dark',
  },
  {
    id: 'zen',
    name: 'Zen',
    backgroundStyle: 'radial-gradient(circle at 50% 45%, #FFF7ED 0%, #FDE68A 45%, #FBCFE8 100%)',
    markTone: 'dark',
  },
  {
    id: 'lux',
    name: 'Lux',
    backgroundStyle: 'linear-gradient(145deg, #18181B 0%, #09090B 100%)',
    markTone: 'iridescent',
    borderClass: 'border-white/15',
  },
  {
    id: 'light',
    name: 'Light',
    backgroundStyle: '#F8FAFC',
    markTone: 'dark',
    borderClass: 'border-slate-200 dark:border-white/15',
  },
  {
    id: 'dark',
    name: 'Dark',
    backgroundStyle: '#141418',
    markTone: 'light',
    borderClass: 'border-white/15',
  },
];

export const SAMPLE_ATTACHMENTS: AttachmentItem[] = [
  {
    id: 'att-pdf-brief',
    name: 'Q4-Product-Brief.pdf',
    type: 'pdf',
    sizeLabel: '1.4 MB',
    previewSummary: 'Ringkasan 8 halaman roadmap peluncuran fitur mobile dan target metrik pengguna.',
  },
  {
    id: 'att-img-wireframe',
    name: 'Home-Layout-Sketch.png',
    type: 'image',
    sizeLabel: '640 KB',
    previewSummary: 'Sketsa UI layar beranda dengan composer mengambang dan navigasi bersih.',
  },
  {
    id: 'att-code-screen',
    name: 'DashboardScreen.kt',
    type: 'code',
    sizeLabel: '18 KB',
    previewSummary: 'Komponen Jetpack Compose Material 3 dengan state hoisting dan tab navigasi.',
  },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-caption-ig',
    title: 'Caption peluncuran kopi lokal',
    updatedAt: 'Baru saja',
    previewText: 'Buatkan 3 variasi caption Instagram yang hangat untuk kedai kopi spesialti...',
    originSurface: 'Ngobrol',
    linkedTaskId: 'task-voice-caption',
    messages: [
      {
        id: 'm-1',
        role: 'user',
        content: 'Tolong buat caption Instagram untuk peluncuran menu kopi susu gula aren terbaru.',
        createdAt: '09:12',
      },
      {
        id: 'm-2',
        role: 'assistant',
        content:
          'Berikut tiga opsi caption yang bisa langsung dipakai sesuai karakter audiens Anda:\n\n1. Hangat & Santai\n"Pagi yang pelan butuh teman yang pas. Kenalan sama Aren Klasik—perpaduan espresso roast medium dan gula aren organik yang lembut di setiap tegukan."\n\n2. Singkat & Modern\n"Seduhan baru, rasa yang akrab. Aren Klasik sudah tersedia di bar mulai hari ini."\n\n3. Storytelling\n"Dari petani aren lokal langsung ke cangkir pagi Anda. Kami meracik keseimbangan manis alami tanpa menutup karakter biji kopi pilihan."',
        createdAt: '09:12',
        isPreview: true,
        artifact: {
          id: 'art-caption-doc',
          title: 'Draf Caption Peluncuran.md',
          kind: 'document',
          summary: '3 variasi copywriting Instagram + saran hashtag lokal.',
          previewContent:
            '# Draf Caption Peluncuran\n\n## Opsi 1 (Hangat)\nPagi yang pelan butuh teman yang pas...\n\n## Saran Tagar\n#KopiLokal #ArenKlasik #SeduhPagi',
        },
      },
    ],
  },
  {
    id: 'conv-pdf-summary',
    title: 'Ringkasan PDF Riset UX',
    updatedAt: 'Kemarin',
    previewText: 'Tiga temuan utama dari dokumen pengujian navigasi mobile...',
    originSurface: 'Ngobrol',
    messages: [
      {
        id: 'm-3',
        role: 'user',
        content: 'Ringkas PDF ini menjadi poin keputusan utama untuk tim produk.',
        createdAt: '16:40',
        attachments: [SAMPLE_ATTACHMENTS[0]],
      },
      {
        id: 'm-4',
        role: 'assistant',
        content:
          'Berdasarkan lampiran demo `Q4-Product-Brief.pdf`, berikut ringkasan eksekutifnya:\n\n- Fokus utama Q4 adalah menyatukan alur percakapan dan workspace project dalam satu konteks tugas.\n- Pengguna mobile lebih cepat menyelesaikan tugas saat tombol utama berada di zona jangkauan ibu jari (bawah 40% layar).\n- Konfirmasi eksplisit sebelum aksi berdampak tinggi meningkatkan kepercayaan pengguna hingga fase uji coba.',
        createdAt: '16:40',
        isPreview: true,
        codeBlock: {
          language: 'json',
          code: '{\n  "topPriority": "Unified Task Context",\n  "targetPlatforms": ["Android Native", "Responsive Web Preview"],\n  "safetyGate": "Explicit user confirmation"\n}',
        },
      },
    ],
  },
];

export const INITIAL_PROJECTS: StudioProject[] = [
  {
    id: 'proj-nawak-tracker',
    name: 'NawakHabit Android',
    type: 'android',
    goal: 'Aplikasi Android Kotlin + Jetpack Compose dengan layar login, dashboard kebiasaan harian, dan pengingat lokal.',
    template: 'Material 3 Expressive Starter',
    status: 'In progress',
    updatedAt: '10 menit lalu',
    linkedTaskId: 'task-studio-android',
    buildState: 'idle',
    planSteps: [
      'Siapkan theme & design tokens Material 3 Expressive',
      'Bangun layar Login & validasi form lokal',
      'Buat Dashboard kebiasaan dengan kartu progres harian',
      'Verifikasi state preview & struktur navigasi',
    ],
    files: [
      {
        path: 'app/src/main/java/com/nawak/habit/MainActivity.kt',
        language: 'kotlin',
        content: `package com.nawak.habit\n\nimport android.os.Bundle\nimport androidx.activity.ComponentActivity\nimport androidx.activity.compose.setContent\nimport androidx.compose.material3.Surface\n\nclass MainActivity : ComponentActivity() {\n  override fun onCreate(savedInstanceState: Bundle?) {\n    super.onCreate(savedInstanceState)\n    setContent {\n      NawakHabitTheme {\n        Surface {\n          HabitAppNavHost()\n        }\n      }\n    }\n  }\n}`,
      },
      {
        path: 'app/src/main/java/com/nawak/habit/ui/DashboardScreen.kt',
        language: 'kotlin',
        content: `@Composable\nfun DashboardScreen(onOpenDetail: (String) -> Unit) {\n  Column(modifier = Modifier.fillMaxSize().padding(20.dp)) {\n    Text("Selamat pagi", style = MaterialTheme.typography.headlineMedium)\n    Spacer(Modifier.height(16.dp))\n    HabitSummaryCard(completed = 3, total = 5)\n  }\n}`,
      },
      {
        path: 'README.md',
        language: 'markdown',
        content: `# NawakHabit Android (Demo Workspace)\n\nFile ini adalah contoh lokal di NawakStudio Phase 1.\nBuild APK belum terhubung ke Android build farm.`,
      },
    ],
    logs: [
      '[Studio Preview] Project template Material 3 Expressive dimuat.',
      '[Planner] 4 langkah rencana kerja siap ditinjau.',
    ],
  },
  {
    id: 'proj-toko-kopi',
    name: 'Katalog Kopi Nusantara',
    type: 'web',
    goal: 'Website etalase & pemesanan sederhana untuk roastery lokal dengan keranjang belanja.',
    template: 'Modern Storefront Web',
    status: 'Build ready',
    updatedAt: '2 jam lalu',
    buildState: 'ready',
    planSteps: [
      'Susun halaman hero & daftar varian biji kopi',
      'Tambahkan filter tingkat sangrai & keranjang lokal',
      'Uji responsivitas mobile dan desktop',
    ],
    files: [
      {
        path: 'src/App.tsx',
        language: 'tsx',
        content: `export function CoffeeStorePreview() {\n  return (\n    <main className="p-6 max-w-4xl mx-auto">\n      <h1 className="text-3xl font-bold">Roastery Nusantara</h1>\n      <p className="text-slate-600 mt-2">Single origin pilihan minggu ini.</p>\n    </main>\n  );\n}`,
      },
      {
        path: 'src/data/beans.json',
        language: 'json',
        content: `[\n  { "name": "Gayo Wine Process", "roast": "Medium", "price": 95000 },\n  { "name": "Toraja Sapan", "roast": "Medium-Dark", "price": 88000 }\n]`,
      },
    ],
    logs: [
      '[Studio Preview] Struktur storefront web dibuat.',
      '[Demo Build] Simulasi bundle web selesai (Preview lokal).',
    ],
  },
];

export const INITIAL_TASKS: SharedTask[] = [
  {
    id: 'task-voice-caption',
    title: 'Caption peluncuran kopi lokal',
    prompt: 'Buatkan caption Instagram untuk menu kopi susu gula aren terbaru',
    originSurface: 'Voice',
    destination: 'NGOBROL',
    status: 'Completed',
    createdAt: 'Hari ini, 09:12',
    requiresApproval: false,
    conversationId: 'conv-caption-ig',
    artifactId: 'lib-caption-doc',
    planSteps: [
      { label: 'Transkripsi perintah suara (demo)', done: true },
      { label: 'Klasifikasi intent ke NawakNgobrol', done: true },
      { label: 'Susun 3 variasi caption & tagar', done: true },
    ],
    agentTimeline: [
      {
        id: 'ag-1',
        agent: 'Voice Interface Agent',
        action: 'Menerima input suara demo dan menghasilkan transkrip bersih.',
        timestamp: '09:11',
        state: 'done',
      },
      {
        id: 'ag-2',
        agent: 'Intent Analyst',
        action: 'Mengklasifikasikan ke NawakNgobrol (kebutuhan copywriting cepat).',
        timestamp: '09:11',
        state: 'done',
      },
      {
        id: 'ag-3',
        agent: 'Ngobrol Specialist',
        action: 'Menyusun 3 opsi caption dan menyimpan artifact draf lokal.',
        timestamp: '09:12',
        state: 'done',
      },
    ],
  },
  {
    id: 'task-studio-android',
    title: 'Aplikasi Android NawakHabit (Login & Dashboard)',
    prompt: 'Buat aplikasi Android dengan login dan dashboard kebiasaan harian',
    originSurface: 'Studio',
    destination: 'STUDIO',
    status: 'Waiting for approval',
    createdAt: 'Hari ini, 08:45',
    requiresApproval: true,
    approvalReason: 'Menunggu persetujuan rencana arsitektur 4 tahap sebelum simulasi build.',
    projectId: 'proj-nawak-tracker',
    planSteps: [
      { label: 'Pemetaan arsitektur Compose & Material 3', done: true },
      { label: 'Pembuatan file MainActivity.kt & DashboardScreen.kt', done: true },
      { label: 'Persetujuan rencana & simulasi build demo', done: false },
    ],
    agentTimeline: [
      {
        id: 'ag-4',
        agent: 'Orchestrator',
        action: 'Membuka konteks tugas bersama untuk NawakStudio.',
        timestamp: '08:45',
        state: 'done',
      },
      {
        id: 'ag-5',
        agent: 'Planner',
        action: 'Menyusun 4 langkah kerja dan struktur folder Kotlin.',
        timestamp: '08:46',
        state: 'done',
      },
      {
        id: 'ag-6',
        agent: 'Studio Engineer',
        action: 'Menunggu konfirmasi pengguna untuk melanjutkan simulasi build.',
        timestamp: '08:47',
        state: 'waiting',
      },
    ],
  },
];

export const SKILLS_CATALOG: SkillItem[] = [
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
    id: 'skill-doc-writer',
    name: 'Structured Document Drafter',
    shortDescription: 'Ubah catatan mentah menjadi proposal, memo, atau dokumen rapi.',
    fullDescription:
      'Mengubah poin-poin acak menjadi struktur dokumen yang siap dibaca atau diekspor sebagai draf lokal.',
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
    availability: 'Preview',
    targetSurface: 'ngobrol',
    samplePrompt: 'Ringkas PDF ini menjadi 5 poin tindakan untuk tim minggu ini.',
    iconName: 'FileSearch',
  },
  {
    id: 'skill-research',
    name: 'Topic & Market Explorer',
    shortDescription: 'Peta konsep cepat, perbandingan opsi, dan daftar pertanyaan riset.',
    fullDescription:
      'Membantu memahami topik baru secara terstruktur dengan ringkasan pro/kontra (mode demo lokal).',
    category: 'Research & Learning',
    availability: 'Preview',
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
    availability: 'Preview',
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
      'Membuat kerangka project Android demo beserta file layar, state dasar, dan rencana kerja di NawakStudio.',
    category: 'Coding & Development',
    availability: 'Preview',
    targetSurface: 'studio',
    samplePrompt: 'Buat aplikasi Android dengan login dan dashboard kebiasaan harian.',
    iconName: 'Smartphone',
  },
  {
    id: 'skill-web-builder',
    name: 'Responsive Web Workspace',
    shortDescription: 'Bangun struktur web app, toko online, atau portofolio multi-file.',
    fullDescription:
      'Menyiapkan project web interaktif di NawakStudio dengan editor file lokal dan tab pratinjau.',
    category: 'Coding & Development',
    availability: 'Preview',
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
    availability: 'Coming soon',
    targetSurface: 'studio',
    samplePrompt: 'Perbaiki bug navigasi pada project multi-file ini.',
    iconName: 'Bug',
  },
  {
    id: 'skill-data-matrix',
    name: 'Table & KPI Structurer',
    shortDescription: 'Rapikan data mentah menjadi ringkasan metrik dan tabel perbandingan.',
    fullDescription:
      'Menyusun data operasional menjadi tabel perbandingan yang bersih tanpa klaim analitik palsu.',
    category: 'Data & Analysis',
    availability: 'Preview',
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
    availability: 'Preview',
    targetSurface: 'voice',
    samplePrompt: 'Halo Nawak, buatkan ringkasan PDF dan siapkan drafnya.',
    iconName: 'Mic',
  },
  {
    id: 'skill-read-aloud',
    name: 'Accessible Audio Summary',
    shortDescription: 'Bacakan ringkasan hasil kerja dengan kontrol jeda dan kecepatan.',
    fullDescription:
      'Membantu pengguna meninjau hasil tulisan secara auditori (simulasi lokal di Phase 1).',
    category: 'Voice & Accessibility',
    availability: 'Coming soon',
    targetSurface: 'voice',
    samplePrompt: 'Bacakan hasil ringkasan rapat pagi ini dengan tempo santai.',
    iconName: 'Volume2',
  },
];

export const INITIAL_LIBRARY: LibraryItem[] = [
  {
    id: 'lib-caption-doc',
    title: 'Draf Caption Peluncuran.md',
    kind: 'document',
    sourceSurface: 'Voice',
    createdAt: 'Hari ini, 09:12',
    sizeLabel: '2.1 KB',
    content:
      '# Draf Caption Peluncuran\n\n1. Hangat & Santai:\n"Pagi yang pelan butuh teman yang pas. Kenalan sama Aren Klasik..."\n\n2. Singkat & Modern:\n"Seduhan baru, rasa yang akrab."',
  },
  {
    id: 'lib-habit-brief',
    title: 'Brief Arsitektur NawakHabit.json',
    kind: 'brief',
    sourceSurface: 'Studio',
    createdAt: 'Hari ini, 08:45',
    sizeLabel: '4.8 KB',
    content:
      '{\n  "project": "NawakHabit Android",\n  "ui": "Jetpack Compose Material 3 Expressive",\n  "screens": ["Login", "Dashboard", "HabitDetail"]\n}',
  },
  {
    id: 'lib-poster-concept',
    title: 'Konsep Poster Komunitas.txt',
    kind: 'image',
    sourceSurface: 'Ngobrol',
    createdAt: 'Kemarin',
    sizeLabel: '1.3 KB',
    content:
      'Arahan Visual:\n- Latar: Off-white hangat (#F8F9FC)\n- Aksen: Biru Langit (#2563EB) & Mint (#10B981)\n- Tipografi: Plus Jakarta Sans Bold untuk headline',
  },
];
