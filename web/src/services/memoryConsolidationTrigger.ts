// Fase 2 trigger app untuk konsolidasi memory opt-in.
//
// Privasi: yang dikirim ke server BUKAN seluruh riwayat chat. Hanya pesan
// user yang cocok pola eksplisit ekstraksi server (ingat/nama/suka/selalu)
// yang dikirim, maks 50 terakhir. Server tetap mengecek consent opt-in
// sebelum membaca/menulis apa pun, dan dueOnly membatasi 1x/24 jam.

export const MEMORY_CONSOLIDATION_INTERVAL_MS = 24 * 60 * 60 * 1000;

export interface MemoryEpisode {
  role: 'user';
  content: string;
}

const EXPLICIT_PATTERNS: RegExp[] = [
  /(?:ingat(?:kan)?(?:\s+bahwa)?|catat(?:\s+bahwa)?)\s*[:,-]?\s*.+/i,
  /nama(?:ku| saya)?\s+(?:adalah\s+)?.+/i,
  /saya\s+(?:tidak\s+|nggak\s+)?(?:suka|senang|gemar)\s+.+/i,
  /(?:selalu|biasanya)\s+.*\b(?:jawab|gunakan|pakai|buat|tulis|format)\b/i,
];

export function isExplicitMemoryEpisode(content: string): boolean {
  const text = content.trim();
  if (!text) return false;
  return EXPLICIT_PATTERNS.some((pattern) => pattern.test(text));
}

export function collectExplicitMemoryEpisodes(
  conversations: Array<{ messages: Array<{ role: string; content: string }> }>,
  limit = 50
): MemoryEpisode[] {
  const episodes: MemoryEpisode[] = [];
  const seen = new Set<string>();
  for (const conversation of conversations) {
    for (const message of conversation.messages) {
      if (message.role !== 'user') continue;
      const content = message.content.trim().slice(0, 600);
      if (!isExplicitMemoryEpisode(content)) continue;
      const key = content.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      episodes.push({ role: 'user', content });
    }
  }
  return episodes.slice(-limit);
}

export function memoryConsolidationStorageKey(userId: string): string {
  return `nawakai_memory_consolidated_at_${userId}`;
}

export function isMemoryConsolidationDue(
  lastAttemptAt: string | null | undefined,
  now = Date.now()
): boolean {
  if (!lastAttemptAt) return true;
  const last = Date.parse(lastAttemptAt);
  if (!Number.isFinite(last)) return true;
  return now - last >= MEMORY_CONSOLIDATION_INTERVAL_MS;
}
