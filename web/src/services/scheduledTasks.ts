import type { ScheduledTaskRecord } from './bffClient';

export const RECURRENCE_LABELS: Record<ScheduledTaskRecord['recurrence'], string> = {
  once: 'Sekali',
  daily: 'Harian',
  weekly: 'Mingguan',
};

export function isDue(task: ScheduledTaskRecord, now = new Date()): boolean {
  return task.enabled && task.lastStatus !== 'running' && task.nextRunAt !== null &&
    new Date(task.nextRunAt).getTime() <= now.getTime();
}

export function formatSchedule(task: ScheduledTaskRecord): string {
  if (!task.nextRunAt) return task.enabled ? 'Tidak ada jadwal berikutnya' : 'Selesai / dijeda';
  const when = new Intl.DateTimeFormat('id-ID', {
    timeZone: task.timezone || 'Asia/Jakarta',
    weekday: 'short', day: 'numeric', month: 'short',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(task.nextRunAt));
  return `${RECURRENCE_LABELS[task.recurrence]} · ${when} (${task.timezone || 'Asia/Jakarta'})`;
}

/** Nilai awal input datetime-local: besok jam 08.00 waktu perangkat. */
export function defaultScheduleInput(now = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  d.setHours(8, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function notificationIdFor(taskId: string): number {
  let hash = 0;
  for (const ch of taskId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return 5200 + (hash % 700);
}
