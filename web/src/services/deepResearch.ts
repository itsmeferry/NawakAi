// P2 Riset Mendalam: aturan rencana di klien, cermin validasi server
// (1-8 langkah, judul wajib, pencarian minimal 3 huruf).
import type { DeepResearchStep } from './bffClient';

export const DEEP_RESEARCH_MAX_STEPS = 8;

export function isDeepResearchPlanValid(steps: DeepResearchStep[]): boolean {
  return (
    steps.length >= 1 &&
    steps.length <= DEEP_RESEARCH_MAX_STEPS &&
    steps.every((s) => s.title.trim().length > 0 && s.query.trim().length >= 3)
  );
}

export function moveDeepResearchStep(
  steps: DeepResearchStep[],
  index: number,
  dir: -1 | 1
): DeepResearchStep[] {
  const target = index + dir;
  if (target < 0 || target >= steps.length) return steps;
  const next = [...steps];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
