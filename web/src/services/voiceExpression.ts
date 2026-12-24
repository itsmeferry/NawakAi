import type { VoiceThinkingLevel } from '../types/nawakai';

export type VoiceIntentIcon =
  | 'ide' | 'tanya' | 'riset' | 'musik' | 'cuaca'
  | 'kode' | 'gambar' | 'dokumen' | 'cerita' | 'hitung';

export type VoiceEyeExpression =
  | 'proud' | 'blissful' | 'curious' | 'deepThinking' | 'happy'
  | 'surprised' | 'focused' | 'cozy' | 'aha' | 'excited' | 'shy';

const INTENT_RULES: Array<{ icon: VoiceIntentIcon; pattern: RegExp; expression: VoiceEyeExpression }> = [
  { icon: 'musik', pattern: /\b(musik|lagu|nyanyi|playlist|dengarkan)\b/i, expression: 'blissful' },
  { icon: 'cuaca', pattern: /\b(cuaca|hujan|panas|mendung|suhu|ramalan)\b/i, expression: 'cozy' },
  { icon: 'kode', pattern: /\b(kode|coding|program|aplikasi|website|bug|studio|bangun|buat app)\b/i, expression: 'focused' },
  { icon: 'gambar', pattern: /\b(gambar|foto|ilustrasi|poster|desain|visual)\b/i, expression: 'excited' },
  { icon: 'dokumen', pattern: /\b(dokumen|pdf|ringkas|ringkasan|file|laporan|surat)\b/i, expression: 'deepThinking' },
  { icon: 'riset', pattern: /\b(riset|cari|carikan|berita|info|informasi|sumber|referensi|terbaru)\b/i, expression: 'focused' },
  { icon: 'hitung', pattern: /\b(hitung|berapa|kalkulator|tambah|kurang|kali|bagi|persen)\b/i, expression: 'focused' },
  { icon: 'cerita', pattern: /\b(cerita|dongeng|kisah|cinta|puisi|syair)\b/i, expression: 'shy' },
  { icon: 'ide', pattern: /\b(ide|rencana|gagasan|brainstorm|saran|usul)\b/i, expression: 'aha' },
  { icon: 'tanya', pattern: /\b(kenapa|mengapa|bagaimana|apa|siapa|kapan|dimana|di mana)\b|\?/i, expression: 'curious' },
];

export function detectVoiceIntent(prompt: string): { icon: VoiceIntentIcon; expression: VoiceEyeExpression } {
  const text = prompt.trim();
  for (const rule of INTENT_RULES) {
    if (rule.pattern.test(text)) return { icon: rule.icon, expression: rule.expression };
  }
  return { icon: 'tanya', expression: 'curious' };
}

export interface ThinkingStep {
  label: string;
  icon: VoiceIntentIcon | 'gear' | 'tanya';
  expression: VoiceEyeExpression;
  holdMs: number;
}

/** Rantai berpikir per Thinking Level: makin tinggi, makin banyak tahap + ekspresi. */
export function thinkingChain(
  level: VoiceThinkingLevel | undefined,
  intent: { icon: VoiceIntentIcon; expression: VoiceEyeExpression }
): ThinkingStep[] {
  switch (level) {
    case 'high':
      return [
        { label: 'Memahami perintah…', icon: intent.icon, expression: 'deepThinking', holdMs: 900 },
        { label: 'Menimbang pilihan…', icon: 'tanya', expression: 'focused', holdMs: 900 },
        { label: 'Menyusun jawaban…', icon: 'gear', expression: intent.expression, holdMs: 800 },
        { label: 'Aha, ketemu!', icon: 'ide', expression: 'aha', holdMs: 550 },
      ];
    case 'medium':
      return [
        { label: 'Memikirkan…', icon: intent.icon, expression: 'deepThinking', holdMs: 800 },
        { label: 'Aha, ketemu!', icon: 'ide', expression: 'aha', holdMs: 500 },
      ];
    case 'low':
      return [{ label: 'Memikirkan…', icon: intent.icon, expression: 'curious', holdMs: 650 }];
    default:
      return [{ label: 'Sebentar…', icon: intent.icon, expression: 'proud', holdMs: 350 }];
  }
}

export function voiceGreeting(nickname: string, date = new Date()): { headline: string; sub: string } {
  const hour = date.getHours();
  const part = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam';
  const name = nickname.trim() || 'Ferry';
  const variants = [
    'Mau ngobrol apa hari ini?',
    'Ada yang bisa kubantu?',
    'Ceritakan saja, aku mendengarkan.',
    'Mau mulai dari mana?',
  ];
  const sub = variants[date.getDate() % variants.length];
  return { headline: `${part}, ${name}.`, sub };
}

/** Potong subtitle jadi chunk pendek bergantian (maks ~7 kata), hormati tanda baca. */
export function chunkSubtitle(text: string, maxWords = 7): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [];
  const chunks: string[] = []; let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= maxWords || (/[.!?…]$/.test(w) && cur.length >= 3)) {
      chunks.push(cur.join(' ')); cur = [];
    }
  }
  if (cur.length) {
    if (chunks.length && cur.length <= 2) chunks[chunks.length - 1] += ' ' + cur.join(' ');
    else chunks.push(cur.join(' '));
  }
  return chunks;
}
