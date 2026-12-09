import type { LanguageCode } from '../types/nawakai';

export function resolveLanguage(code: LanguageCode): 'id' | 'en' {
  if (code === 'id' || code === 'en') return code;
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('id')) {
    return 'id';
  }
  return 'id';
}

export const COPY = {
  id: {
    navHome: 'Beranda',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navVoice: 'NawakVoice',
    newChat: 'Obrolan baru',
    searchChats: 'Cari riwayat obrolan...',
    greetingMorning: 'Selamat pagi',
    greetingAfternoon: 'Selamat siang',
    greetingEvening: 'Selamat malam',
    previewTag: 'Preview mode · Simulasi lokal',
    composerPlaceholder: 'Tulis tujuan Anda atau pilih aksi cepat...',
    voiceGreeting: 'Halo, ada yang bisa Nawak bantu?',
    demoBuildBanner: 'Demo build — bukan APK asli',
  },
  en: {
    navHome: 'Home',
    navNgobrol: 'Ngobrol',
    navStudio: 'Studio',
    navVoice: 'NawakVoice',
    newChat: 'New chat',
    searchChats: 'Search conversations...',
    greetingMorning: 'Good morning',
    greetingAfternoon: 'Good afternoon',
    greetingEvening: 'Good evening',
    previewTag: 'Preview mode · Local simulation',
    composerPlaceholder: 'Describe your goal or pick a quick action...',
    voiceGreeting: 'Hello, how can Nawak help today?',
    demoBuildBanner: 'Demo build — not a real APK',
  },
} as const;
