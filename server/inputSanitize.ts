/**
 * Sanitasi input klien satu pintu (PR C).
 *
 * Semua permukaan chat/stream/plan/orchestrator melewati fungsi di sini
 * sebelum history/prompt diteruskan ke LLM: role `system` dari klien
 * selalu dibuang (instruksi sistem hanya dari server/template), entri
 * null/non-string aman dilewati, dan jumlah turn/karakter dibatasi agar
 * payload raksasa tidak membakar token/biaya. Truncation (bukan reject)
 * dipakai agar alur sah yang panjang tidak terpotong total.
 */

import {
  compactHistory,
  COMPACTION_MAX_INPUT_TURNS,
} from './contextCompaction.ts';

export interface SafeHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export const MAX_PROMPT_CHARS = 36_000;
export const MAX_SYSTEM_INSTRUCTION_CHARS = 16_000;
export const MAX_HISTORY_TURNS = 14;
export const MAX_HISTORY_TURN_CHARS = 8_000;
export const MAX_LAST_ASSISTANT_TURN_CHARS = 24_000;
export const MAX_HISTORY_TOTAL_CHARS = 64_000;
export const MAX_ACTIVE_SKILL_CHARS = 80;
export const MAX_ATTACHMENTS = 6;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Teks bebas klien: non-string -> '', kontrol dibuang, dipotong ke cap. */
export function capClientText(raw: unknown, maxChars: number): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(CONTROL_CHARS_RE, '');
  return cleaned.length > maxChars ? cleaned.slice(0, maxChars) : cleaned;
}

export function sanitizePrompt(raw: unknown, maxChars = MAX_PROMPT_CHARS): string {
  return capClientText(raw, maxChars).trim();
}

export function sanitizeSystemInstruction(raw: unknown): string {
  return capClientText(raw, MAX_SYSTEM_INSTRUCTION_CHARS).trim();
}

/** Slug/mention skill aktif: string pendek tanpa kontrol, selain itu null. */
export function sanitizeActiveSkill(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(CONTROL_CHARS_RE, '').trim().slice(0, MAX_ACTIVE_SKILL_CHARS);
  return cleaned ? cleaned : null;
}

export interface SafeAttachmentMeta {
  name: string;
  type: string;
  previewSummary?: string;
}

/** Metadata lampiran planner: hanya field string dikenal, jumlah dibatasi. */
export function sanitizeAttachmentMeta(raw: unknown): SafeAttachmentMeta[] {
  if (!Array.isArray(raw)) return [];
  const out: SafeAttachmentMeta[] = [];
  for (const item of raw) {
    if (out.length >= MAX_ATTACHMENTS) break;
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = capClientText(rec.name, 160).trim();
    if (!name) continue;
    const previewSummary = capClientText(rec.previewSummary, 1_000).trim();
    out.push({
      name,
      type: capClientText(rec.type, 80).trim(),
      ...(previewSummary ? { previewSummary } : {}),
    });
  }
  return out;
}

/**
 * History percakapan dari klien. Hanya role user/assistant dengan content
 * string non-kosong yang lolos; role system/tool/dll dibuang. Turn
 * terakhir asisten boleh lebih panjang (kebutuhan reformat verbatim),
 * total karakter dibatasi dengan membuang turn tertua lebih dulu.
 */
export function sanitizeHistory(
  raw: unknown,
  opts?: {
    maxTurns?: number;
    maxTurnChars?: number;
    maxLastAssistantChars?: number;
    maxTotalChars?: number;
  }
): SafeHistoryTurn[] {
  if (!Array.isArray(raw)) return [];
  const maxTurns = Math.max(1, Math.min(20, opts?.maxTurns ?? MAX_HISTORY_TURNS));
  const maxTurnChars = opts?.maxTurnChars ?? MAX_HISTORY_TURN_CHARS;
  const maxLastAssistantChars = opts?.maxLastAssistantChars ?? MAX_LAST_ASSISTANT_TURN_CHARS;
  const maxTotalChars = opts?.maxTotalChars ?? MAX_HISTORY_TOTAL_CHARS;

  const valid: SafeHistoryTurn[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') continue;
    const trimmed = content.replace(CONTROL_CHARS_RE, '').trim();
    if (!trimmed) continue;
    valid.push({ role, content: trimmed });
  }

  // Harness tahap 3: history panjang tidak lagi dibuang di atas
  // maxTurns. Turn lama diringkas ekstraktif (tanpa LLM) menjadi satu
  // turn ringkasan + turn terbaru utuh. Di bawah ambang compaction
  // mengembalikan history apa adanya (perilaku lama persis).
  const bounded = valid.slice(-COMPACTION_MAX_INPUT_TURNS);
  let lastAssistantIdx = -1;
  for (let i = bounded.length - 1; i >= 0; i -= 1) {
    if (bounded[i].role === 'assistant') {
      lastAssistantIdx = i;
      break;
    }
  }
  const capped = bounded.map((turn, idx) => {
    const limit = idx === lastAssistantIdx ? maxLastAssistantChars : maxTurnChars;
    return {
      role: turn.role,
      content:
        turn.content.length > limit
          ? `${turn.content.slice(0, limit)}\n…[diringkas aman]`
          : turn.content,
    };
  });

  const { history } = compactHistory(capped, {
    maxTurns,
    makeSummaryTurn: (summary) => ({ role: 'user' as const, content: summary }),
  });

  // Anggaran total: buang turn tertua sampai muat, turn terbaru selalu
  // dipertahankan (termasuk asisten terakhir untuk reformat). Turn
  // ringkasan compaction di indeks 0 dilindungi agar konteks awal
  // tidak hilang lagi oleh anggaran total.
  let total = history.reduce((sum, t) => sum + t.content.length, 0);
  let start = 0;
  const protectedHead = history.length > 1 && history[0].content.startsWith('[Ringkasan konteks') ? 1 : 0;
  while (total > maxTotalChars && start < history.length - 1 - protectedHead) {
    total -= history[protectedHead + start].content.length;
    start += 1;
  }
  return protectedHead
    ? [history[0], ...history.slice(protectedHead + start)]
    : history.slice(start);
}
