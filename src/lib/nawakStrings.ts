import {
  ConversationItem,
  LanguageCode,
  PersonalityMode,
  SkillModuleItem,
  SavedPromptItem,
  WorkspaceProjectItem,
} from '../types/nawak';

export interface NawakStrings {
  tagline: string;
  taglineShort: string;
  newChat: string;
  greetingTitle: string;
  heroChatTitle: string;
  heroStudioTitle: string;
  composerPlaceholder: string;
  studioPromptShort: string;
  studioPlaceholder: string;
  searchHistoryPlaceholder: string;
  settingsTitle: string;
  listeningLabel: string;
  startPromptSuggestion: string;
  heroStudioSubtitle: string;
}

export function stringsFor(lang: LanguageCode): NawakStrings {
  switch (lang) {
    case 'en':
      return {
        tagline: 'One Companion, Endless Ingenuity. Casual Chat, Fast Execution!',
        taglineShort: 'One Companion, Endless Ideas',
        newChat: 'New chat',
        greetingTitle: 'Hi, Nawak',
        heroChatTitle: 'How may I help you today?',
        heroStudioTitle: 'How can I help you?',
        composerPlaceholder: 'Ask NawakAi...',
        studioPromptShort: 'Describe studio task...',
        studioPlaceholder: 'Write NawakStudio instruction...',
        searchHistoryPlaceholder: 'Search chats...',
        settingsTitle: 'Settings',
        listeningLabel: 'Listening closely, Nawak...',
        startPromptSuggestion: 'Draft a digital product launch plan',
        heroStudioSubtitle: 'NawakStudio · 3-Agent Parallel Ready',
      };
    case 'jv':
      return {
        tagline: 'Siji Nawak, Sejuta Akal. Ngobrol Santai, Eksekusi Cepet!',
        taglineShort: 'Siji Nawak, Sejuta Akal',
        newChat: 'Obrolan anyar',
        greetingTitle: 'Halo, Nawak',
        heroChatTitle: 'Ana sing bisa dakrewangi dina iki?',
        heroStudioTitle: 'Ana sing bisa dakrewangi?',
        composerPlaceholder: 'Takon NawakAi...',
        studioPromptShort: 'Jlentrehno tugas studio...',
        studioPlaceholder: 'Tulis instruksi NawakStudio...',
        searchHistoryPlaceholder: 'Golek obrolan...',
        settingsTitle: 'Setelan',
        listeningLabel: 'Aku ngrungokno, Nawak...',
        startPromptSuggestion: 'Gawe rencana peluncuran produk digital',
        heroStudioSubtitle: 'NawakStudio · 3 Agen Paralel Siap Eksekusi',
      };
    case 'id':
    default:
      return {
        tagline: 'Satu Nawak, Sejuta Akal. Ngobrol Santai, Eksekusi Cepat!',
        taglineShort: 'Satu Nawak, Sejuta Akal',
        newChat: 'Obrolan baru',
        greetingTitle: 'Hai, Nawak',
        heroChatTitle: 'Ada yang bisa saya bantu hari ini?',
        heroStudioTitle: 'Ada yang bisa saya bantu?',
        composerPlaceholder: 'Tanya NawakAi...',
        studioPromptShort: 'Deskripsikan tugas...',
        studioPlaceholder: 'Tulis instruksi NawakStudio...',
        searchHistoryPlaceholder: 'Cari obrolan...',
        settingsTitle: 'Pengaturan',
        listeningLabel: 'Aku dengerin, Nawak...',
        startPromptSuggestion: 'Susun rencana peluncuran produk digital',
        heroStudioSubtitle: 'NawakStudio · 3 Agen Paralel Siap Eksekusi',
      };
  }
}

export const PERSONALITY_OPTIONS: Array<{
  id: PersonalityMode;
  label: string;
  desc: string;
}> = [
  {
    id: 'humble',
    label: 'Humble & Ramah',
    desc: 'Membumi, sopan, hangat, dan solutif.',
  },
  {
    id: 'ceria',
    label: 'Ceria & Funny',
    desc: 'Enerjik, santai, dengan humor ringan Nawak.',
  },
  {
    id: 'studio',
    label: 'Mode Serius Studio',
    desc: 'Padat, teknis, fokus arsitektur & eksekusi.',
  },
];

export const PALETTE_OPTIONS = [
  { id: 'nebula_lavender', label: 'Nebula', swatch: '#B78DF2', accent: '#644BBF' },
  { id: 'golden_amber', label: 'Amber', swatch: '#D9A407', accent: '#BF800A' },
  { id: 'deep_indigo', label: 'Indigo', swatch: '#6863F2', accent: '#4630D9' },
  { id: 'dinamis', label: 'Dinamis', swatch: '#9333EA', accent: '#311F73' },
] as const;

export const DEFAULT_WORKSPACES: WorkspaceProjectItem[] = [
  {
    id: 'ws-wargakita',
    name: 'WargaKITA App (v1.16)',
    subtitle: 'Kolaborasi Tim & UI',
    status: 'Aktif',
    brief: 'Aplikasi komunitas warga dengan fitur laporan cepat dan jadwal ronda.',
    paletteBadge: 'Rose',
  },
  {
    id: 'ws-nawakai',
    name: 'NawakAi Phase 02',
    subtitle: 'Model & Integrasi API',
    status: 'Pengembangan',
    brief: 'Asisten AI multi-platform NawakAi dengan Gemini API, NawakStudio & OmniBrain.',
    paletteBadge: 'Aurora Pink',
  },
  {
    id: 'ws-horor',
    name: 'Konten Horor FBiohazardID',
    subtitle: 'Skrip & Storyboard',
    status: 'Draf',
    brief: 'Narasi cerita misteri atmosferik dengan hook pembuka kuat.',
    paletteBadge: 'Violet',
  },
];

export const DEFAULT_SAVED_PROMPTS: SavedPromptItem[] = [
  {
    id: 'tpl-1',
    title: 'Template Ideasi Konten',
    prompt: 'Buatkan 3 konsep konten peluncuran fitur baru NawakAi dengan hook pembuka yang kuat.',
    systemInstruction: 'Susun dengan format hook, isi ringkas, dan CTA yang jelas.',
  },
  {
    id: 'tpl-2',
    title: 'Optimasi Kode & Arsitektur',
    prompt: 'Audit bottleneck performa backend async dan susun langkah optimasi yang terukur.',
    systemInstruction: 'Fokus pada konkurensi, streaming SSE, dan error handling yang tangguh.',
  },
];

export const DEFAULT_SKILLS: SkillModuleItem[] = [
  {
    id: 'sk-malang',
    name: 'Malang Slang Buddy',
    description: 'Asisten bahasa slang khas Malang (walikan) yang akrab.',
    category: 'Kreatif',
    active: true,
    instruction: 'Gunakan sapaan akrab Malang (Nawak/Kera) secara natural bila sesuai konteks.',
  },
  {
    id: 'sk-kotlin',
    name: 'Kotlin & Compose Architect',
    description: 'Ahli visual, UI, & arsitektur Android Material 3 modern.',
    category: 'Coding',
    active: true,
    instruction: 'Prioritaskan arsitektur bersih, komponen modular, dan aksesibilitas tinggi.',
  },
  {
    id: 'sk-omni',
    name: 'OmniRoute Parallel Helper',
    description: 'Optimasi rute paralel, 6-factor scoring, & circuit breaker.',
    category: 'Coding',
    active: true,
    instruction: 'Sertakan strategi konkurensi, latensi rendah, dan fallback yang aman.',
  },
  {
    id: 'sk-hook',
    name: 'Content & Gaming Hook',
    description: 'Merancang hook tulisan seru dan analisis tren kreatif.',
    category: 'Kreatif',
    active: false,
    instruction: 'Buka dengan hook 1 kalimat yang memancing rasa ingin tahu pembaca.',
  },
  {
    id: 'sk-warga',
    name: 'WargaKITA Sync',
    description: 'Menghubungkan konteks komunitas & jadwal kegiatan warga.',
    category: 'Produktivitas',
    active: false,
    instruction: 'Format informasi komunitas secara ringkas, sopan, dan mudah dibaca.',
  },
];

export const SAMPLE_ATTACHMENTS = [
  'Nawakai-Concept-Blueprint.md',
  'WargaKITA-Roadmap.txt',
  'Android-17-Notes.md',
];

export const DEFAULT_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'conv-launch',
    title: 'Rencana peluncuran produk',
    mode: 'obrolan',
    pinned: true,
    bucket: 'Hari Ini',
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        text: 'Bantu aku menyusun rencana peluncuran produk digital.',
        timestamp: '09:41',
      },
      {
        id: 'msg-2',
        role: 'assistant',
        text: 'Tentu, kita bagi rencana peluncuran menjadi tiga tahap agar eksekusinya terukur:',
        timestamp: '09:41',
        modelLabel: 'gemini-4-hydrogen',
        latencyMs: 142,
        steps: [
          {
            number: '01',
            title: 'Persiapan & validasi',
            subtitle: 'Target pengguna · riset · positioning',
          },
          {
            number: '02',
            title: 'Build & soft launch',
            subtitle: 'MVP · uji terbatas · feedback awal',
          },
          {
            number: '03',
            title: 'Launch & optimasi',
            subtitle: 'Rilis penuh · pantau metrik · iterasi',
          },
        ],
      },
    ],
  },
  {
    id: 'conv-omni',
    title: 'Debug OmniRoute API',
    mode: 'studio',
    pinned: false,
    bucket: 'Hari Ini',
    messages: [
      {
        id: 'msg-3',
        role: 'user',
        text: 'Bandingkan arsitektur 3-agent parallel dengan circuit breaker.',
        timestamp: '08:15',
      },
    ],
  },
  {
    id: 'conv-campaign',
    title: 'Campaign concept',
    mode: 'obrolan',
    pinned: false,
    bucket: 'Minggu Ini',
    messages: [],
  },
  {
    id: 'conv-ronda',
    title: 'Jadwal Ronda WargaKITA',
    mode: 'obrolan',
    pinned: false,
    bucket: 'Minggu Ini',
    messages: [],
  },
];
