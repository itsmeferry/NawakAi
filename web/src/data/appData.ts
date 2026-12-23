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

export const APP_ICON_STYLES: AppIconStyle[] = [
  {
    id: '00_default_master_icon',
    name: 'Default',
    group: 'master',
    assetPath: '/assets/nawakai/icons/00_default_master_icon.webp',
  },
  // Signature Gradient Editions (featured near top for quick access)
  {
    id: 'grad_01_sky_horizon',
    name: 'Sky Horizon',
    group: 'gradient',
    assetPath: '/assets/nawakai/icons/grad_01_sky_horizon.webp',
  },
  {
    id: 'grad_02_slate_chrome',
    name: 'Slate Chrome',
    group: 'gradient',
    assetPath: '/assets/nawakai/icons/grad_02_slate_chrome.webp',
  },
  {
    id: 'grad_03_twilight_iridescent',
    name: 'Twilight Glow',
    group: 'gradient',
    assetPath: '/assets/nawakai/icons/grad_03_twilight_iridescent.webp',
  },
  {
    id: 'grad_04_elan_velvet_gold',
    name: 'Elan Velvet',
    group: 'gradient',
    assetPath: '/assets/nawakai/icons/grad_04_elan_velvet_gold.webp',
  },
  {
    id: 'grad_05_unique_fae_opal',
    name: 'Fae Opal',
    group: 'gradient',
    assetPath: '/assets/nawakai/icons/grad_05_unique_fae_opal.webp',
  },
  // Sky Palette (7)
  {
    id: 'sky_01_abyss_04202e',
    name: 'Abyss',
    group: 'sky',
    hex: '#04202E',
    assetPath: '/assets/nawakai/icons/sky_01_abyss_04202e.webp',
  },
  {
    id: 'sky_02_deepocean_0a3c55',
    name: 'Deep Ocean',
    group: 'sky',
    hex: '#0A3C55',
    assetPath: '/assets/nawakai/icons/sky_02_deepocean_0a3c55.webp',
  },
  {
    id: 'sky_03_cerulean_0f5e83',
    name: 'Cerulean',
    group: 'sky',
    hex: '#0F5E83',
    assetPath: '/assets/nawakai/icons/sky_03_cerulean_0f5e83.webp',
  },
  {
    id: 'sky_04_azure_1786b4',
    name: 'Azure',
    group: 'sky',
    hex: '#1786B4',
    assetPath: '/assets/nawakai/icons/sky_04_azure_1786b4.webp',
  },
  {
    id: 'sky_05_aquabreeze_4fb3da',
    name: 'Aqua Breeze',
    group: 'sky',
    hex: '#4FB3DA',
    assetPath: '/assets/nawakai/icons/sky_05_aquabreeze_4fb3da.webp',
  },
  {
    id: 'sky_06_iceblue_98d5ee',
    name: 'Ice Blue',
    group: 'sky',
    hex: '#98D5EE',
    assetPath: '/assets/nawakai/icons/sky_06_iceblue_98d5ee.webp',
  },
  {
    id: 'sky_07_cloudmist_e1f2fa',
    name: 'Cloud Mist',
    group: 'sky',
    hex: '#E1F2FA',
    assetPath: '/assets/nawakai/icons/sky_07_cloudmist_e1f2fa.webp',
  },
  // Slate Palette (6)
  {
    id: 'slate_01_obsidian_06141b',
    name: 'Obsidian',
    group: 'slate',
    hex: '#06141B',
    assetPath: '/assets/nawakai/icons/slate_01_obsidian_06141b.webp',
  },
  {
    id: 'slate_02_midnightsteel_11212d',
    name: 'Midnight Steel',
    group: 'slate',
    hex: '#11212D',
    assetPath: '/assets/nawakai/icons/slate_02_midnightsteel_11212d.webp',
  },
  {
    id: 'slate_03_ironblue_253745',
    name: 'Iron Blue',
    group: 'slate',
    hex: '#253745',
    assetPath: '/assets/nawakai/icons/slate_03_ironblue_253745.webp',
  },
  {
    id: 'slate_04_stormgrey_4a5c6a',
    name: 'Storm Grey',
    group: 'slate',
    hex: '#4A5C6A',
    assetPath: '/assets/nawakai/icons/slate_04_stormgrey_4a5c6a.webp',
  },
  {
    id: 'slate_05_silvermist_9ba8ab',
    name: 'Silver Mist',
    group: 'slate',
    hex: '#9BA8AB',
    assetPath: '/assets/nawakai/icons/slate_05_silvermist_9ba8ab.webp',
  },
  {
    id: 'slate_06_platinum_ccd0cf',
    name: 'Platinum',
    group: 'slate',
    hex: '#CCD0CF',
    assetPath: '/assets/nawakai/icons/slate_06_platinum_ccd0cf.webp',
  },
  // Twilight Palette (6)
  {
    id: 'twilight_01_indigonight_0e1b48',
    name: 'Indigo Night',
    group: 'twilight',
    hex: '#0E1B48',
    assetPath: '/assets/nawakai/icons/twilight_01_indigonight_0e1b48.webp',
  },
  {
    id: 'twilight_02_orchidmauve_c18db4',
    name: 'Orchid Mauve',
    group: 'twilight',
    hex: '#C18DB4',
    assetPath: '/assets/nawakai/icons/twilight_02_orchidmauve_c18db4.webp',
  },
  {
    id: 'twilight_03_blushlilac_e2cad8',
    name: 'Blush Lilac',
    group: 'twilight',
    hex: '#E2CAD8',
    assetPath: '/assets/nawakai/icons/twilight_03_blushlilac_e2cad8.webp',
  },
  {
    id: 'twilight_04_periwinkle_87a7d0',
    name: 'Periwinkle',
    group: 'twilight',
    hex: '#87A7D0',
    assetPath: '/assets/nawakai/icons/twilight_04_periwinkle_87a7d0.webp',
  },
  {
    id: 'twilight_05_dusknavy_27425d',
    name: 'Dusk Navy',
    group: 'twilight',
    hex: '#27425D',
    assetPath: '/assets/nawakai/icons/twilight_05_dusknavy_27425d.webp',
  },
  {
    id: 'twilight_06_deepharbor_0e1f2f',
    name: 'Deep Harbor',
    group: 'twilight',
    hex: '#0E1F2F',
    assetPath: '/assets/nawakai/icons/twilight_06_deepharbor_0e1f2f.webp',
  },
  // Elan Burgundy & Cream Palette (5)
  {
    id: 'elan_01_oxblood_531b24',
    name: 'Oxblood',
    group: 'elan',
    hex: '#531B24',
    assetPath: '/assets/nawakai/icons/elan_01_oxblood_531b24.webp',
  },
  {
    id: 'elan_02_crimsonwine_6a2931',
    name: 'Crimson Wine',
    group: 'elan',
    hex: '#6A2931',
    assetPath: '/assets/nawakai/icons/elan_02_crimsonwine_6a2931.webp',
  },
  {
    id: 'elan_03_warmtaupe_c6b7a2',
    name: 'Warm Taupe',
    group: 'elan',
    hex: '#C6B7A2',
    assetPath: '/assets/nawakai/icons/elan_03_warmtaupe_c6b7a2.webp',
  },
  {
    id: 'elan_04_sandstone_e7d8c3',
    name: 'Sandstone',
    group: 'elan',
    hex: '#E7D8C3',
    assetPath: '/assets/nawakai/icons/elan_04_sandstone_e7d8c3.webp',
  },
  {
    id: 'elan_05_ivorysilk_f3ece2',
    name: 'Ivory Silk',
    group: 'elan',
    hex: '#F3ECE2',
    assetPath: '/assets/nawakai/icons/elan_05_ivorysilk_f3ece2.webp',
  },
  // Fae Opal / Unique Palette (4)
  {
    id: 'unique_01_faefruit_d97352',
    name: 'Fae Fruit',
    group: 'unique',
    hex: '#D97352',
    assetPath: '/assets/nawakai/icons/unique_01_faefruit_d97352.webp',
  },
  {
    id: 'unique_02_opal_6850ad',
    name: 'Opal',
    group: 'unique',
    hex: '#6850AD',
    assetPath: '/assets/nawakai/icons/unique_02_opal_6850ad.webp',
  },
  {
    id: 'unique_03_bloodbargain_6b0733',
    name: 'Blood Bargain',
    group: 'unique',
    hex: '#6B0733',
    assetPath: '/assets/nawakai/icons/unique_03_bloodbargain_6b0733.webp',
  },
  {
    id: 'unique_04_thorncrown_2d1036',
    name: 'Thorn Crown',
    group: 'unique',
    hex: '#2D1036',
    assetPath: '/assets/nawakai/icons/unique_04_thorncrown_2d1036.webp',
  },
];

export function resolveIconStyle(id?: string): AppIconStyle {
  const legacyIconMap: Record<string, string> = {
    default: '00_default_master_icon',
    iridescent: 'grad_03_twilight_iridescent',
    diamond: 'grad_05_unique_fae_opal',
    balloon: 'slate_06_platinum_ccd0cf',
    gradient: 'grad_01_sky_horizon',
    levitate: 'unique_02_opal_6850ad',
    candy: 'unique_01_faefruit_d97352',
    holographic: 'twilight_03_blushlilac_e2cad8',
    wavy: 'sky_06_iceblue_98d5ee',
    cloud: 'sky_07_cloudmist_e1f2fa',
    zen: 'elan_04_sandstone_e7d8c3',
    lux: 'slate_01_obsidian_06141b',
    light: 'elan_05_ivorysilk_f3ece2',
    dark: 'sky_01_abyss_04202e',
  };
  const mappedId = legacyIconMap[id ?? ''] ?? id;
  return APP_ICON_STYLES.find((s) => s.id === mappedId) ?? APP_ICON_STYLES[0];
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
