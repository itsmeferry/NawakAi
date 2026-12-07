import {
  ConversationItem,
  LanguageCode,
  NawakExpression,
  NawakLauncherPalette,
  PersonalityMode,
  SavedPromptItem,
  SkillModuleItem,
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
  expression: NawakExpression;
}> = [
  {
    id: 'humble',
    label: 'Humble & Ramah',
    desc: 'Membumi, sopan, hangat, dan solutif.',
    expression: 'hopeful',
  },
  {
    id: 'ceria',
    label: 'Ceria & Funny',
    desc: 'Enerjik, santai, dengan humor ringan Nawak.',
    expression: 'joyful',
  },
  {
    id: 'studio',
    label: 'Mode Serius Studio',
    desc: 'Padat, teknis, fokus arsitektur & eksekusi.',
    expression: 'curious',
  },
];

export interface PaletteOption {
  id: NawakLauncherPalette;
  label: string;
  fullName: string;
  swatch: string;
  accent: string;
  darkBg: string;
  lightBg: string;
}

export const PALETTE_OPTIONS: PaletteOption[] = [
  {
    id: 'hyper_lavender',
    label: 'Nebula',
    fullName: 'Hyper Lavender',
    swatch: '#B78DF2',
    accent: '#644BBF',
    darkBg: '#0D0D0D',
    lightBg: '#FAF8FF',
  },
  {
    id: 'aurora_signature',
    label: 'Signature',
    fullName: 'Signature White',
    swatch: '#FFFFFF',
    accent: '#F472B6',
    darkBg: '#12101A',
    lightBg: '#FFFFFF',
  },
  {
    id: 'aurora_light',
    label: 'Pearl',
    fullName: 'Aurora Pearl',
    swatch: '#FAF5FF',
    accent: '#EC4899',
    darkBg: '#161021',
    lightBg: '#FAF5FF',
  },
  {
    id: 'cetacean_indigo',
    label: 'Indigo',
    fullName: 'Cetacean Indigo',
    swatch: '#6863F2',
    accent: '#4630D9',
    darkBg: '#020126',
    lightBg: '#F6F6FF',
  },
  {
    id: 'goldenrod_bronze',
    label: 'Amber',
    fullName: 'Goldenrod Bronze',
    swatch: '#D9A407',
    accent: '#8C4E03',
    darkBg: '#0D0B08',
    lightBg: '#FCF9F2',
  },
  {
    id: 'material_blue',
    label: 'Cobalt',
    fullName: 'Cobalt Blue',
    swatch: '#60A5FA',
    accent: '#0D2144',
    darkBg: '#091730',
    lightBg: '#F4F8FF',
  },
  {
    id: 'electric_violet',
    label: 'Violet',
    fullName: 'Electric Violet',
    swatch: '#C084FC',
    accent: '#221242',
    darkBg: '#160B2C',
    lightBg: '#F9F5FF',
  },
  {
    id: 'emerald_mint',
    label: 'Mint',
    fullName: 'Emerald Mint',
    swatch: '#34D399',
    accent: '#0A2C22',
    darkBg: '#061D16',
    lightBg: '#F2FCF7',
  },
  {
    id: 'ocean_teal',
    label: 'Teal',
    fullName: 'Ocean Teal',
    swatch: '#22D3EE',
    accent: '#0B2A34',
    darkBg: '#071C23',
    lightBg: '#F2FDFE',
  },
  {
    id: 'sunset_amber',
    label: 'Sunset',
    fullName: 'Sunset Amber',
    swatch: '#FBBF24',
    accent: '#341C0C',
    darkBg: '#241207',
    lightBg: '#FFFBF2',
  },
  {
    id: 'crimson_coral',
    label: 'Coral',
    fullName: 'Crimson Coral',
    swatch: '#FB7185',
    accent: '#38101A',
    darkBg: '#250A11',
    lightBg: '#FFF5F6',
  },
  {
    id: 'monochrome_white',
    label: 'Snow',
    fullName: 'Monochrome Snow',
    swatch: '#F8FAFC',
    accent: '#1E2028',
    darkBg: '#121318',
    lightBg: '#F8FAFC',
  },
  {
    id: 'monochrome_dark',
    label: 'Obsidian',
    fullName: 'Monochrome Obsidian',
    swatch: '#1E2028',
    accent: '#94A3B8',
    darkBg: '#090A0D',
    lightBg: '#F1F5F9',
  },
  {
    id: 'dinamis',
    label: 'Dinamis',
    fullName: 'Material You Dinamis',
    swatch: '#9333EA',
    accent: '#311F73',
    darkBg: '#0D0D0D',
    lightBg: '#FAF8FF',
  },
];

export const EXPRESSION_OPTIONS: Array<{
  id: Exclude<NawakExpression, 'default'>;
  label: string;
  mood: string;
}> = [
  { id: 'hopeful', label: 'Hopeful', mood: 'Optimis & ramah' },
  { id: 'joyful', label: 'Joyful', mood: 'Ceria & bersemangat' },
  { id: 'proud', label: 'Proud', mood: 'Bangga & puas' },
  { id: 'curious', label: 'Curious', mood: 'Penasaran & berpikir' },
  { id: 'nostalgic', label: 'Nostalgic', mood: 'Hangat & reflektif' },
  { id: 'tired', label: 'Tired', mood: 'Lelah santai' },
  { id: 'restless', label: 'Restless', mood: 'Gelisah & sigap' },
  { id: 'overwhelmed', label: 'Overwhelmed', mood: 'Penuh beban' },
  { id: 'lonely', label: 'Lonely', mood: 'Butuh teman ngobrol' },
  { id: 'frustrated', label: 'Frustrated', mood: 'Kendala / error' },
  { id: 'unsettled', label: 'Unsettled', mood: 'Ragu & waspada' },
  { id: 'bitter', label: 'Bitter', mood: 'Kritis & getir' },
];

export const DEFAULT_WORKSPACES: WorkspaceProjectItem[] = [
  {
    id: 'ws-wargakita',
    name: 'WargaKITA App (v1.16)',
    subtitle: 'Kolaborasi Tim & UI',
    status: 'Aktif',
    brief: 'Aplikasi komunitas warga dengan fitur laporan cepat dan jadwal ronda.',
    paletteBadge: 'Coral',
  },
  {
    id: 'ws-nawakai',
    name: 'NawakAi v0.3.1',
    subtitle: 'Model & Integrasi API',
    status: 'Pengembangan',
    brief: 'Asisten AI multi-platform NawakAi dengan Gemini API, NawakStudio, 13 Palet Launcher & OmniBrain.',
    paletteBadge: 'Hyper Lavender',
  },
  {
    id: 'ws-horor',
    name: 'Konten Horor FBiohazardID',
    subtitle: 'Skrip & Storyboard',
    status: 'Draf',
    brief: 'Narasi cerita misteri atmosferik dengan hook pembuka kuat.',
    paletteBadge: 'Electric Violet',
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
    instruction: 'Sisipkan sapaan hangat Nawak khas Malang secara natural saat cocok.',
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
