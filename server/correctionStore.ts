// Fase 3: koreksi user sebagai kandidat dataset.
// Privasi: hanya user terautentikasi + consent memori opt-in aktif yang
// koreksinya disimpan; teks diredaksi (rahasia/email/telepon) sebelum simpan;
// user bisa melihat & menghapus koreksinya sendiri. Kandidat tidak pernah
// mengubah prompt/routing otomatis — ditinjau manusia lewat PR.
import { serverConfig } from './config.ts';
import { isMemoryEnabled } from './memoryStore.ts';
import { candidateFromCorrection, type DatasetCandidate } from './backtestCandidates.ts';

export interface CorrectionRecord extends DatasetCandidate {
  userId: string;
}

const inProcess = new Map<string, CorrectionRecord[]>();
const MAX_PER_USER = 100;

async function supabaseRest<T>(path: string, init: RequestInit): Promise<T | null> {
  if (!serverConfig.supabaseEnabled) return null;
  try {
    const res = await fetch(`${serverConfig.supabaseUrl}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text ? (JSON.parse(text) as T) : ([] as T);
  } catch {
    return null;
  }
}

type Row = {
  id: string; user_id: string; prompt: string; expected: string; actual: string;
  reasons: string[]; status: string; occurrences: number;
  first_seen_at: string; last_seen_at: string; suggested_action: string;
};

function rowToRecord(r: Row): CorrectionRecord {
  return {
    id: r.id, userId: r.user_id, source: 'user_correction', category: 'jawaban',
    prompt: r.prompt, expected: r.expected, actual: r.actual, reasons: r.reasons ?? [],
    status: (['pending', 'accepted', 'rejected'].includes(r.status) ? r.status : 'pending') as CorrectionRecord['status'],
    occurrences: r.occurrences ?? 1, firstSeenAt: r.first_seen_at, lastSeenAt: r.last_seen_at,
    suggestedAction: r.suggested_action,
  };
}

export async function submitCorrection(input: {
  userId: string; prompt: string; answer: string; correction?: string; rating?: string;
}): Promise<{ ok: boolean; error?: string; candidate?: DatasetCandidate; storage: 'supabase' | 'memory' }> {
  if (!(await isMemoryEnabled(input.userId))) {
    return { ok: false, error: 'CONSENT_OFF', storage: 'memory' };
  }
  if (!input.prompt.trim() || !input.answer.trim()) {
    return { ok: false, error: 'EMPTY', storage: 'memory' };
  }
  const cand = candidateFromCorrection(input);
  const record: CorrectionRecord = { ...cand, userId: input.userId };

  const inserted = await supabaseRest<Row[]>('user_corrections', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      id: `${input.userId}:${cand.id}`, user_id: input.userId, prompt: cand.prompt,
      expected: cand.expected, actual: cand.actual, reasons: cand.reasons,
      status: cand.status, occurrences: cand.occurrences,
      first_seen_at: cand.firstSeenAt, last_seen_at: cand.lastSeenAt,
      suggested_action: cand.suggestedAction,
    }),
  });
  if (inserted) return { ok: true, candidate: cand, storage: 'supabase' };

  const list = inProcess.get(input.userId) ?? [];
  const prev = list.find((c) => c.id === cand.id);
  if (prev) {
    prev.occurrences += 1;
    prev.lastSeenAt = cand.lastSeenAt;
    prev.actual = cand.actual;
  } else {
    list.unshift(record);
    inProcess.set(input.userId, list.slice(0, MAX_PER_USER));
  }
  return { ok: true, candidate: cand, storage: 'memory' };
}

export async function listCorrections(userId: string): Promise<{ items: DatasetCandidate[]; storage: 'supabase' | 'memory' }> {
  const rows = await supabaseRest<Row[]>(
    `user_corrections?user_id=eq.${encodeURIComponent(userId)}&order=last_seen_at.desc&limit=${MAX_PER_USER}`,
    { method: 'GET' }
  );
  if (rows) {
    return { items: rows.map(rowToRecord).map(({ userId: _x, ...c }) => c), storage: 'supabase' };
  }
  return { items: (inProcess.get(userId) ?? []).map(({ userId: _x, ...c }) => c), storage: 'memory' };
}

export async function deleteCorrection(userId: string, id: string): Promise<{ deleted: boolean; storage: 'supabase' | 'memory' }> {
  const rows = await supabaseRest<Row[]>(
    `user_corrections?id=eq.${encodeURIComponent(`${userId}:${id}`)}&user_id=eq.${encodeURIComponent(userId)}`,
    { method: 'DELETE', headers: { Prefer: 'return=representation' } }
  );
  if (rows) return { deleted: rows.length > 0, storage: 'supabase' };
  const list = inProcess.get(userId) ?? [];
  const next = list.filter((c) => c.id !== id);
  inProcess.set(userId, next);
  return { deleted: next.length !== list.length, storage: 'memory' };
}

