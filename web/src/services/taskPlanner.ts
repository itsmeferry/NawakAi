import type { TaskPlanStep } from './bffClient';
export const TASK_PLAN_MAX_STEPS = 10;
export function isTaskPlanValid(steps: TaskPlanStep[]): boolean { return steps.length >= 1 && steps.length <= TASK_PLAN_MAX_STEPS && steps.every((s) => s.title.trim().length > 0 && s.detail.trim().length >= 3); }
export function moveTaskPlanStep(steps: TaskPlanStep[], index: number, dir: -1 | 1): TaskPlanStep[] { const target = index + dir; if (target < 0 || target >= steps.length) return steps; const next = [...steps]; [next[index], next[target]] = [next[target], next[index]]; return next; }
