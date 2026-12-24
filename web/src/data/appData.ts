import type {
  AppIconStyle,
  AttachmentItem,
  Conversation,
  LibraryItem,
  SharedTask,
  StudioProject,
} from '../types/nawakai';

export { ALL_COLOR_THEMES as APP_COLOR_THEMES } from '../theme/tokens';

// Kompatibilitas: katalog skill kini bersumber dari skillRegistry.
export { NAWAK_CLONE_SUBSKILLS, SKILLS_CATALOG } from './skillRegistry';

const DEFAULT_APP_ICON_STYLE: AppIconStyle = {
  id: '00_default_master_icon',
  name: 'Default',
  group: 'master',
  assetPath: '/assets/nawakai/icons/00_default_master_icon.webp',
};

export function resolveIconStyle(_id?: string): AppIconStyle {
  return DEFAULT_APP_ICON_STYLE;
}

export const SAMPLE_ATTACHMENTS: AttachmentItem[] = [
  {
    id: 'att-pdf-brief',
    name: 'Q4-Product-Brief.pdf',
    type: 'pdf',
    sizeLabel: '1.4 MB',
    previewSummary: 'Ringkasan 8 halaman roadmap peluncuran fitur mobile dan target metrik pengguna.',
    extractionStatus: 'unavailable',
    extractionNote: 'Ini lampiran contoh; isi dokumen aslinya tidak tersedia.',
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
    extractionStatus: 'unavailable',
    extractionNote: 'Ini lampiran contoh; isi berkas aslinya tidak tersedia.',
  },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-caption-ig',
    title: 'Caption peluncuran kopi lokal',
    updatedAt: 'Baru saja',
    previewText: 'Buatkan 3 variasi caption Instagram yang hangat untuk kedai kopi spesialti...',
    originSurface: 'Ngobrol',
    pinned: true,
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
          'Berdasarkan lampiran `Q4-Product-Brief.pdf`, berikut ringkasan eksekutifnya:\n\n- Fokus utama Q4 adalah menyatukan alur percakapan dan workspace project dalam satu konteks tugas.\n- Pengguna mobile lebih cepat menyelesaikan tugas saat tombol utama berada di zona jangkauan ibu jari (bawah 40% layar).\n- Konfirmasi eksplisit sebelum aksi berdampak tinggi meningkatkan kepercayaan pengguna.',
        createdAt: '16:40',
        isPreview: true,
        codeBlock: {
          language: 'json',
          code: '{\n  "topPriority": "Unified Task Context",\n  "targetPlatforms": ["Android Native", "Responsive Web Preview"],\n  "safetyGate": "Explicit user confirmation"\n}',
        },
      },
    ],
  },
  {
    id: 'conv-android17-ui',
    title: 'Konsep UI Android 17 Material You',
    updatedAt: '2 hari lalu',
    previewText: 'Susun token warna dinamis Material 3 Expressive untuk Android 17...',
    originSurface: 'Ngobrol',
    pinned: false,
    messages: [
      {
        id: 'm-5',
        role: 'user',
        content: 'Buatkan konsep adaptasi tema Material You untuk Android 17 SDK 37.',
        createdAt: '11:20',
      },
      {
        id: 'm-6',
        role: 'assistant',
        content:
          'Tema Material You pada Android 17 (API 37) memadukan warna primer dinamis dari wallpaper pengguna dengan MaterialExpressiveTheme agar tombol, bubble chat, dan permukaan kartu terasa hidup namun tetap nyaman dibaca.',
        createdAt: '11:20',
        isPreview: true,
      },
    ],
  },
  {
    id: 'conv-focus-daily',
    title: 'Tips fokus 90 menit harian',
    updatedAt: '3 hari lalu',
    previewText: 'Susun jadwal kerja mendalam 90 menit dengan jeda pemulihan terukur...',
    originSurface: 'Voice',
    pinned: false,
    messages: [
      {
        id: 'm-7',
        role: 'user',
        content: 'Berikan pola jadwal fokus 90 menit untuk kerja mendalam pagi hari.',
        createdAt: '08:05',
      },
      {
        id: 'm-8',
        role: 'assistant',
        content:
          'Berikut pola 90 menit fokus penuh yang ramah energi:\n\n1. Menit 0–10: Tentukan satu target keluaran spesifik dan senyapkan notifikasi.\n2. Menit 10–80: Eksekusi tanpa berpindah konteks.\n3. Menit 80–90: Catat langkah berikutnya lalu ambil jeda 15 menit menjauh dari layar.',
        createdAt: '08:05',
        isPreview: true,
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
        content: `# NawakHabit Android\n\nWorkspace Kotlin & Jetpack Compose Material 3 di NawakStudio.`,
      },
    ],
    logs: [
      '[Studio] Project template Material 3 Expressive dimuat.',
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
      '[Studio] Struktur storefront web dibuat.',
      '[Build Check] Verifikasi bundle web selesai.',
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
      { label: 'Transkripsi perintah suara NawakVoice', done: true },
      { label: 'Klasifikasi intent ke NawakNgobrol', done: true },
      { label: 'Susun 3 variasi caption & tagar', done: true },
    ],
    agentTimeline: [
      {
        id: 'ag-1',
        agent: 'Voice Interface Agent',
        action: 'Menerima input suara pengguna dan menghasilkan transkrip bersih.',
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
        action: 'Menyusun 3 opsi caption dan menyimpan artifact draf ke Library.',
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
    approvalReason: 'Menunggu persetujuan rencana arsitektur 4 tahap sebelum verifikasi build.',
    projectId: 'proj-nawak-tracker',
    planSteps: [
      { label: 'Pemetaan arsitektur Compose & Material 3', done: true },
      { label: 'Pembuatan file MainActivity.kt & DashboardScreen.kt', done: true },
      { label: 'Persetujuan rencana & verifikasi struktur build', done: false },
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
        action: 'Menunggu konfirmasi pengguna untuk melanjutkan verifikasi build.',
        timestamp: '08:47',
        state: 'waiting',
      },
    ],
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
      'Arahan Visual:\n- Latar: Sky Cloud Mist (#E1F2FA)\n- Aksen: Sky Cerulean (#0F5E83) & Twilight Periwinkle (#87A7D0)\n- Tipografi: Plus Jakarta Sans Bold untuk headline',
  },
];
