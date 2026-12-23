/**
 * Smart Nawak Agent · Labs (settings.personalIntelligence).
 *
 * Efek nyata saat ON:
 * 1. Blok personalisasi (nickname, bahasa aplikasi, zona waktu perangkat,
 *    gaya respons dari routingStrategy) masuk ke system prompt.
 * 2. Histori percakapan yang dikirim lebih penuh (14 turn vs 4).
 * 3. Routing lebih peka: prompt ambigu/kompleks naik ke Mode Berpikir
 *    lebih mudah (lihat hasThinkingCues di intentRouter).
 * 4. Memori pribadi BOLEH dipakai — tetapi hanya bila toggle opt-in
 *    memori (memoryOptIn) juga menyala. Smart sendiri tidak pernah
 *    membaca memori; consent server tetap diperiksa ulang.
 *
 * Saat OFF: perilaku polos cepat — tanpa blok personalisasi, histori
 * minimal, routing standar, dan memori tidak dipakai.
 */

export interface PersonalizationInput {
  enabled?: boolean;
  nickname?: string;
  language?: string;
  timezone?: string;
  routingStrategy?: string;
  focusAreas?: string[];
}

export function deviceTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

export function buildPersonalizationContext(input: PersonalizationInput): string {
  if (!input.enabled) return '';
  const lines: string[] = [];
  const nickname = input.nickname?.trim();
  if (nickname) lines.push(`- Nama panggilan pengguna: ${nickname}. Sapa seperlunya, jangan berlebihan.`);
  if (input.language) {
    lines.push(`- Bahasa aplikasi pengguna: ${input.language}. Balas dalam bahasa pesan pengguna; bila ragu, pakai bahasa aplikasi.`);
  }
  const tz = input.timezone?.trim() || deviceTimezone();
  if (tz) lines.push(`- Zona waktu pengguna: ${tz}. Pakai ini untuk jam/tanggal relatif (hari ini, besok, nanti malam).`);
  if (input.routingStrategy === 'quality') {
    lines.push('- Gaya respons pilihan pengguna: utamakan kualitas dan kelengkapan.');
  } else if (input.routingStrategy === 'fast') {
    lines.push('- Gaya respons pilihan pengguna: utamakan ringkas dan cepat.');
  }
  const focus = (input.focusAreas ?? []).map((f) => f.trim()).filter(Boolean).slice(0, 6);
  if (focus.length > 0) lines.push(`- Bidang fokus pengguna: ${focus.join(', ')}.`);
  if (lines.length === 0) return '';
  return `\n\n[Personalisasi Smart Nawak Agent]\n${lines.join('\n')}`;
}

/** Histori yang dikirim ke model: penuh saat Smart ON, minimal saat OFF. */
export function smartHistoryLimit(enabled?: boolean): number {
  return enabled ? 14 : 4;
}

export function applySmartHistoryWindow<T>(history: T[] | undefined, enabled?: boolean): T[] {
  return (history ?? []).slice(-smartHistoryLimit(enabled));
}

/**
 * Memori pribadi hanya bila Smart tidak dimatikan *dan* opt-in memori ON
 * (default Smart menyala; pemanggil lama tanpa flag tetap dihormati).
 * Smart saja tidak cukup; opt-in tidak dipakai saat Smart OFF eksplisit.
 */
export function smartMemoryEnabled(smartAgent?: boolean, memoryOptIn?: boolean): boolean {
  return smartAgent !== false && Boolean(memoryOptIn);
}

const AMBIGUOUS_COMPLEX_PATTERNS = [
  /\b(menurutmu|menurut kamu|gimana kalau|bagaimana kalau|kalau begitu|lanjutkan|yang tadi|seperti tadi|terus gimana|terus bagaimana)\b/i,
  /\b(kenapa bisa|mengapa bisa|apa penyebabnya|dampaknya apa|pengaruhnya apa)\b/i,
];

/** Prompt ambigu/kompleks yang layak naik Mode Berpikir saat Smart ON. */
export function isAmbiguousComplexPrompt(prompt: string): boolean {
  const clean = prompt.trim();
  if (!clean) return false;
  if (AMBIGUOUS_COMPLEX_PATTERNS.some((re) => re.test(clean))) return true;
  const questionMarks = (clean.match(/\?/g) ?? []).length;
  const words = clean.split(/\s+/).filter(Boolean).length;
  if (questionMarks >= 2 && words >= 8) return true;
  if (words >= 28 && /\b(dan|serta|sekaligus|juga)\b/i.test(clean)) return true;
  return false;
}

export const SMART_AGENT_SUBTEXT =
  'Personalisasi jawaban (nama, bahasa, zona waktu), konteks percakapan lebih penuh, dan analisis lebih dalam untuk pertanyaan rumit. Memori pribadi tetap hanya dipakai bila opt-in memori di Pengaturan juga menyala.';
