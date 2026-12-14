import crypto from 'node:crypto';

export interface MemoryRecord {
  id: string;
  userId: string;
  content: string;
  category: 'preference' | 'project' | 'fact' | 'workflow';
  tokens: Map<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryPublicItem {
  id: string;
  content: string;
  category: MemoryRecord['category'];
  createdAt: string;
  updatedAt: string;
  score?: number;
}

// Strict opt-in: disabled by default for every user
const memoryConsent = new Map<string, boolean>();
const memoryRecords = new Map<string, MemoryRecord[]>();

function tokenize(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  for (const w of words) {
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return counts;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const [k, v] of a.entries()) {
    magA += v * v;
    const bv = b.get(k);
    if (bv) dot += v * bv;
  }
  for (const v of b.values()) magB += v * v;
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export function isMemoryEnabled(userId: string): boolean {
  return memoryConsent.get(userId) === true;
}

export function setMemoryConsent(userId: string, enabled: boolean): { enabled: boolean } {
  memoryConsent.set(userId, enabled);
  return { enabled };
}

export function listMemories(userId: string): MemoryPublicItem[] {
  return (memoryRecords.get(userId) ?? []).map((r) => ({
    id: r.id,
    content: r.content,
    category: r.category,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));
}

export function addMemory(params: {
  userId: string;
  content: string;
  category?: MemoryRecord['category'];
}): { ok: boolean; error?: string; item?: MemoryPublicItem } {
  if (!isMemoryEnabled(params.userId)) {
    return { ok: false, error: 'Memory jangka panjang belum diaktifkan (opt-in).' };
  }
  const clean = params.content.trim().slice(0, 600);
  if (!clean) return { ok: false, error: 'Isi memory tidak boleh kosong.' };
  const now = new Date().toISOString();
  const record: MemoryRecord = {
    id: `mem_${crypto.randomUUID().slice(0, 8)}`,
    userId: params.userId,
    content: clean,
    category: params.category || 'preference',
    tokens: tokenize(clean),
    createdAt: now,
    updatedAt: now,
  };
  const list = memoryRecords.get(params.userId) ?? [];
  list.unshift(record);
  if (list.length > 200) list.length = 200;
  memoryRecords.set(params.userId, list);
  return {
    ok: true,
    item: {
      id: record.id,
      content: record.content,
      category: record.category,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    },
  };
}

export function updateMemory(
  userId: string,
  id: string,
  content: string
): MemoryPublicItem | null {
  const list = memoryRecords.get(userId) ?? [];
  const target = list.find((r) => r.id === id);
  if (!target) return null;
  target.content = content.trim().slice(0, 600);
  target.tokens = tokenize(target.content);
  target.updatedAt = new Date().toISOString();
  return {
    id: target.id,
    content: target.content,
    category: target.category,
    createdAt: target.createdAt,
    updatedAt: target.updatedAt,
  };
}

export function deleteMemory(userId: string, id: string): boolean {
  const list = memoryRecords.get(userId) ?? [];
  const next = list.filter((r) => r.id !== id);
  if (next.length === list.length) return false;
  memoryRecords.set(userId, next);
  return true;
}

export function clearAllMemories(userId: string): void {
  memoryRecords.delete(userId);
}

export function retrieveOptInMemories(
  userId: string,
  query: string,
  topK = 4
): MemoryPublicItem[] {
  // Immediately stops returning anything when opt-in is disabled
  if (!isMemoryEnabled(userId)) return [];
  const list = memoryRecords.get(userId) ?? [];
  if (list.length === 0) return [];
  const qTokens = tokenize(query);
  return list
    .map((r) => ({
      id: r.id,
      content: r.content,
      category: r.category,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      score: Number(cosineSimilarity(qTokens, r.tokens).toFixed(4)),
    }))
    .filter((r) => (r.score ?? 0) > 0)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, topK);
}
