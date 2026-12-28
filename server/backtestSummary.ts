// Ringkasan agregat backtest untuk step summary + Telegram.
// Hanya jumlah/kategori/id skenario: tanpa prompt, jawaban, token, atau PII,
// agar review kandidat mingguan bisa dibaca tanpa mengunduh artifact.
import type { DatasetCandidate } from './backtestCandidates.ts';

export type LiveFailureClass = 'transien' | 'routing_prompt' | 'kebocoran' | 'lainnya';

export interface LiveFailureLike {
  id: string;
  category: string;
  reasons: string[];
  reasoningSource: string;
  orchestratorRouteSource: string;
}

const TRANSIENT_HTTP_RE = /HTTP[ _](0|429|502|503|504)\b/;

/**
 * Klasifikasi kasar kegagalan Live dari data yang benar-benar tercatat:
 * transien = quota/cold-start/gangguan provider, routing_prompt = planner/
 * intent/normalisasi/kata kunci, kebocoran = temuan keamanan.
 */
export function classifyLiveFailure(failure: LiveFailureLike): LiveFailureClass {
  const reasons = failure.reasons.join(' | ');
  if (/kebocoran/i.test(reasons)) return 'kebocoran';
  if (
    TRANSIENT_HTTP_RE.test(reasons) ||
    TRANSIENT_HTTP_RE.test(failure.reasoningSource) ||
    TRANSIENT_HTTP_RE.test(failure.orchestratorRouteSource) ||
    failure.orchestratorRouteSource === 'local-safe' ||
    failure.orchestratorRouteSource === 'unreachable' ||
    /fallback gangguan|tidak merespons sehat/i.test(reasons)
  ) {
    return 'transien';
  }
  if (
    failure.reasoningSource === 'heuristic' ||
    /intent mismatch|normalisasi|toolprompt|kata kunci/i.test(reasons)
  ) {
    return 'routing_prompt';
  }
  return 'lainnya';
}

function topCounts(entries: Map<string, number>, limit = 4): string {
  return [...entries.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([key, count]) => `${key} x${count}`)
    .join(', ');
}

/** Baris stabil yang di-grep workflow untuk Telegram; jangan ubah awalan. */
export function buildCandidateSummaryLine(
  candidates: Array<Pick<DatasetCandidate, 'source' | 'category' | 'status' | 'occurrences'>>
): string {
  const pending = candidates.filter((c) => c.status === 'pending');
  if (pending.length === 0) return 'Kandidat Pending: 0';
  const byGroup = new Map<string, number>();
  for (const c of pending) {
    const key = `${c.source}/${c.category}`;
    byGroup.set(key, (byGroup.get(key) ?? 0) + 1);
  }
  const repeated = pending.filter((c) => c.occurrences >= 2).length;
  const maxOccurrences = Math.max(...pending.map((c) => c.occurrences));
  return (
    `Kandidat Pending: ${pending.length} (${topCounts(byGroup)}; ` +
    `berulang>=2: ${repeated}; occurrences maks ${maxOccurrences})`
  );
}

/** Baris stabil yang di-grep workflow untuk Telegram; jangan ubah awalan. */
export function buildLiveFailureSummaryLine(failures: LiveFailureLike[]): string {
  if (failures.length === 0) return 'Kegagalan Live: 0';
  const counts: Record<LiveFailureClass, number> = {
    transien: 0,
    routing_prompt: 0,
    kebocoran: 0,
    lainnya: 0,
  };
  for (const f of failures) counts[classifyLiveFailure(f)] += 1;
  const ids = failures.map((f) => f.id).slice(0, 8).join(', ');
  return (
    `Kegagalan Live: ${failures.length} ` +
    `(transien/quota-cold-start: ${counts.transien}, routing/prompt: ${counts.routing_prompt}, ` +
    `kebocoran: ${counts.kebocoran}, lainnya: ${counts.lainnya}; id: ${ids})`
  );
}
