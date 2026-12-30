import crypto from 'node:crypto';
import {
  dataStore,
  type DbMemoryItem,
  type MemoryCategory,
  type MemoryStorageMode,
} from './store.ts';
import {
  consolidateMemories,
  extractMemoryCandidates,
  similarity,
  type EpisodeInput,
} from './memoryConsolidation.ts';
import { rankMemories } from './memoryRanking.ts';
import { semanticMemoryScores } from './memoryEmbedding.ts';

export type { MemoryCategory, MemoryStorageMode };

export interface MemoryRecord {
  id: string;
  userId: string;
  content: string;
  category: MemoryCategory;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryPublicItem {
  id: string;
  content: string;
  category: MemoryCategory;
  createdAt: string;
  updatedAt: string;
  score?: number;
  kind?: string | null;
  confidence?: number | null;
  sourceCount?: number | null;
  expiresAt?: string | null;
}

// Strict opt-in long-term memory, persisted via dataStore (Supabase tables
// from migration 005 when configured, in-process fallback otherwise — the
// `storage` field in results says honestly which one served the call).
//
// Consent semantics:
// - Disabled by default for every user; nothing is stored or retrieved
//   until the user explicitly opts in.
// - Revoking consent immediately blocks listing and retrieval (including
//   orchestrator context injection) and rejects new items. Existing items
//   are KEPT, not deleted, so re-enabling restores them; they are removed
//   only by an explicit delete/clear, which stays available while consent
//   is off so a user can always erase retained items.

const MEMORY_CATEGORIES: MemoryCategory[] = ['preference', 'project', 'fact', 'workflow'];
const MAX_CONTENT_LENGTH = 600;
const MAX_LISTED_ITEMS = 200;

function toPublicItem(item: DbMemoryItem): MemoryPublicItem {
  return {
    id: item.id,
    content: item.content,
    category: item.category,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    kind: item.kind ?? null,
    confidence: item.confidence ?? null,
    sourceCount: item.source_count ?? null,
    expiresAt: item.expires_at ?? null,
  };
}

function sanitizeCategory(category: unknown): MemoryCategory {
  return MEMORY_CATEGORIES.includes(category as MemoryCategory)
    ? (category as MemoryCategory)
    : 'preference';
}

export async function isMemoryEnabled(userId: string): Promise<boolean> {
  const { value } = await dataStore.getMemoryConsent(userId);
  return value?.enabled === true;
}

export async function setMemoryConsent(
  userId: string,
  enabled: boolean
): Promise<{ enabled: boolean; storage: MemoryStorageMode }> {
  const { value, storage } = await dataStore.setMemoryConsent(userId, enabled);
  return { enabled: value.enabled, storage };
}

// Probe which backend currently serves this user's memory without mutating
// anything. 'memory' means in-process only (Supabase unconfigured, or the
// consent table unreachable — e.g. migration 005 not applied yet).
export async function memoryStorageMode(userId: string): Promise<MemoryStorageMode> {
  const { storage } = await dataStore.getMemoryConsent(userId);
  return storage;
}

export interface MemorySnapshot {
  enabled: boolean;
  storage: MemoryStorageMode;
  items: MemoryPublicItem[];
}

// Consent + items in one pass for the GET endpoint. Items are empty while
// consent is off (retained items are never listed). `storage` is 'memory'
// if either read fell back, so durability is never overstated.
export async function getMemorySnapshot(userId: string): Promise<MemorySnapshot> {
  const consent = await dataStore.getMemoryConsent(userId);
  const enabled = consent.value?.enabled === true;
  if (!enabled) {
    return { enabled, storage: consent.storage, items: [] };
  }
  const listed = await dataStore.listMemoryItems(userId, MAX_LISTED_ITEMS);
  return {
    enabled,
    storage:
      consent.storage === 'supabase' && listed.storage === 'supabase' ? 'supabase' : 'memory',
    items: listed.value.map(toPublicItem),
  };
}

export async function listMemories(userId: string): Promise<MemoryPublicItem[]> {
  return (await getMemorySnapshot(userId)).items;
}

export async function addMemory(params: {
  userId: string;
  content: string;
  category?: MemoryCategory;
}): Promise<{
  ok: boolean;
  error?: string;
  item?: MemoryPublicItem;
  enabled: boolean;
  storage: MemoryStorageMode;
}> {
  const consent = await dataStore.getMemoryConsent(params.userId);
  const enabled = consent.value?.enabled === true;
  if (!enabled) {
    return {
      ok: false,
      error: 'Memory jangka panjang belum diaktifkan (opt-in).',
      enabled,
      storage: consent.storage,
    };
  }
  const clean = params.content.trim().slice(0, MAX_CONTENT_LENGTH);
  if (!clean) {
    return {
      ok: false,
      error: 'Isi memory tidak boleh kosong.',
      enabled,
      storage: consent.storage,
    };
  }
  const now = new Date().toISOString();
  const record: DbMemoryItem = {
    id: `mem_${crypto.randomUUID()}`,
    user_id: params.userId,
    content: clean,
    category: sanitizeCategory(params.category),
    created_at: now,
    updated_at: now,
  };
  const { value, storage } = await dataStore.upsertMemoryItem(record);
  return { ok: true, item: toPublicItem(value), enabled, storage };
}

// Editing a retained item is allowed regardless of consent state (it is the
// user's own data, scoped by userId); only add/list/retrieve are gated.
// Returns null when the item does not exist for this user or content is empty.
export async function updateMemory(
  userId: string,
  id: string,
  content: string
): Promise<{ item: MemoryPublicItem; storage: MemoryStorageMode } | null> {
  const clean = content.trim().slice(0, MAX_CONTENT_LENGTH);
  if (!clean) return null;
  const { value: items } = await dataStore.listMemoryItems(userId, MAX_LISTED_ITEMS);
  const existing = items.find((item) => item.id === id);
  if (!existing) return null;
  const { value, storage } = await dataStore.upsertMemoryItem({
    ...existing,
    content: clean,
    updated_at: new Date().toISOString(),
  });
  return { item: toPublicItem(value), storage };
}

// Deletion stays available while consent is off so retained items can
// always be erased without re-enabling memory first.
export async function deleteMemory(
  userId: string,
  id: string
): Promise<{ deleted: boolean; storage: MemoryStorageMode }> {
  const { value, storage } = await dataStore.deleteMemoryItem(userId, id);
  return { deleted: value, storage };
}

export async function clearAllMemories(
  userId: string
): Promise<{ cleared: number; storage: MemoryStorageMode }> {
  const { value, storage } = await dataStore.clearMemoryItems(userId);
  return { cleared: value, storage };
}

export async function retrieveOptInMemories(
  userId: string,
  query: string,
  topK = 4
): Promise<MemoryPublicItem[]> {
  // Immediately stops returning anything when opt-in is disabled.
  if (!(await isMemoryEnabled(userId))) return [];
  const { value: items } = await dataStore.listMemoryItems(userId, MAX_LISTED_ITEMS);
  if (items.length === 0) return [];
  const publicItems = items.map((item) => ({
    ...toPublicItem(item),
    category: item.category,
  }));
  // Embedding opsional (MEMORY_EMBEDDING_ENABLED=true). Null/gagal/timeout
  // berarti ranking lexical lama; retrieval tidak pernah gagal karenanya.
  const semantic = await semanticMemoryScores(query, publicItems).catch(() => null);
  const semanticScores = semantic
    ? new Map(publicItems.map((item, index) => [item.id, semantic[index] ?? 0]))
    : null;
  return rankMemories(publicItems, query, topK, new Date(), semanticScores).map(
    ({ item, score }) => ({ ...item, score })
  );
}

export interface OptInMemoryBlock {
  block: string;
  count: number;
  lessonCount?: number;
}

// Shared prompt-context builder for every chat surface (light fast_agent
// /chat/completions, /chat/stream for NawakVoice, and the orchestrator
// for Ngobrol/Studio): one BFF door, same rules everywhere.
// - `enabled` is the caller's per-request gate (client opt-in toggle);
//   consent is still re-checked inside retrieval, so a revoked user
//   never contributes context even if a client sends useMemory: true.
// - No authenticated user (guest/anon) -> no memory, ever. Hub traffic
//   never calls this builder, so personal memory stays out of the hub.
// - M3: relevant verified ('active') mistake lessons join the block so
//   the same mistake is not repeated; 'pending'/'rejected' lessons and
//   irrelevant ones never enter the answer context.
// - Retrieval failure degrades to an empty block; it must never fail chat.
// - At most topK memories + lessonTopK lessons and maxChars of item
//   text are injected; lessons get a reserved share of the budget so a
//   full memory list cannot crowd them out.
export async function buildOptInMemoryBlock(params: {
  userId?: string | null;
  query: string;
  enabled: boolean;
  topK?: number;
  maxChars?: number;
  surface?: 'ngobrol' | 'studio' | 'voice';
  lessonTopK?: number;
}): Promise<OptInMemoryBlock> {
  if (!params.enabled || !params.userId) return { block: '', count: 0 };
  try {
    const userId = params.userId;
    const [memories, lessons] = await Promise.all([
      retrieveOptInMemories(userId, params.query, params.topK ?? 3),
      // Dynamic import: memoryLessons already imports isMemoryEnabled
      // from here, a static import back would be a cycle.
      import('./memoryLessons.ts')
        .then((mod) =>
          mod.retrieveRelevantLessons(userId, params.query, {
            topK: params.lessonTopK ?? 2,
            surface: params.surface,
          })
        )
        .catch(() => []),
    ]);
    const maxChars = params.maxChars ?? 1200;
    const lessonBudget = Math.min(600, Math.floor(maxChars / 2));
    const lessonLines: string[] = [];
    let lessonUsed = 0;
    for (const lesson of lessons) {
      const text = `Konteks: ${lesson.context} Kesalahan sebelumnya: ${lesson.mistake} Seharusnya: ${lesson.shouldBe}`;
      const remaining = lessonBudget - lessonUsed;
      if (remaining <= 0) break;
      const clipped = text.slice(0, remaining);
      lessonLines.push(`- ${clipped}`);
      lessonUsed += clipped.length;
    }
    const memoryLines: string[] = [];
    let memoryUsed = 0;
    const memoryBudget = maxChars - lessonUsed;
    for (const memory of memories) {
      const remaining = memoryBudget - memoryUsed;
      if (remaining <= 0) break;
      const text = memory.content.slice(0, remaining);
      memoryLines.push(`- ${text}`);
      memoryUsed += text.length;
    }
    if (memoryLines.length === 0 && lessonLines.length === 0) {
      return { block: '', count: 0 };
    }
    const sections: string[] = [];
    if (memoryLines.length > 0) {
      sections.push(`Konteks preferensi pengguna opt-in:\n${memoryLines.join('\n')}`);
    }
    if (lessonLines.length > 0) {
      sections.push(
        `Pelajaran kesalahan terverifikasi (jangan ulangi kesalahan yang sama):\n${lessonLines.join('\n')}`
      );
    }
    return {
      block: `\n\n[${sections.join('\n')}]`,
      count: memoryLines.length + lessonLines.length,
      ...(lessonLines.length > 0 ? { lessonCount: lessonLines.length } : {}),
    };
  } catch {
    return { block: '', count: 0 };
  }
}

export const MEMORY_CONSOLIDATION_INTERVAL_MS = 24 * 60 * 60 * 1000;
const consolidationLocks = new Set<string>();

export interface ConsolidationOutcome {
  ok: boolean;
  enabled: boolean;
  storage: MemoryStorageMode;
  extracted: number;
  merged: number;
  expired: number;
  conflictsResolved: number;
  superseded: number;
  kept: number;
  skipped?: 'consent_off' | 'not_due' | 'in_progress';
  lastConsolidatedAt?: string | null;
  nextDueAt?: string | null;
}

// Fase 1+2: konsolidasi opt-in. Ekstrak kandidat eksplisit dari episode yang
// dikirim client (opsional), lalu dedupe/konflik/expiry atas seluruh item.
// Consent mati -> tidak ada yang dibaca/ditulis. Item hasil tetap tampil di
// GET /memory dan bisa dihapus user seperti biasa. `dueOnly` dipakai
// scheduler + trigger app agar maks 1x/24 jam per user; endpoint manual
// lama tetap force agar perilaku Fase 1 tidak berubah.
export async function consolidateUserMemories(params: {
  userId: string;
  episodes?: EpisodeInput[];
  dueOnly?: boolean;
  now?: Date;
}): Promise<ConsolidationOutcome> {
  const now = params.now ?? new Date();
  if (consolidationLocks.has(params.userId)) {
    const consent = await dataStore.getMemoryConsent(params.userId);
    return {
      ok: false,
      enabled: consent.value?.enabled === true,
      storage: consent.storage,
      extracted: 0, merged: 0, expired: 0, conflictsResolved: 0, superseded: 0, kept: 0,
      skipped: 'in_progress',
      lastConsolidatedAt: consent.value?.last_consolidated_at ?? null,
    };
  }
  consolidationLocks.add(params.userId);
  try {
    return await consolidateUserMemoriesLocked(params, now);
  } finally {
    consolidationLocks.delete(params.userId);
  }
}

async function consolidateUserMemoriesLocked(
  params: { userId: string; episodes?: EpisodeInput[]; dueOnly?: boolean },
  now: Date
): Promise<ConsolidationOutcome> {
  const consent = await dataStore.getMemoryConsent(params.userId);
  const enabled = consent.value?.enabled === true;
  if (!enabled) {
    return {
      ok: false, enabled, storage: consent.storage,
      extracted: 0, merged: 0, expired: 0, conflictsResolved: 0, superseded: 0, kept: 0,
      skipped: 'consent_off', lastConsolidatedAt: consent.value?.last_consolidated_at ?? null,
    };
  }
  const lastConsolidatedAt = consent.value?.last_consolidated_at ?? null;
  const lastMs = lastConsolidatedAt ? Date.parse(lastConsolidatedAt) : NaN;
  if (params.dueOnly && Number.isFinite(lastMs) && now.getTime() - lastMs < MEMORY_CONSOLIDATION_INTERVAL_MS) {
    return {
      ok: true, enabled, storage: consent.storage,
      extracted: 0, merged: 0, expired: 0, conflictsResolved: 0, superseded: 0, kept: 0,
      skipped: 'not_due',
      lastConsolidatedAt,
      nextDueAt: new Date(lastMs + MEMORY_CONSOLIDATION_INTERVAL_MS).toISOString(),
    };
  }
  let storage: MemoryStorageMode = consent.storage;
  let extracted = 0;
  let superseded = 0;
  const before = await dataStore.listMemoryItems(params.userId, MAX_LISTED_ITEMS);
  if (before.storage === 'memory') storage = 'memory';
  // M2: slot fakta tunggal dan koreksi pengguna menggantikan ingatan lama
  // yang bertentangan, bukan menumpuk di sampingnya.
  const SLOT_PREFIX: Record<string, string> = {
    nama: 'Nama pengguna:',
    panggilan: 'Panggilan pengguna:',
    pekerjaan: 'Pekerjaan pengguna:',
    domisili: 'Domisili pengguna:',
    'gaya-bahasa': 'Gaya bahasa pengguna:',
  };
  for (const cand of extractMemoryCandidates(params.episodes ?? [])) {
    // Trigger app mengirim episode yang sama berulang kali; kandidat yang
    // sudah ada tidak diinsert lagi agar sourceCount tidak menggelembung.
    if (before.value.some((item) => similarity(item.content, cand.content) >= 0.85)) continue;
    const prefix = cand.slot ? SLOT_PREFIX[cand.slot] : undefined;
    for (const item of before.value) {
      const sameSlot = prefix !== undefined && item.content.startsWith(prefix);
      const correctedTwin =
        cand.correction === true && !prefix && similarity(item.content, cand.content) >= 0.6;
      if (sameSlot || correctedTwin) {
        await dataStore.deleteMemoryItem(params.userId, item.id);
        superseded += 1;
      }
    }
    const nowIso = now.toISOString();
    const res = await dataStore.upsertMemoryItem({
      id: `mem_${crypto.randomUUID()}`,
      user_id: params.userId,
      content: cand.content.slice(0, MAX_CONTENT_LENGTH),
      category: cand.category,
      created_at: nowIso,
      updated_at: nowIso,
      kind: cand.kind,
      confidence: cand.confidence,
      source_count: 1,
      expires_at: null,
    });
    if (res.storage === 'memory') storage = 'memory';
    extracted += 1;
  }
  const listed = await dataStore.listMemoryItems(params.userId, MAX_LISTED_ITEMS);
  if (listed.storage === 'memory') storage = 'memory';
  const report = consolidateMemories(
    listed.value.map((i) => ({
      id: i.id,
      content: i.content,
      category: i.category,
      kind: i.kind ?? undefined,
      confidence: i.confidence ?? undefined,
      sourceCount: i.source_count ?? undefined,
      createdAt: i.created_at,
      updatedAt: i.updated_at,
      expiresAt: i.expires_at ?? undefined,
    })),
    now
  );
  const byId = new Map(listed.value.map((i) => [i.id, i]));
  for (const kept of report.kept) {
    const orig = byId.get(kept.id);
    if (!orig) continue;
    const changed =
      orig.kind !== kept.kind ||
      orig.confidence !== kept.confidence ||
      orig.source_count !== kept.sourceCount ||
      (orig.expires_at ?? null) !== (kept.expiresAt ?? null);
    if (!changed) continue;
    const res = await dataStore.upsertMemoryItem({
      ...orig,
      kind: kept.kind,
      confidence: kept.confidence,
      source_count: kept.sourceCount,
      expires_at: kept.expiresAt ?? null,
      updated_at: now.toISOString(),
    });
    if (res.storage === 'memory') storage = 'memory';
  }
  for (const id of report.removedIds) {
    await dataStore.deleteMemoryItem(params.userId, id);
  }
  const marked = await dataStore.markMemoryConsolidated(params.userId, now.toISOString());
  if (marked.storage === 'memory') storage = 'memory';
  return {
    ok: true,
    enabled,
    storage,
    extracted,
    merged: report.merged,
    expired: report.expired,
    conflictsResolved: report.conflictsResolved,
    superseded,
    kept: report.kept.length,
    lastConsolidatedAt: now.toISOString(),
    nextDueAt: new Date(now.getTime() + MEMORY_CONSOLIDATION_INTERVAL_MS).toISOString(),
  };
}
