import type { LanguageCode, ResolvedLanguageCode } from '../types/nawakai';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  regionHint: string;
  badge: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'auto',
    name: 'Bahasa Pintar',
    nativeName: 'Smart Language',
    regionHint: 'Adaptif otomatis mengikuti bahasa & konteks pengguna',
    badge: 'AUTO',
  },
  {
    code: 'id',
    name: 'Bahasa Indonesia',
    nativeName: 'Indonesia',
    regionHint: 'Utama · Nusantara & Standar EYD',
    badge: 'ID',
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English (Global)',
    regionHint: 'International · US / UK Standard',
    badge: 'EN',
  },
  {
    code: 'ms',
    name: 'Bahasa Melayu',
    nativeName: 'Melayu',
    regionHint: 'Malaysia, Brunei & Singapura',
    badge: 'MS',
  },
  {
    code: 'jv',
    name: 'Basa Jawa',
    nativeName: 'Ngoko · Krama',
    regionHint: 'Ngalaman & Jawa Halus',
    badge: 'JV',
  },
  {
    code: 'ja',
    name: 'Bahasa Jepang',
    nativeName: '日本語',
    regionHint: 'Japan · Nihongo',
    badge: 'JA',
  },
  {
    code: 'ko',
    name: 'Bahasa Korea',
    nativeName: '한국어',
    regionHint: 'Korea · Hangul',
    badge: 'KO',
  },
  {
    code: 'zh',
    name: 'Bahasa Mandarin',
    nativeName: '简体中文',
    regionHint: 'Mandarin · Simplified Chinese',
    badge: 'ZH',
  },
  {
    code: 'ar',
    name: 'Bahasa Arab',
    nativeName: 'العربية',
    regionHint: 'Arabic · Modern Standard',
    badge: 'AR',
  },
  {
    code: 'es',
    name: 'Bahasa Spanyol',
    nativeName: 'Español',
    regionHint: 'Spanish · Español Internacional',
    badge: 'ES',
  },
];

export const SPEECH_LOCALES: Record<ResolvedLanguageCode, string> = {
  id: 'id-ID',
  en: 'en-US',
  ms: 'ms-MY',
  jv: 'jv-ID',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
  ar: 'ar-SA',
  es: 'es-ES',
};

const SUPPORTED_NON_AUTO: ResolvedLanguageCode[] = [
  'id',
  'en',
  'ms',
  'jv',
  'ja',
  'ko',
  'zh',
  'ar',
  'es',
];

export function resolveLanguage(code: LanguageCode): ResolvedLanguageCode {
  if (code !== 'auto' && SUPPORTED_NON_AUTO.includes(code)) {
    return code;
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    const lang = navigator.language.toLowerCase();
    const prefix = lang.split('-')[0] as ResolvedLanguageCode;
    if (prefix === 'id' || prefix === 'ms' || prefix === 'jv') {
      return prefix;
    }
  }
  return 'id';
}

export interface LocalizedCopy {
  drawerCreateSection: string;
  navHome: string;
  navNgobrol: string;
  navStudio: string;
  navImages: string;
  navVideos: string;
  navAudio: string;
  navVoice: string;
  navSkills: string;
  navTasks: string;
  navLibrary: string;
  navHistory: string;
  navSettings: string;
  navAbout: string;
  profileLabel: string;
  newChat: string;
  newButton: string;
  searchChats: string;
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  greetingAsk: string;
  homeSubtitle: string;
  homeVoiceTitle: string;
  homeVoiceDesc: string;
  homeNgobrolTitle: string;
  homeNgobrolDesc: string;
  homeStudioTitle: string;
  homeStudioDesc: string;
  recentActivity: string;
  seeAll: string;
  noHistoryEmpty: string;
  composerPlaceholder: string;
  studioPlaceholder: string;
  voicePlaceholder: string;
  voiceGreeting: string;
  voiceListening: string;
  voiceThinking: string;
  voiceSpeaking: string;
  voiceMicDenied: string;
  voiceTapHint: string;
  voiceReady: string;
  sendLabel: string;
  historySubtitle: string;
  selectItems: string;
  selectAll: string;
  clearSelection: string;
  deleteSelected: string;
  deleteConfirmTitle: string;
  cancel: string;
  deleteAction: string;
  settingsTitle: string;
  languageTitle: string;
  languageSubtitle: string;
  smartLanguageTitle: string;
  smartLanguageDesc: string;
  availableLanguagesLabel: string;
  feedbackSectionTitle: string;
  reportBugTitle: string;
  reportBugSubtitle: string;
  sendFeedbackTitle: string;
  sendFeedbackSubtitle: string;
  onboardingReplayTitle: string;
  onboardingReplaySubtitle: string;
  activeLabel: string;
  inactiveLabel: string;
  useNow: string;
  openNavMenu: string;
  closeMenu: string;
  toggleTheme: string;
  openProfile: string;
  pinnedSection: string;
  chatsSection: string;
  drawerNoMatch: string;
  drawerAllPinned: string;
  pinLabel: string;
  unpinLabel: string;
  renameLabel: string;
  addToProject: string;
  archiveLabel: string;
  renameChatTitle: string;
  saveLabel: string;
  closeLabel: string;
  copyContent: string;
  backToHome: string;
  newProject: string;
  newWorkspace: string;
  switchChat: string;
  switchProject: string;
  moreOptions: string;
  openBubble: string;
  handoffDevice: string;
  companionSplit: string;
  testErrorRetry: string;
  removeAttachment: string;
  attachPhoto: string;
  attachCamera: string;
  attachFile: string;
  attachLibrary: string;
  chooseFromLibrary: string;
  sampleLabel: string;
  cameraTitle: string;
  cameraCapture: string;
  cameraSwitch: string;
  cameraUnavailable: string;
  cameraPermissionDenied: string;
  toolImageLabel: string;
  toolImageSub: string;
  toolVideoLabel: string;
  toolVideoSub: string;
  toolCanvasLabel: string;
  toolCanvasSub: string;
  toolResearchLabel: string;
  toolResearchSub: string;
  toolLearningLabel: string;
  toolLearningSub: string;
  messageCountUnit: string;
  studioSubtitle: string;
  studioAllProjects: string;
  studioFilesCountUnit: string;
  studioStatusDraft: string;
  studioStatusInProgress: string;
  studioStatusNeedsReview: string;
  studioStatusBuildReady: string;
  studioTypeAndroid: string;
  studioTypeWeb: string;
  studioTypeGame: string;
  studioTypeCode: string;
  studioTypeImport: string;
  studioCapAndroid: string;
  studioCapWeb: string;
  studioCapGame: string;
  studioCapCode: string;
  studioCapImport: string;
  studioFullWizard: string;
  studioFullWizardSub: string;
  studioCreateTitle: string;
  studioNext: string;
  studioBack: string;
  studioEnterWorkspace: string;
  studioPreview: string;
  studioHandoff: string;
  studioExportJson: string;
  studioFilesTab: string;
  studioCodeTab: string;
  studioBriefTab: string;
  studioAgentsBuildTab: string;
  studioBuildLogsTab: string;
  settingsAccount: string;
  settingsPersonalization: string;
  settingsVoice: string;
  settingsNotifications: string;
  settingsData: string;
  settingsPrivacy: string;
  settingsConnected: string;
  checkUpdate: string;
  checkingUpdate: string;
  upToDateLabel: string;
  downloadAndInstall: string;
  downloadApk: string;
  nativeApkLabel: string;
  pwaLabel: string;
  nativeApkDesc: string;
  offlineBanner: string;
  installApp: string;
  reloadNewVersion: string;
  updateAvailableOnGithub: string;
  featuredCapabilities: string;
  localMemberLabel: string;
  allLabel: string;
  chipSummarize: string;
  chipTodo: string;
  chipDraft: string;
  chipTranslate: string;
  chipBrainstorm: string;
  openInStudio: string;
  voicePersonaSantaiDesc: string;
  voicePersonaFokusDesc: string;
  voicePersonaMalamDesc: string;
  voiceContinueNgobrol: string;
  voiceSendStudio: string;
  voiceTranscriptCopied: string;
  voiceBargeInHint: string;
  voiceNightModeHint: string;
  voiceOpenResult: string;
}

const BASE_ID: LocalizedCopy = {
  drawerCreateSection: 'Kreasi',
  navHome: 'Beranda',
  navNgobrol: 'Ngobrol',
  navStudio: 'Studio',
  navImages: 'Images',
  navVideos: 'Videos',
  navAudio: 'Audio',
  navVoice: 'NawakVoice',
  navSkills: 'Keahlian',
  navTasks: 'Tugas & Agen',
  navLibrary: 'Pustaka',
  navHistory: 'Riwayat',
  navSettings: 'Setelan',
  navAbout: 'Tentang NawakAi',
  profileLabel: 'Profil',
  newChat: 'Obrolan baru',
  newButton: 'Baru',
  searchChats: 'Cari riwayat obrolan...',
  greetingMorning: 'Selamat pagi',
  greetingAfternoon: 'Selamat siang',
  greetingEvening: 'Selamat malam',
  greetingAsk: 'Ada yang bisa dibantu?',
  homeSubtitle: 'Satu asisten terpadu untuk NawakVoice, Ngobrol, dan Studio',
  homeVoiceTitle: 'Bicara dengan Nawak',
  homeVoiceDesc: 'Orb suara interaktif yang merespons audio mikrofon secara langsung.',
  homeNgobrolTitle: 'Ngobrol dengan Nawak',
  homeNgobrolDesc: 'Tulis, ringkas & tanya jawab',
  homeStudioTitle: 'Bangun di Studio',
  homeStudioDesc: 'Android, web & project kode',
  recentActivity: 'Aktivitas Terbaru',
  seeAll: 'Lihat semua',
  noHistoryEmpty: 'Belum ada riwayat percakapan atau project.',
  composerPlaceholder: 'Tulis pesan atau tujuan Anda...',
  studioPlaceholder: 'Mau bangun apa hari ini?',
  voicePlaceholder: 'Ketik perintah untuk NawakVoice...',
  voiceGreeting: 'Halo, ada yang bisa Nawak bantu?',
  voiceListening: 'Mendengarkan Anda...',
  voiceThinking: 'NawakAi sedang menyusun respons...',
  voiceSpeaking: 'NawakAi sedang berbicara',
  voiceMicDenied: 'Izin mikrofon diperlukan — ketuk untuk mencoba lagi.',
  voiceTapHint: 'Ketuk orb atau tombol mikrofon untuk mulai berbicara',
  voiceReady: 'Siap',
  sendLabel: 'Kirim',
  historySubtitle: 'Riwayat obrolan, NawakVoice, dan aktivitas tugas Anda',
  selectItems: 'Pilih',
  selectAll: 'Pilih semua',
  clearSelection: 'Batal pilih',
  deleteSelected: 'Hapus terpilih',
  deleteConfirmTitle: 'Hapus Riwayat Terpilih',
  cancel: 'Batal',
  deleteAction: 'Hapus',
  settingsTitle: 'Pengaturan',
  languageTitle: 'Bahasa Pintar & Tampilan',
  languageSubtitle: 'Pilih bahasa antarmuka dan pengenalan suara (hingga 10 pilihan)',
  smartLanguageTitle: 'Bahasa Pintar',
  smartLanguageDesc: 'Otomatis mendeteksi bahasa perangkat dan menyesuaikan respons percakapan.',
  availableLanguagesLabel: 'Daftar Bahasa Tersedia',
  feedbackSectionTitle: 'MASUKAN',
  reportBugTitle: 'Laporkan masalah',
  reportBugSubtitle: 'Kirim detail kendala agar tim segera menindaklanjuti',
  sendFeedbackTitle: 'Kirim masukan',
  sendFeedbackSubtitle: 'Bagikan ide fitur dan peningkatan kenyamanan aplikasi',
  onboardingReplayTitle: 'Panduan Awal',
  onboardingReplaySubtitle: 'Jalankan ulang pengenalan awal personalisasi NawakAi',
  activeLabel: 'Aktif',
  inactiveLabel: 'Nonaktif',
  useNow: 'Pakai sekarang',
  openNavMenu: 'Buka menu navigasi',
  closeMenu: 'Tutup menu',
  toggleTheme: 'Ubah tema terang atau gelap',
  openProfile: 'Buka profil',
  pinnedSection: 'Disematkan',
  chatsSection: 'Obrolan',
  drawerNoMatch: 'Tidak ada obrolan yang cocok.',
  drawerAllPinned: 'Semua obrolan disematkan atau belum ada obrolan baru.',
  pinLabel: 'Sematkan',
  unpinLabel: 'Lepas sematkan',
  renameLabel: 'Ganti nama',
  addToProject: 'Tambahkan ke project',
  archiveLabel: 'Arsipkan',
  renameChatTitle: 'Ganti nama obrolan',
  saveLabel: 'Simpan',
  closeLabel: 'Tutup',
  copyContent: 'Salin isi',
  backToHome: 'Kembali ke Beranda',
  newProject: 'Project Baru',
  newWorkspace: 'Lembar Kerja Baru',
  switchChat: 'Pindah percakapan',
  switchProject: 'Pindah project',
  moreOptions: 'Opsi lainnya',
  openBubble: 'Buka Bubble Cepat (Android 17)',
  handoffDevice: 'Lanjutkan di Perangkat Lain',
  companionSplit: 'Layar Terpisah',
  testErrorRetry: 'Uji Error & Coba Ulang',
  removeAttachment: 'Hapus lampiran',
  attachPhoto: 'Foto',
  attachCamera: 'Kamera',
  attachFile: 'File',
  attachLibrary: 'Pustaka',
  chooseFromLibrary: 'Pilih dari Pustaka & Sampel',
  sampleLabel: 'Sampel',
  cameraTitle: 'Ambil Foto',
  cameraCapture: 'Ambil Foto',
  cameraSwitch: 'Ganti Kamera',
  cameraUnavailable: 'Kamera langsung tidak tersedia. Pilih foto dari galeri atau kamera perangkat.',
  cameraPermissionDenied: 'Izin kamera diperlukan untuk mengambil foto.',
  toolImageLabel: 'Buat gambar',
  toolImageSub: 'Visualisasikan dan edit',
  toolVideoLabel: 'Buat video',
  toolVideoSub: 'Hasilkan klip video AI',
  toolCanvasLabel: 'Kanvas',
  toolCanvasSub: 'Buat kode, tulis, atau buka Studio',
  toolResearchLabel: 'Riset Mendalam',
  toolResearchSub: 'Dapatkan laporan mendetail',
  toolLearningLabel: 'Belajar Terpandu',
  toolLearningSub: 'Bantuan langkah demi langkah',
  messageCountUnit: 'pesan',
  studioSubtitle: 'Workspace Pembangunan Produk · Android, Web & Kode',
  studioAllProjects: 'Semua Project',
  studioFilesCountUnit: 'berkas',
  studioStatusDraft: 'Draf',
  studioStatusInProgress: 'Aktif',
  studioStatusNeedsReview: 'Perlu Tinjauan',
  studioStatusBuildReady: 'Siap Build',
  studioTypeAndroid: 'Aplikasi Android',
  studioTypeWeb: 'Web & PWA',
  studioTypeGame: 'Game 2D',
  studioTypeCode: 'Workspace Kode',
  studioTypeImport: 'Impor Project',
  studioCapAndroid: 'Buat aplikasi Android',
  studioCapWeb: 'Bangun Web / PWA',
  studioCapGame: 'Game 2D interaktif',
  studioCapCode: 'Sandbox kode',
  studioCapImport: 'Impor repositori',
  studioFullWizard: 'Wizard Project Lengkap',
  studioFullWizardSub: 'Pilih Game 2D, Sandbox Kode, template & arsitektur',
  studioCreateTitle: 'Buat Project Baru',
  studioNext: 'Lanjut',
  studioBack: 'Kembali',
  studioEnterWorkspace: 'Masuk ke Workspace',
  studioPreview: 'Pratinjau',
  studioHandoff: 'Lanjutkan',
  studioExportJson: 'Ekspor JSON',
  studioFilesTab: 'Berkas',
  studioCodeTab: 'Kode',
  studioBriefTab: 'Ringkasan',
  studioAgentsBuildTab: 'Agen & Build',
  studioBuildLogsTab: 'Build & Log',
  settingsAccount: 'Akun & Profil',
  settingsPersonalization: 'Personalisasi & Tema',
  settingsVoice: 'Suara & Audio',
  settingsNotifications: 'Notifikasi',
  settingsData: 'Riwayat & Data',
  settingsPrivacy: 'Keamanan & Privasi',
  settingsConnected: 'Smart Routing & Workflow',
  checkUpdate: 'Periksa update',
  checkingUpdate: 'Memeriksa...',
  upToDateLabel: 'Terbaru',
  downloadAndInstall: 'Unduh & Pasang',
  downloadApk: 'Unduh APK',
  nativeApkLabel: 'Aplikasi Android (Capacitor)',
  pwaLabel: 'Aplikasi Web (PWA)',
  nativeApkDesc: 'Berjalan sebagai aplikasi Android native terpadu dengan dukungan offline penuh.',
  offlineBanner: 'Mode offline aktif · Data lokal tetap tersedia',
  installApp: 'Pasang Aplikasi',
  reloadNewVersion: 'Muat Ulang Versi Baru',
  updateAvailableOnGithub: 'tersedia di GitHub Releases',
  featuredCapabilities: 'Fitur Unggulan NawakAi',
  localMemberLabel: 'Pengguna Lokal',
  allLabel: 'Semua',
  chipSummarize: 'Ringkas Teks',
  chipTodo: 'Buat To-Do',
  chipDraft: 'Draf Pesan',
  chipTranslate: 'Terjemahkan',
  chipBrainstorm: 'Ide Cepat',
  openInStudio: 'Buka di Studio',
  voicePersonaSantaiDesc: 'Ramah, ceria & humor ringan',
  voicePersonaFokusDesc: 'Singkat, padat & langsung eksekusi',
  voicePersonaMalamDesc: 'Suara tenang & tampilan redup nyaman',
  voiceContinueNgobrol: 'Lanjut di Ngobrol',
  voiceSendStudio: 'Kirim ke Studio',
  voiceTranscriptCopied: 'Transkrip disalin ke clipboard.',
  voiceBargeInHint: 'Bicara kapan saja untuk menyela',
  voiceNightModeHint: 'Mode Malam Aktif',
  voiceOpenResult: 'Buka hasil',
};

const BASE_EN: LocalizedCopy = {
  drawerCreateSection: 'Create',
  navHome: 'Home',
  navNgobrol: 'Ngobrol',
  navStudio: 'Studio',
  navImages: 'Images',
  navVideos: 'Videos',
  navAudio: 'Audio',
  navVoice: 'NawakVoice',
  navSkills: 'Skills',
  navTasks: 'Tasks & Agents',
  navLibrary: 'Library',
  navHistory: 'History',
  navSettings: 'Settings',
  navAbout: 'About NawakAi',
  profileLabel: 'Profile',
  newChat: 'New chat',
  newButton: 'New',
  searchChats: 'Search conversations...',
  greetingMorning: 'Good morning',
  greetingAfternoon: 'Good afternoon',
  greetingEvening: 'Good evening',
  greetingAsk: 'How may I help today?',
  homeSubtitle: 'Unified AI workspace for NawakVoice, Ngobrol & Studio',
  homeVoiceTitle: 'Talk with Nawak',
  homeVoiceDesc: 'Interactive voice orb reactive to live microphone audio.',
  homeNgobrolTitle: 'Chat with Nawak',
  homeNgobrolDesc: 'Write, summarize & ask',
  homeStudioTitle: 'Build in Studio',
  homeStudioDesc: 'Android, web & code projects',
  recentActivity: 'Recent Activity',
  seeAll: 'See all',
  noHistoryEmpty: 'No chats or workspace projects yet.',
  composerPlaceholder: 'Describe your goal or ask anything...',
  studioPlaceholder: 'What would you like to build today?',
  voicePlaceholder: 'Type a command for NawakVoice...',
  voiceGreeting: 'Hello, how can Nawak help today?',
  voiceListening: 'Listening to you...',
  voiceThinking: 'NawakAi is preparing a response...',
  voiceSpeaking: 'NawakAi is speaking',
  voiceMicDenied: 'Microphone permission needed — tap to retry.',
  voiceTapHint: 'Tap the orb or microphone button to start speaking',
  voiceReady: 'Ready',
  sendLabel: 'Send',
  historySubtitle: 'Your Ngobrol, NawakVoice, and workspace activity history',
  selectItems: 'Select',
  selectAll: 'Select all',
  clearSelection: 'Clear selection',
  deleteSelected: 'Delete selected',
  deleteConfirmTitle: 'Delete Selected History',
  cancel: 'Cancel',
  deleteAction: 'Delete',
  settingsTitle: 'Settings',
  languageTitle: 'Smart Language & Locale',
  languageSubtitle: 'Choose your app interface and voice recognition language (up to 10 options)',
  smartLanguageTitle: 'Smart Language',
  smartLanguageDesc: 'Automatically follows your device locale and adapts conversational replies.',
  availableLanguagesLabel: 'Available Languages',
  feedbackSectionTitle: 'FEEDBACK',
  reportBugTitle: 'Report a bug',
  reportBugSubtitle: 'Send issue details so we can investigate and fix quickly',
  sendFeedbackTitle: 'Send feedback',
  sendFeedbackSubtitle: 'Share ideas, requests, and experience improvements',
  onboardingReplayTitle: 'Onboarding Guide',
  onboardingReplaySubtitle: 'Re-run the initial NawakAi personalization setup',
  activeLabel: 'Active',
  inactiveLabel: 'Off',
  useNow: 'Use now',
  openNavMenu: 'Open navigation menu',
  closeMenu: 'Close menu',
  toggleTheme: 'Toggle light or dark mode',
  openProfile: 'Open profile',
  pinnedSection: 'Pinned',
  chatsSection: 'Chats',
  drawerNoMatch: 'No matching chats.',
  drawerAllPinned: 'All chats are pinned or none created yet.',
  pinLabel: 'Pin',
  unpinLabel: 'Unpin',
  renameLabel: 'Rename',
  addToProject: 'Add to project',
  archiveLabel: 'Archive',
  renameChatTitle: 'Rename conversation',
  saveLabel: 'Save',
  closeLabel: 'Close',
  copyContent: 'Copy content',
  backToHome: 'Back to Home',
  newProject: 'New Project',
  newWorkspace: 'New Workspace',
  switchChat: 'Switch conversation',
  switchProject: 'Switch project',
  moreOptions: 'More options',
  openBubble: 'Open Quick Bubble (Android 17)',
  handoffDevice: 'Continue on Another Device',
  companionSplit: 'Companion Split',
  testErrorRetry: 'Test Error & Retry',
  removeAttachment: 'Remove attachment',
  attachPhoto: 'Photo',
  attachCamera: 'Camera',
  attachFile: 'File',
  attachLibrary: 'Library',
  chooseFromLibrary: 'Choose from Library & Samples',
  sampleLabel: 'Sample',
  cameraTitle: 'Take Photo',
  cameraCapture: 'Take Photo',
  cameraSwitch: 'Switch Camera',
  cameraUnavailable: 'Live camera unavailable. Pick an image from gallery or device camera.',
  cameraPermissionDenied: 'Camera permission is required to capture a photo.',
  toolImageLabel: 'Create image',
  toolImageSub: 'Visualize and edit',
  toolVideoLabel: 'Create video',
  toolVideoSub: 'Generate AI video clip',
  toolCanvasLabel: 'Canvas',
  toolCanvasSub: 'Draft code, write, or open Studio',
  toolResearchLabel: 'Deep Research',
  toolResearchSub: 'Get a detailed report',
  toolLearningLabel: 'Guided Learning',
  toolLearningSub: 'Step-by-step guidance',
  messageCountUnit: 'messages',
  studioSubtitle: 'Product Engineering Workspace · Android, Web & Code',
  studioAllProjects: 'All Projects',
  studioFilesCountUnit: 'files',
  studioStatusDraft: 'Draft',
  studioStatusInProgress: 'In progress',
  studioStatusNeedsReview: 'Needs review',
  studioStatusBuildReady: 'Build ready',
  studioTypeAndroid: 'Android app',
  studioTypeWeb: 'Website / Web app',
  studioTypeGame: '2D Game',
  studioTypeCode: 'Code workspace',
  studioTypeImport: 'Import project',
  studioCapAndroid: 'Build Android app',
  studioCapWeb: 'Build Web / PWA',
  studioCapGame: '2D interactive game',
  studioCapCode: 'Code sandbox',
  studioCapImport: 'Import repository',
  studioFullWizard: 'Full Project Wizard',
  studioFullWizardSub: 'Choose 2D Game, Code Sandbox, template & architecture',
  studioCreateTitle: 'Create New Project',
  studioNext: 'Next',
  studioBack: 'Back',
  studioEnterWorkspace: 'Open Workspace',
  studioPreview: 'Preview',
  studioHandoff: 'Handoff',
  studioExportJson: 'Export JSON',
  studioFilesTab: 'Files',
  studioCodeTab: 'Code',
  studioBriefTab: 'Brief',
  studioAgentsBuildTab: 'Agents & Build',
  studioBuildLogsTab: 'Build & Logs',
  settingsAccount: 'Account & Profile',
  settingsPersonalization: 'Personalization',
  settingsVoice: 'Voice & Audio',
  settingsNotifications: 'Notifications',
  settingsData: 'Workspace & Data',
  settingsPrivacy: 'Security & Privacy',
  settingsConnected: 'Smart Routing & Workflow',
  checkUpdate: 'Check for updates',
  checkingUpdate: 'Checking...',
  upToDateLabel: 'Up to date',
  downloadAndInstall: 'Download & Install',
  downloadApk: 'Download APK',
  nativeApkLabel: 'Android App (Capacitor)',
  pwaLabel: 'Web App (PWA)',
  nativeApkDesc: 'Runs as an integrated native Android app with full offline support.',
  offlineBanner: 'Offline mode active · Local data available',
  installApp: 'Install App',
  reloadNewVersion: 'Reload New Version',
  updateAvailableOnGithub: 'available on GitHub Releases',
  featuredCapabilities: 'Featured Capabilities',
  localMemberLabel: 'Local Member',
  allLabel: 'All',
  chipSummarize: 'Summarize',
  chipTodo: 'To-Do List',
  chipDraft: 'Draft Message',
  chipTranslate: 'Translate',
  chipBrainstorm: 'Quick Ideas',
  openInStudio: 'Open in Studio',
  voicePersonaSantaiDesc: 'Warm, cheerful & light humor',
  voicePersonaFokusDesc: 'Concise, direct & execution-first',
  voicePersonaMalamDesc: 'Softer voice & eye-friendly dim UI',
  voiceContinueNgobrol: 'Continue in Ngobrol',
  voiceSendStudio: 'Send to Studio',
  voiceTranscriptCopied: 'Transcript copied to clipboard.',
  voiceBargeInHint: 'Speak anytime to interrupt',
  voiceNightModeHint: 'Night Mode Active',
  voiceOpenResult: 'Open result',
};

export const COPY: Record<ResolvedLanguageCode, LocalizedCopy> = {
  id: BASE_ID,
  en: BASE_EN,
  ms: {
    ...BASE_ID,
    drawerCreateSection: 'Karya',
    navHome: 'Utama',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navImages: 'Gambar',
    navVideos: 'Video',
    navAudio: 'Audio',
    navSkills: 'Kemahiran',
    navTasks: 'Tugasan & Ejen',
    navLibrary: 'Pustaka',
    navHistory: 'Sejarah',
    navSettings: 'Tetapan',
    navAbout: 'Tentang NawakAi',
    newChat: 'Sembang baharu',
    newButton: 'Baharu',
    searchChats: 'Cari sejarah perbualan...',
    greetingMorning: 'Selamat pagi',
    greetingAfternoon: 'Selamat tengah hari',
    greetingEvening: 'Selamat malam',
    greetingAsk: 'Ada yang boleh dibantu?',
    composerPlaceholder: 'Tulis matlamat anda atau tanya apa sahaja...',
    studioPlaceholder: 'Apa yang ingin anda bina hari ini?',
    voiceGreeting: 'Hai, ada apa yang Nawak boleh bantu?',
    voiceListening: 'Sedang mendengar anda...',
    voiceThinking: 'NawakAi sedang menyusun jawapan...',
    voiceSpeaking: 'NawakAi sedang bercakap',
    voiceMicDenied: 'Kebenaran mikrofon diperlukan — ketik untuk cuba lagi.',
    voiceTapHint: 'Ketik orb atau butang mikrofon untuk mula bercakap',
    voiceReady: 'Sedia',
    sendLabel: 'Hantar',
    historySubtitle: 'Sejarah perbualan, NawakVoice, dan aktiviti tugasan anda',
    deleteSelected: 'Padam terpilih',
    deleteConfirmTitle: 'Padam Sejarah Terpilih',
    deleteAction: 'Padam',
    settingsTitle: 'Tetapan',
    languageTitle: 'Bahasa Pintar & Paparan',
    languageSubtitle: 'Pilih bahasa antara muka dan pengecaman suara (sehingga 10 pilihan)',
    smartLanguageTitle: 'Bahasa Pintar',
    smartLanguageDesc: 'Mengesan bahasa peranti secara automatik dan menyesuaikan respons.',
    availableLanguagesLabel: 'Senarai Bahasa Tersedia',
    feedbackSectionTitle: 'MAKLUM BALAS',
    reportBugTitle: 'Laporkan pepijat',
    reportBugSubtitle: 'Hantar butiran masalah untuk semakan segera',
    sendFeedbackTitle: 'Hantar maklum balas',
    sendFeedbackSubtitle: 'Kongsi cadangan ciri dan penambahbaikan aplikasi',
    onboardingReplayTitle: 'Panduan Permulaan',
    onboardingReplaySubtitle: 'Jalankan semula persediaan awal NawakAi',
    useNow: 'Guna sekarang',
    newProject: 'Projek Baharu',
    newWorkspace: 'Ruang Kerja Baharu',
    checkUpdate: 'Semak kemas kini',
    checkingUpdate: 'Menyemak...',
  },
  jv: {
    ...BASE_ID,
    drawerCreateSection: 'Kreasi',
    navHome: 'Ngarep',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navImages: 'Images',
    navVideos: 'Videos',
    navAudio: 'Audio',
    navSkills: 'Katrampilan',
    navTasks: 'Tugas & Agen',
    navLibrary: 'Kapustakan',
    navHistory: 'Riwayat',
    navSettings: 'Setelan',
    navAbout: 'Bab NawakAi',
    newChat: 'Obrolan anyar',
    newButton: 'Anyar',
    searchChats: 'Goleki riwayat obrolan...',
    greetingMorning: 'Sugeng enjang',
    greetingAfternoon: 'Sugeng siang',
    greetingEvening: 'Sugeng dalu',
    greetingAsk: 'Ana sing bisa dibantu?',
    composerPlaceholder: 'Tulis tujuan sampeyan utawa takon apa wae...',
    studioPlaceholder: 'Arep nggawe apa dina iki?',
    voiceGreeting: 'Halo, ana sing bisa dibantu Nawak?',
    voiceListening: 'Ngrungokake swara sampeyan...',
    voiceThinking: 'NawakAi lagi nyiapake wangsulan...',
    voiceSpeaking: 'NawakAi lagi ngomong',
    voiceMicDenied: 'Izin mikrofon dibutuhake — tutul kanggo nyoba maneh.',
    voiceTapHint: 'Tutul orb utawa tombol mikrofon kanggo miwiti ngomong',
    historySubtitle: 'Riwayat Ngobrol, NawakVoice, lan aktivitas tugas sampeyan',
    deleteSelected: 'Busak sing dipilih',
    deleteConfirmTitle: 'Busak Riwayat Kapilih',
    deleteAction: 'Busak',
    feedbackSectionTitle: 'PAMRAYOGA',
    reportBugTitle: 'Laporake bug',
    reportBugSubtitle: 'Kirim detail masalah supaya cepet didandani',
    sendFeedbackTitle: 'Kirim pamrayoga',
    sendFeedbackSubtitle: 'Bagi ide fitur lan dandanane aplikasi',
    onboardingReplayTitle: 'Panduan Onboarding',
    onboardingReplaySubtitle: 'Baleni persiyapan awal NawakAi',
    useNow: 'Gunakake saiki',
    newProject: 'Proyek Anyar',
  },
  ja: {
    ...BASE_EN,
    drawerCreateSection: 'クリエイト',
    navHome: 'ホーム',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navImages: '画像',
    navVideos: '動画',
    navAudio: 'オーディオ',
    navSkills: 'スキル',
    navTasks: 'タスク・エージェント',
    navLibrary: 'ライブラリ',
    navHistory: '履歴',
    navSettings: '設定',
    navAbout: 'NawakAiについて',
    profileLabel: 'プロフィール',
    newChat: '新しいチャット',
    newButton: '新規',
    searchChats: 'チャット履歴を検索...',
    greetingMorning: 'おはようございます',
    greetingAfternoon: 'こんにちは',
    greetingEvening: 'こんばんは',
    greetingAsk: 'お手伝いできることはありますか？',
    composerPlaceholder: '目標を入力するか、何でも質問してください...',
    studioPlaceholder: '今日は何を作成しますか？',
    voicePlaceholder: 'NawakVoiceへのコマンドを入力...',
    voiceGreeting: 'こんにちは。何かお手伝いできますか？',
    voiceListening: '音声を聞き取っています...',
    voiceThinking: 'NawakAiが回答を準備しています...',
    voiceSpeaking: 'NawakAiが話しています',
    voiceMicDenied: 'マイクの許可が必要です — タップして再試行してください。',
    voiceTapHint: 'オーブまたはマイクをタップして話し始めてください',
    voiceReady: '待機中',
    sendLabel: '送信',
    historySubtitle: 'チャット、NawakVoice、タスク履歴の一覧',
    selectItems: '選択',
    selectAll: 'すべて選択',
    clearSelection: '選択解除',
    deleteSelected: '選択を削除',
    deleteConfirmTitle: '選択した履歴を削除',
    cancel: 'キャンセル',
    deleteAction: '削除',
    settingsTitle: '設定',
    languageTitle: 'スマート言語と表示',
    languageSubtitle: 'アプリの表示言語と音声認識を選択（最大10言語）',
    smartLanguageTitle: 'スマート言語',
    smartLanguageDesc: 'デバイスの言語設定に合わせて自動的に応答言語を調整します。',
    availableLanguagesLabel: '利用可能な言語',
    feedbackSectionTitle: 'フィードバック',
    reportBugTitle: 'バグを報告',
    reportBugSubtitle: '不具合の詳細を送信して改善に役立てます',
    sendFeedbackTitle: 'フィードバックを送信',
    sendFeedbackSubtitle: '機能リクエストや使いやすさの改善案を共有',
    onboardingReplayTitle: 'オンボーディングガイド',
    onboardingReplaySubtitle: 'NawakAiの初期セットアップをもう一度開く',
    activeLabel: '有効',
    inactiveLabel: 'オフ',
    useNow: '今すぐ使う',
    attachPhoto: '写真',
    attachCamera: 'カメラ',
    attachFile: 'ファイル',
    attachLibrary: 'ライブラリ',
    newProject: '新規プロジェクト',
    checkUpdate: 'アップデートを確認',
    checkingUpdate: '確認中...',
    upToDateLabel: '最新',
    allLabel: 'すべて',
  },
  ko: {
    ...BASE_EN,
    drawerCreateSection: '창작',
    navHome: '홈',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navImages: '이미지',
    navVideos: '동영상',
    navAudio: '오디오',
    navSkills: '스킬',
    navTasks: '작업 및 에이전트',
    navLibrary: '라이브러리',
    navHistory: '기록',
    navSettings: '설정',
    navAbout: 'NawakAi 정보',
    profileLabel: '프로필',
    newChat: '새 채팅',
    newButton: '새로 만들기',
    searchChats: '대화 기록 검색...',
    greetingMorning: '좋은 아침입니다',
    greetingAfternoon: '좋은 오후입니다',
    greetingEvening: '좋은 저녁입니다',
    greetingAsk: '무엇을 도와드릴까요?',
    composerPlaceholder: '목표를 입력하거나 무엇이든 물어보세요...',
    studioPlaceholder: '오늘 무엇을 만들어 볼까요?',
    voiceGreeting: '안녕하세요, 무엇을 도와드릴까요?',
    voiceListening: '음성을 듣고 있습니다...',
    voiceThinking: 'NawakAi가 답변을 준비 중입니다...',
    voiceSpeaking: 'NawakAi가 말하는 중입니다',
    voiceMicDenied: '마이크 권한이 필요합니다 — 탭하여 다시 시도하세요.',
    voiceTapHint: '오브 또는 마이크 버튼을 탭하여 말하세요',
    voiceReady: '준비',
    sendLabel: '전송',
    historySubtitle: '채팅, NawakVoice 및 작업 활동 기록',
    selectItems: '선택',
    selectAll: '전체 선택',
    clearSelection: '선택 해제',
    deleteSelected: '선택 항목 삭제',
    deleteConfirmTitle: '선택한 기록 삭제',
    cancel: '취소',
    deleteAction: '삭제',
    settingsTitle: '설정',
    languageTitle: '스마트 언어 및 지역',
    languageSubtitle: '앱 인터페이스 및 음성 인식 언어를 선택하세요 (최대 10개)',
    smartLanguageTitle: '스마트 언어',
    smartLanguageDesc: '기기 언어를 자동으로 감지하여 대화 응답을 맞춥니다.',
    availableLanguagesLabel: '사용 가능한 언어',
    feedbackSectionTitle: '피드백',
    reportBugTitle: '버그 신고',
    reportBugSubtitle: '문제를 빠르게 해결할 수 있도록 세부 정보를 보내주세요',
    sendFeedbackTitle: '의견 보내기',
    sendFeedbackSubtitle: '새로운 기능 제안과 사용 경험 의견을 공유하세요',
    onboardingReplayTitle: '온보딩 가이드',
    onboardingReplaySubtitle: 'NawakAi 초기 맞춤 설정을 다시 실행합니다',
    activeLabel: '활성',
    useNow: '지금 사용',
    attachPhoto: '사진',
    attachCamera: '카메라',
    attachFile: '파일',
    attachLibrary: '라이브러리',
    newProject: '새 프로젝트',
    checkUpdate: '업데이트 확인',
    checkingUpdate: '확인 중...',
    allLabel: '전체',
  },
  zh: {
    ...BASE_EN,
    drawerCreateSection: '创作',
    navHome: '主页',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navImages: '图像',
    navVideos: '视频',
    navAudio: '音频',
    navSkills: '技能',
    navTasks: '任务与智能体',
    navLibrary: '资料库',
    navHistory: '历史记录',
    navSettings: '设置',
    navAbout: '关于 NawakAi',
    profileLabel: '个人资料',
    newChat: '新建对话',
    newButton: '新建',
    searchChats: '搜索对话历史...',
    greetingMorning: '早上好',
    greetingAfternoon: '下午好',
    greetingEvening: '晚上好',
    greetingAsk: '有什么可以帮您的？',
    composerPlaceholder: '输入您的目标或随便问点什么...',
    studioPlaceholder: '今天想构建什么？',
    voiceGreeting: '你好，Nawak 有什么可以帮您？',
    voiceListening: '正在聆听您的声音...',
    voiceThinking: 'NawakAi 正在生成回复...',
    voiceSpeaking: 'NawakAi 正在语音播报',
    voiceMicDenied: '需要麦克风权限 — 点击重试。',
    voiceTapHint: '点击光球或麦克风按钮开始说话',
    voiceReady: '就绪',
    sendLabel: '发送',
    historySubtitle: '您的对话、语音和任务活动历史记录',
    selectItems: '选择',
    selectAll: '全选',
    clearSelection: '取消选择',
    deleteSelected: '删除所选',
    deleteConfirmTitle: '删除所选历史记录',
    cancel: '取消',
    deleteAction: '删除',
    settingsTitle: '设置',
    languageTitle: '智能语言与地区',
    languageSubtitle: '选择界面语言和语音识别语言（最多10种）',
    smartLanguageTitle: '智能语言',
    smartLanguageDesc: '自动识别设备语言并调整对话回复风格。',
    availableLanguagesLabel: '可用语言列表',
    feedbackSectionTitle: '反馈',
    reportBugTitle: '报告问题',
    reportBugSubtitle: '提交错误详情以便我们快速排查修复',
    sendFeedbackTitle: '发送反馈',
    sendFeedbackSubtitle: '分享功能建议与体验改进意见',
    onboardingReplayTitle: '引导教程',
    onboardingReplaySubtitle: '重新运行 NawakAi 初始化设置向导',
    activeLabel: '已启用',
    useNow: '立即使用',
    attachPhoto: '图片',
    attachCamera: '相机',
    attachFile: '文件',
    attachLibrary: '资料库',
    newProject: '新建项目',
    checkUpdate: '检查更新',
    checkingUpdate: '检查中...',
    allLabel: '全部',
  },
  ar: {
    ...BASE_EN,
    drawerCreateSection: 'إبداع',
    navHome: 'الرئيسية',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navImages: 'الصور',
    navVideos: 'الفيديو',
    navAudio: 'الصوت',
    navSkills: 'المهارات',
    navTasks: 'المهام والوكلاء',
    navLibrary: 'المكتبة',
    navHistory: 'السجل',
    navSettings: 'الإعدادات',
    navAbout: 'حول NawakAi',
    profileLabel: 'الملف الشخصي',
    newChat: 'محادثة جديدة',
    newButton: 'جديد',
    searchChats: 'ابحث في سجل المحادثات...',
    greetingMorning: 'صباح الخير',
    greetingAfternoon: 'مساء الخير',
    greetingEvening: 'طاب مساؤك',
    greetingAsk: 'كيف يمكنني مساعدتك اليوم؟',
    composerPlaceholder: 'اكتب هدفك أو اسأل أي شيء...',
    studioPlaceholder: 'ماذا تود أن تبني اليوم؟',
    voiceGreeting: 'مرحباً، كيف يمكن لـ Nawak مساعدتك اليوم؟',
    voiceListening: 'جاري الاستماع إليك...',
    voiceThinking: 'NawakAi يقوم بإعداد الرد...',
    voiceSpeaking: 'NawakAi يتحدث الآن',
    voiceMicDenied: 'إذن الميكروفون مطلوب — انقر للمحاولة مرة أخرى.',
    voiceTapHint: 'انقر على الكرة أو زر الميكروفون للبدء بالتحدث',
    voiceReady: 'جاهز',
    sendLabel: 'إرسال',
    historySubtitle: 'سجل المحادثات و NawakVoice وأنشطة مساحة العمل',
    selectItems: 'تحديد',
    selectAll: 'تحديد الكل',
    clearSelection: 'إلغاء التحديد',
    deleteSelected: 'حذف المحدد',
    deleteConfirmTitle: 'حذف السجل المحدد',
    cancel: 'إلغاء',
    deleteAction: 'حذف',
    settingsTitle: 'الإعدادات',
    languageTitle: 'اللغة الذكية والعرض',
    languageSubtitle: 'اختر لغة الواجهة والتعرف على الصوت (حتى 10 خيارات)',
    smartLanguageTitle: 'اللغة الذكية',
    smartLanguageDesc: 'يتعرف تلقائياً على لغة جهازك ويكيف الردود الصوتية والنصية.',
    availableLanguagesLabel: 'اللغات المتاحة',
    feedbackSectionTitle: 'الملاحظات',
    reportBugTitle: 'الإبلاغ عن خطأ',
    reportBugSubtitle: 'أرسل تفاصيل المشكلة ليتم إصلاحها بسرعة',
    sendFeedbackTitle: 'إرسال ملاحظات',
    sendFeedbackSubtitle: 'شاركنا أفكارك واقتراحاتك لتحسين التطبيق',
    onboardingReplayTitle: 'دليل البدء',
    onboardingReplaySubtitle: 'إعادة تشغيل إعداد التخصيص الأولي لـ NawakAi',
    activeLabel: 'نشط',
    useNow: 'استخدم الآن',
    attachPhoto: 'صورة',
    attachCamera: 'كاميرا',
    attachFile: 'ملف',
    attachLibrary: 'المكتبة',
    newProject: 'مشروع جديد',
    checkUpdate: 'التحقق من التحديثات',
    checkingUpdate: 'جارٍ الفحص...',
    allLabel: 'الكل',
  },
  es: {
    ...BASE_EN,
    drawerCreateSection: 'Crear',
    navHome: 'Inicio',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navImages: 'Imágenes',
    navVideos: 'Videos',
    navAudio: 'Audio',
    navSkills: 'Habilidades',
    navTasks: 'Tareas y Agentes',
    navLibrary: 'Biblioteca',
    navHistory: 'Historial',
    navSettings: 'Ajustes',
    navAbout: 'Acerca de NawakAi',
    profileLabel: 'Perfil',
    newChat: 'Nuevo chat',
    newButton: 'Nuevo',
    searchChats: 'Buscar conversaciones...',
    greetingMorning: 'Buenos días',
    greetingAfternoon: 'Buenas tardes',
    greetingEvening: 'Buenas noches',
    greetingAsk: '¿En qué te puedo ayudar hoy?',
    composerPlaceholder: 'Describe tu objetivo o pregunta lo que quieras...',
    studioPlaceholder: '¿Qué te gustaría construir hoy?',
    voiceGreeting: 'Hola, ¿en qué puede ayudarte Nawak hoy?',
    voiceListening: 'Escuchando tu voz...',
    voiceThinking: 'NawakAi está preparando una respuesta...',
    voiceSpeaking: 'NawakAi está hablando',
    voiceMicDenied: 'Se requiere permiso de micrófono — toca para reintentar.',
    voiceTapHint: 'Toca el orbe o el micrófono para empezar a hablar',
    voiceReady: 'Listo',
    sendLabel: 'Enviar',
    historySubtitle: 'Tu historial de chats, NawakVoice y actividad de tareas',
    selectItems: 'Seleccionar',
    selectAll: 'Seleccionar todo',
    clearSelection: 'Limpiar selección',
    deleteSelected: 'Eliminar selección',
    deleteConfirmTitle: 'Eliminar historial seleccionado',
    cancel: 'Cancelar',
    deleteAction: 'Eliminar',
    settingsTitle: 'Ajustes',
    languageTitle: 'Idioma Inteligente y Región',
    languageSubtitle: 'Elige el idioma de la interfaz y reconocimiento de voz (hasta 10)',
    smartLanguageTitle: 'Idioma Inteligente',
    smartLanguageDesc: 'Detecta automáticamente el idioma del dispositivo y adapta las respuestas.',
    availableLanguagesLabel: 'Idiomas disponibles',
    feedbackSectionTitle: 'COMENTARIOS',
    reportBugTitle: 'Informar de un error',
    reportBugSubtitle: 'Envía los detalles del fallo para investigarlo rápido',
    sendFeedbackTitle: 'Enviar comentarios',
    sendFeedbackSubtitle: 'Comparte ideas y mejoras de experiencia',
    onboardingReplayTitle: 'Guía de bienvenida',
    onboardingReplaySubtitle: 'Volver a ejecutar la configuración inicial de NawakAi',
    activeLabel: 'Activo',
    useNow: 'Usar ahora',
    attachPhoto: 'Foto',
    attachCamera: 'Cámara',
    attachFile: 'Archivo',
    attachLibrary: 'Biblioteca',
    newProject: 'Nuevo Proyecto',
    checkUpdate: 'Buscar actualizaciones',
    checkingUpdate: 'Buscando...',
    allLabel: 'Todos',
  },
};
