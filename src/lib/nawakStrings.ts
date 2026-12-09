import {
  AgentPersonaId,
  ConversationItem,
  DockDestinationId,
  LanguageCode,
  MemoryEntryItem,
  NawakExpression,
  NawakLauncherPalette,
  PersonalityMode,
  SavedPromptItem,
  SkillModuleItem,
  StudioAgentMode,
  WorkspaceConnectorItem,
  WorkspaceProjectItem,
} from '../types/nawak';
import { OFFICIAL_LAUNCHER_PALETTES, NawakPaletteToken } from '../theme/nawakPalettes';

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
        greetingTitle: 'Hi',
        heroChatTitle: 'How can Nawak help you today?',
        heroStudioTitle: 'Build your ideas with NawakAi',
        composerPlaceholder: 'Ask Nawak anything...',
        studioPromptShort: 'Make changes, add new features, ask for anything',
        studioPlaceholder: 'Describe an app and let NawakAi do the rest',
        searchHistoryPlaceholder: 'Search conversations...',
        settingsTitle: 'Umum',
        listeningLabel: "I'm Listening",
        startPromptSuggestion: 'Write a Jetpack Compose function for Aurora card',
        heroStudioSubtitle: 'NawakStudio 3x is here',
      };
    case 'jv':
      return {
        tagline: 'Siji Nawak, Sejuta Akal. Ngobrol Santai, Eksekusi Cepet!',
        taglineShort: 'Siji Nawak, Sejuta Akal',
        newChat: 'Obrolan anyar',
        greetingTitle: 'Halo',
        heroChatTitle: 'Ana sing bisa Nawak bantu dina iki?',
        heroStudioTitle: 'Build your ideas with NawakAi',
        composerPlaceholder: 'Takon Nawak opo wae...',
        studioPromptShort: 'Gawe owah-owahan, tambah fitur, takon opo wae',
        studioPlaceholder: 'Jlentrehno aplikasi sing arep digawe...',
        searchHistoryPlaceholder: 'Golek riwayat obrolan...',
        settingsTitle: 'Umum',
        listeningLabel: 'Aku ngrungokno',
        startPromptSuggestion: 'Gawe fungsi Jetpack Compose kanggo kertu Aurora',
        heroStudioSubtitle: 'NawakStudio 3x is here',
      };
    case 'id':
    default:
      return {
        tagline: 'Satu Nawak, Sejuta Akal. Ringkas di genggaman, bertenaga di balik layar.',
        taglineShort: 'Satu Nawak, Sejuta Akal',
        newChat: 'Obrolan baru',
        greetingTitle: 'Hai',
        heroChatTitle: 'Ada yang bisa Nawak bantu hari ini?',
        heroStudioTitle: 'Build your ideas with NawakAi',
        composerPlaceholder: 'Tanya Nawak apa saja...',
        studioPromptShort: 'Make changes, add new features, ask for anything',
        studioPlaceholder: 'Describe an app and let NawakAi do the rest',
        searchHistoryPlaceholder: 'Cari riwayat obrolan...',
        settingsTitle: 'Umum',
        listeningLabel: "I'm Listening",
        startPromptSuggestion: 'Buat fungsi Jetpack Compose untuk kartu Aurora',
        heroStudioSubtitle: 'NawakStudio 3x is here',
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

export interface AgentPersonaOption {
  id: AgentPersonaId;
  shortLabel: string;
  name: string;
  mood: string;
  role: string;
  desc: string;
  expression: NawakExpression;
  personality: PersonalityMode;
}

export const AGENT_PERSONAS: AgentPersonaOption[] = [
  {
    id: 'santai',
    shortLabel: 'Santai',
    name: 'Nawak Santai',
    mood: 'Ceria',
    role: 'Cepat & Ringkas',
    desc: 'Respons cepat, hangat & ramah untuk obrolan harian.',
    expression: 'hopeful',
    personality: 'humble',
  },
  {
    id: 'mikir',
    shortLabel: 'Mikir',
    name: 'Nawak Mikir',
    mood: 'Fokus',
    role: 'Analisis Mendalam',
    desc: 'Penalaran mendalam untuk riset & strategi.',
    expression: 'curious',
    personality: 'studio',
  },
  {
    id: 'studio',
    shortLabel: 'Studio',
    name: 'Nawak Studio',
    mood: '3 Agen',
    role: 'Planner · Researcher · Executor',
    desc: '3 agen paralel: Planner, Researcher, Executor.',
    expression: 'joyful',
    personality: 'studio',
  },
  {
    id: 'koding',
    shortLabel: 'Koding',
    name: 'Nawak Koding',
    mood: 'Teliti',
    role: 'Kotlin · Compose · TS',
    desc: 'Spesialis Kotlin, Compose, TypeScript & API.',
    expression: 'proud',
    personality: 'studio',
  },
];

export const STUDIO_AGENT_MODES: Array<{
  id: StudioAgentMode;
  label: string;
  shortLabel: string;
  title: string;
  desc: string;
}> = [
  {
    id: 'default',
    label: 'Default',
    shortLabel: 'DEFAULT',
    title: 'Default mode',
    desc: 'Langsung bangun & ubah kode seketika',
  },
  {
    id: 'plan',
    label: 'Plan',
    shortLabel: 'PLAN',
    title: 'Planner mode',
    desc: 'Rancang arsitektur & alur sebelum menulis kode',
  },
  {
    id: 'max',
    label: 'Max 3x',
    shortLabel: 'MAX',
    title: '3-Agent Parallel (Max)',
    desc: 'Planner + Researcher + Executor berjalan paralel',
  },
];

export const DOCK_DESTINATIONS: Array<{
  id: DockDestinationId;
  label: string;
}> = [
  { id: 'home', label: 'Home' },
  { id: 'obrolan', label: 'Obrolan' },
  { id: 'studio', label: 'Studio' },
  { id: 'live', label: 'Live' },
  { id: 'workspace', label: 'Proyek' },
  { id: 'explore_skills', label: 'Skills' },
  { id: 'settings', label: 'Setelan' },
];

export const CORE_MODE_OPTIONS: Array<{
  id: 'ngobrol' | 'studio' | 'live';
  label: string;
  subtitle: string;
}> = [
  {
    id: 'ngobrol',
    label: 'NawakNgobrol',
    subtitle: 'Obrolan, Gambar, Video & PDF',
  },
  {
    id: 'studio',
    label: 'NawakStudio',
    subtitle: 'Bangun Web, App & Game',
  },
  {
    id: 'live',
    label: 'NawakLive',
    subtitle: 'Asisten Suara 3D Langsung',
  },
];

export const CHAT_STARTER_SUGGESTIONS: string[] = [
  'Buat fungsi Jetpack Compose untuk kartu Aurora',
  'Ringkas progres proyek NawakAi minggu ini',
  'Bantu ide caption rilis versi terbaru',
];

export const CHAT_FLOW_STARTERS: Array<{
  id: string;
  label: string;
  kind: 'chat' | 'image' | 'video' | 'pdf';
  prompt: string;
}> = [
  {
    id: 'starter-chat',
    label: 'Diskusi Ide & Koding',
    kind: 'chat',
    prompt: 'Buat fungsi Jetpack Compose Material 3 Expressive untuk kartu Aurora',
  },
  {
    id: 'starter-image',
    label: 'Buat Gambar',
    kind: 'image',
    prompt: 'Ilustrasi maskot robot mungil futuristik memegang kopi hangat di meja kerja Malang saat pagi cerah',
  },
  {
    id: 'starter-video',
    label: 'Video Google Flow',
    kind: 'video',
    prompt: 'Animasi sinematik robot mungil menyapa dari layar kaca neon bergradasi aurora di malam hari',
  },
  {
    id: 'starter-pdf',
    label: 'Susun Dokumen PDF',
    kind: 'pdf',
    prompt: 'Ringkasan rencana produk dan arsitektur aplikasi mobile modern NawakAi',
  },
];

export const STUDIO_STARTER_CHIPS: Array<{
  id: string;
  label: string;
  accent: string;
  prompt: string;
}> = [
  {
    id: 'android',
    label: 'Build an Android app',
    accent: '#4ADE80',
    prompt: 'Buatkan aplikasi Android 17 Material 3 Expressive lengkap dengan Live Updates.',
  },
  {
    id: 'analyze',
    label: 'Sort, score & analyze',
    accent: '#60A5FA',
    prompt: 'Analisis dan urutkan komponen UI NawakAi beserta skor kontras WCAG AA.',
  },
  {
    id: 'game',
    label: 'Create a 2D Game',
    accent: '#F472B6',
    prompt: 'Buat game 2D HTML5 Canvas responsif sentuh dengan skor tersimpan.',
  },
];

export type PaletteOption = NawakPaletteToken;
export const PALETTE_OPTIONS: NawakPaletteToken[] = OFFICIAL_LAUNCHER_PALETTES;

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
    id: 'ws-nawakai',
    name: 'NawakAi Android 17',
    subtitle: 'Material 3 Expressive & API',
    status: 'Aktif',
    brief: 'Asisten AI personal NawakAi dengan 13 Palet Launcher, Google Flow media/PDF, NawakStudio & VoiceOrb 3D.',
    paletteBadge: 'Signature White',
  },
  {
    id: 'ws-wargakita',
    name: 'WargaKITA App (v1.16)',
    subtitle: 'Kolaborasi Tim & UI',
    status: 'Aktif',
    brief: 'Aplikasi komunitas warga dengan fitur laporan cepat dan jadwal ronda.',
    paletteBadge: 'Crimson Coral',
  },
  {
    id: 'ws-nashira',
    name: 'NASHIRA & Portofolio',
    subtitle: 'Skrip & Storyboard',
    status: 'Draf',
    brief: 'Proyek showcase dan dokumentasi sistem lintas perangkat itsmefsw.',
    paletteBadge: 'Electric Violet',
  },
];

export const DEFAULT_CONNECTORS: WorkspaceConnectorItem[] = [
  {
    id: 'drive',
    name: 'Google Drive',
    detail: '14 folder & aset NawakAi tersinkron',
    scope: 'Terhubung · Scoped Picker API 37',
    connected: true,
  },
  {
    id: 'gmail',
    name: 'Gmail',
    detail: 'Ringkasan thread & draf balasan cerdas',
    scope: 'Terhubung · Read + Draft',
    connected: true,
  },
  {
    id: 'calendar',
    name: 'Google Calendar',
    detail: 'Jadwal harian & pengingat otomatis',
    scope: 'Terhubung · Events + RSVP',
    connected: true,
  },
  {
    id: 'keep',
    name: 'Google Keep & Tasks',
    detail: 'Catatan cepat suara NawakLive & checklist',
    scope: 'Terhubung · Sync Real-time',
    connected: true,
  },
  {
    id: 'termux',
    name: 'Termux / Local Git',
    detail: 'Akses repo lokal Android untuk NawakStudio',
    scope: 'Perlu Izin Lokal',
    connected: false,
  },
];

export const DEFAULT_MEMORIES: MemoryEntryItem[] = [
  {
    id: 'm1',
    title: 'Proyek Utama Aktif',
    items: 'NawakAi (Android 17), WargaKITA 17, NASHIRA, Portofolio-itsmefsw',
    updated: 'Diperbarui hari ini',
  },
  {
    id: 'm2',
    title: 'Preferensi Desain & UI',
    items: 'Material 3 Expressive, Flat UI, 13 Palet Launcher, HD 600 DPI',
    updated: 'Terkunci',
  },
  {
    id: 'm3',
    title: 'Gaya Komunikasi',
    items: 'Bahasa Indonesia santai-profesional, ringkas, langsung ke inti',
    updated: 'Voice Card Aktif',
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
    id: 'sk-writing',
    name: 'Match My Writing Style',
    description: 'Menyesuaikan gaya bahasa draf agar persis seperti tulisanmu.',
    category: 'Kreatif',
    badge: 'Always-On',
    active: true,
    instruction: 'Gunakan nada bahasa personal yang hangat, lugas, dan autentik sesuai pengguna.',
  },
  {
    id: 'sk-meetings',
    name: 'Prep for Meetings',
    description: 'Memindai catatan & tugas rapat untuk ringkasan TL;DR 30 detik.',
    category: 'Produktivitas',
    badge: 'Workspace',
    active: true,
    instruction: 'Ringkas poin rapat menjadi keputusan, PIC, dan tenggat dalam 30 detik baca.',
  },
  {
    id: 'sk-energy',
    name: 'Focus My Energy',
    description: 'Menyesuaikan daftar tugas dengan level energi & fokus saat ini.',
    category: 'Produktivitas',
    badge: 'Harian',
    active: true,
    instruction: 'Urutkan rekomendasi tugas dari beban kognitif ringan ke berat.',
  },
  {
    id: 'sk-perspectives',
    name: 'Get More Perspectives',
    description: 'Panel 5 pakar virtual untuk membedah keputusan strategis.',
    category: 'Kreatif',
    badge: 'Strategi',
    active: false,
    instruction: 'Tinjau topik dari sudut produk, engineering, UX, bisnis, dan pengguna akhir.',
  },
  {
    id: 'sk-replica',
    name: 'Replica Studio Pack',
    description: '11 skill riset, arsitektur, desain & build aplikasi.',
    category: 'Dev',
    badge: '11 Modul',
    active: true,
    instruction: 'Prioritaskan arsitektur bersih, komponen modular Material 3 Expressive, & aksesibilitas AA.',
  },
];

export const SAMPLE_ATTACHMENTS = [
  'Screenshot_NawakAi_Android17.png',
  'Nawakai-Concept-Blueprint.md',
  'WargaKITA-Roadmap.txt',
];

export const DEFAULT_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'conv-aurora-token',
    title: 'Token Warna Aurora Android 17',
    mode: 'obrolan',
    pinned: true,
    bucket: 'Hari Ini',
    messages: [
      {
        id: 'msg-aurora-1',
        role: 'user',
        text: 'Buatkan contoh token warna Aurora Signature di Jetpack Compose Android 17.',
        timestamp: '08:37',
      },
      {
        id: 'msg-aurora-2',
        role: 'assistant',
        agentLabel: 'NawakNgobrol',
        liveStatus: 'Siap membantu',
        text: 'Siap! Ini struktur `NawakTheme.kt` yang langsung menyelaraskan 13 palet launcher dengan Material 3 Expressive di Android 17:',
        codeSnippet: {
          lang: 'kotlin',
          filename: 'NawakTheme.kt',
          code: `val NawakAuroraScheme = darkColorScheme(\n  primary = Color(0xFFF472B6),\n  secondary = Color(0xFFC084FC),\n  tertiary = Color(0xFF60A5FA),\n  background = Color(0xFF0C0D14)\n)`,
        },
        noteText: 'Warna permukaan otomatis adaptif dengan fitur Dynamic Color & App Bubbles.',
        timestamp: '08:37',
        latencyMs: 142,
      },
    ],
  },
  {
    id: 'conv-studio-3x',
    title: 'Rancang UI Android 17 NawakAi & palet',
    mode: 'studio',
    pinned: true,
    bucket: 'Hari Ini',
    messages: [
      {
        id: 'msg-studio-1',
        role: 'user',
        text: 'Oke lanjutkan, rapikan UI Android 17 dan sesuaikan menu bar bawah dengan desain mockup.',
        attachmentLabel: 'Screenshot_NawakAi_Android17.png',
        timestamp: '09:07',
      },
      {
        id: 'msg-studio-2',
        role: 'assistant',
        agentLabel: 'NawakStudio',
        liveStatus: 'Build selesai',
        text: 'File `NawakTheme.kt` sudah diperbarui pada cabang utama dengan token warna AuroraScheme & ProgressStyle API 37.',
        timestamp: '09:09',
        latencyMs: 2260,
      },
    ],
  },
  {
    id: 'conv-mascot-placement',
    title: 'Ide penempatan Expression Mascot',
    mode: 'obrolan',
    pinned: true,
    bucket: 'Hari Ini',
    messages: [],
  },
  {
    id: 'conv-voice-orb',
    title: 'Prompt Voice Orb NawakLive',
    mode: 'obrolan',
    pinned: true,
    bucket: 'Hari Ini',
    messages: [],
  },
  {
    id: 'conv-redesign',
    title: 'Redesign NawakAi Android',
    mode: 'obrolan',
    pinned: false,
    bucket: 'Hari Ini',
    messages: [],
  },
  {
    id: 'conv-ronda',
    title: 'Ringkas catatan rapat warga RT 17',
    mode: 'obrolan',
    pinned: false,
    bucket: 'Kemarin',
    messages: [],
  },
  {
    id: 'conv-gh-release',
    title: 'Setup GitHub Actions APK Release',
    mode: 'studio',
    pinned: false,
    bucket: '7 Hari Terakhir',
    messages: [],
  },
];
