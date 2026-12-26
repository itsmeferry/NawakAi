// Fase 2 scheduler konsolidasi memory.
//
// Batas jujur Render free: proses tidur saat idle, jadi timer ini BUKAN cron
// yang dijamin jalan tepat waktu. Ia jalan best-effort setiap proses bangun
// (startup + interval 6 jam selama hidup; backtest harian/chat ikut
// membangunkan). Trigger app (maks 1x/24 jam) adalah jalur utama ekstraksi
// episode; sweep server membersihkan dedupe/konflik/expiry user opt-in yang
// sudah due. Consent dicek ulang di consolidateUserMemories, jadi user yang
// baru revoke tidak pernah diproses.

import { dataStore } from './store.ts';
import { consolidateUserMemories } from './memoryStore.ts';

export interface MemorySweepResult {
  scanned: number;
  consolidated: number;
  skippedNotDue: number;
  skippedOther: number;
  failed: number;
}

export async function runMemoryConsolidationSweep(
  now = new Date(),
  limit = 50
): Promise<MemorySweepResult> {
  const result: MemorySweepResult = {
    scanned: 0,
    consolidated: 0,
    skippedNotDue: 0,
    skippedOther: 0,
    failed: 0,
  };
  const { value: consents } = await dataStore.listEnabledMemoryConsents(limit);
  result.scanned = consents.length;
  for (const consent of consents) {
    try {
      const out = await consolidateUserMemories({
        userId: consent.user_id,
        dueOnly: true,
        now,
      });
      if (out.ok && !out.skipped) result.consolidated += 1;
      else if (out.skipped === 'not_due') result.skippedNotDue += 1;
      else result.skippedOther += 1;
    } catch {
      result.failed += 1;
    }
  }
  return result;
}

let started = false;

export function startMemoryConsolidationScheduler(options?: {
  initialDelayMs?: number;
  intervalMs?: number;
}): boolean {
  if (started) return false;
  if (process.env.MEMORY_CONSOLIDATION_SCHEDULER === 'off') return false;
  started = true;
  const initialDelayMs = options?.initialDelayMs ?? 60_000;
  const intervalMs = options?.intervalMs ?? 6 * 60 * 60 * 1000;
  const run = () => {
    void runMemoryConsolidationSweep()
      .then((r) => {
        if (r.consolidated > 0 || r.failed > 0) {
          console.log(
            `[memory-scheduler] scanned=${r.scanned} consolidated=${r.consolidated} notDue=${r.skippedNotDue} failed=${r.failed}`
          );
        }
      })
      .catch((err) => {
        console.warn('[memory-scheduler] sweep gagal:', (err as Error).message);
      });
  };
  const initial = setTimeout(run, initialDelayMs);
  initial.unref?.();
  const timer = setInterval(run, intervalMs);
  timer.unref?.();
  return true;
}
