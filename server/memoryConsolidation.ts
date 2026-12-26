// Memory consolidation (Fase 1): episodik / semantik / prosedural.
// Pure functions — no I/O. Dipanggil endpoint opt-in; tidak pernah jalan
// untuk user yang belum consent, dan hasil tetap bisa dilihat/dihapus user.

export type MemoryKind = 'episodic' | 'semantic' | 'procedural';

export interface ConsolidatableMemory {
  id: string;
  content: string;
  category: 'preference' | 'project' | 'fact' | 'workflow';
  kind?: MemoryKind;
  confidence?: number; // 0..1
  sourceCount?: number;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string | null;
}

export interface ConsolidationReport {
  kept: ConsolidatableMemory[];
  removedIds: string[];
  merged: number;
  expired: number;
  conflictsResolved: number;
}

const DAY = 86_400_000;
export const EXPIRY_DAYS: Record<MemoryKind, number | null> = {
  episodic: 90,
  semantic: null, // fakta/preferensi tidak kedaluwarsa otomatis
  procedural: 180,
};

export function classifyKind(m: Pick<ConsolidatableMemory, 'category' | 'content' | 'kind'>): MemoryKind {
  if (m.kind) return m.kind;
  if (m.category === 'workflow') return 'procedural';
  if (m.category === 'fact' || m.category === 'preference') return 'semantic';
  return /\b(kemarin|tadi|minggu lalu|bulan lalu|pernah|kejadian)\b/i.test(m.content)
    ? 'episodic'
    : 'semantic';
}

function tokens(text: string): Set<string> {
  return new Set(
    text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length >= 2)
  );
}

export function similarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  for (const t of ta) if (tb.has(t)) hit += 1;
  return hit / Math.max(ta.size, tb.size);
}

// Kunci subjek preferensi untuk deteksi konflik: "suka X" vs "tidak suka X".
function preferenceKey(content: string): { key: string; positive: boolean } | null {
  const m = content.toLowerCase().match(/(tidak\s+|nggak\s+|gak\s+)?(suka|senang|gemar|benci)\s+(.+)/);
  if (!m) return null;
  const object = m[3].replace(/[.!?]+$/, '').trim().split(/\s+/).slice(0, 4).join(' ');
  const negative = Boolean(m[1]) || m[2] === 'benci';
  return { key: object, positive: !negative };
}

export function consolidateMemories(
  items: ConsolidatableMemory[],
  now = new Date()
): ConsolidationReport {
  const removed = new Set<string>();
  let merged = 0;
  let expired = 0;
  let conflictsResolved = 0;

  const enriched = items.map((m) => {
    const kind = classifyKind(m);
    const days = EXPIRY_DAYS[kind];
    const expiresAt =
      m.expiresAt ??
      (days === null ? null : new Date(Date.parse(m.updatedAt) + days * DAY).toISOString());
    return {
      ...m,
      kind,
      confidence: Math.min(1, Math.max(0, m.confidence ?? 0.6)),
      sourceCount: m.sourceCount ?? 1,
      expiresAt,
    };
  });

  // 1) Expiry
  for (const m of enriched) {
    if (m.expiresAt && Date.parse(m.expiresAt) <= now.getTime()) {
      removed.add(m.id);
      expired += 1;
    }
  }

  // 2) Konflik preferensi: yang terbaru menang, yang lama dibuang.
  const byKey = new Map<string, typeof enriched>();
  for (const m of enriched) {
    if (removed.has(m.id)) continue;
    const pk = preferenceKey(m.content);
    if (!pk) continue;
    const list = byKey.get(pk.key) ?? [];
    list.push(m);
    byKey.set(pk.key, list);
  }
  for (const list of byKey.values()) {
    const positives = list.filter((m) => preferenceKey(m.content)?.positive);
    const negatives = list.filter((m) => !preferenceKey(m.content)?.positive);
    if (!positives.length || !negatives.length) continue;
    const newest = [...list].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
    for (const m of list) {
      if (m.id !== newest.id && preferenceKey(m.content)?.positive !== preferenceKey(newest.content)?.positive) {
        removed.add(m.id);
        conflictsResolved += 1;
      }
    }
    newest.confidence = Math.min(1, (newest.confidence ?? 0.6) + 0.1);
  }

  // 3) Dedupe nyaris identik: simpan terbaru, confidence & sourceCount naik.
  const alive = enriched
    .filter((m) => !removed.has(m.id))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const kept: typeof alive = [];
  for (const m of alive) {
    const twin = kept.find((k) => k.kind === m.kind && similarity(k.content, m.content) >= 0.85);
    if (twin) {
      twin.sourceCount = (twin.sourceCount ?? 1) + (m.sourceCount ?? 1);
      twin.confidence = Math.min(1, Math.max(twin.confidence ?? 0.6, m.confidence ?? 0.6) + 0.05);
      removed.add(m.id);
      merged += 1;
    } else {
      kept.push(m);
    }
  }

  return { kept, removedIds: [...removed], merged, expired, conflictsResolved };
}

export interface EpisodeInput {
  role: string;
  content: string;
  at?: string;
}

export interface ExtractedCandidate {
  content: string;
  category: ConsolidatableMemory['category'];
  kind: MemoryKind;
  confidence: number;
}

// Ekstraksi konservatif dari percakapan: hanya pola eksplisit user,
// bukan tebakan. Confidence tinggi hanya untuk "ingat bahwa…".
export function extractMemoryCandidates(episodes: EpisodeInput[]): ExtractedCandidate[] {
  const out: ExtractedCandidate[] = [];
  for (const ep of episodes.slice(-50)) {
    if (ep.role !== 'user') continue;
    const text = ep.content.trim().slice(0, 600);
    if (!text) continue;
    const remember = text.match(/(?:ingat(?:kan)?(?:\s+bahwa)?|catat(?:\s+bahwa)?)\s*[:,-]?\s*(.+)/i);
    if (remember?.[1]) {
      out.push({ content: remember[1].trim(), category: 'fact', kind: 'semantic', confidence: 0.95 });
      continue;
    }
    const name = text.match(/nama(?:ku| saya)?\s+(?:adalah\s+)?([A-Za-z][\w ]{1,30})/i);
    if (name?.[1]) {
      out.push({ content: `Nama pengguna: ${name[1].trim()}`, category: 'fact', kind: 'semantic', confidence: 0.9 });
    }
    const like = text.match(/saya\s+(tidak\s+|nggak\s+)?(suka|senang|gemar)\s+(.+)/i);
    if (like?.[3]) {
      out.push({
        content: `Pengguna ${like[1] ? 'tidak ' : ''}suka ${like[3].replace(/[.!?]+$/, '').trim()}`,
        category: 'preference',
        kind: 'semantic',
        confidence: 0.8,
      });
    }
    const always = text.match(/(?:selalu|biasanya)\s+(.+)/i);
    if (always?.[1] && /\b(jawab|gunakan|pakai|buat|tulis|format)\b/i.test(always[1])) {
      out.push({
        content: `Kebiasaan: selalu ${always[1].replace(/[.!?]+$/, '').trim()}`,
        category: 'workflow',
        kind: 'procedural',
        confidence: 0.75,
      });
    }
  }
  // Dedupe kandidat identik dalam satu batch.
  const seen = new Set<string>();
  return out.filter((c) => {
    const key = c.content.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
