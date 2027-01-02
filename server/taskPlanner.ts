// T3 perencana tugas umum: rencana tampil dulu, bisa diedit pengguna,
// baru dijalankan setelah persetujuan. Eksekusi memakai jalur Ngobrol
// existing dengan langkah yang disetujui persis, bukan rencana diam-diam.
export interface TaskPlanStep { id: string; title: string; detail: string; }
export interface TaskPlan { goal: string; steps: TaskPlanStep[]; }
export const TASK_PLAN_MAX_STEPS = 10;
const TEMPLATES = [
  ['Pahami tujuan dan batasan', 'Tegaskan hasil akhir, batas waktu, sumber daya, dan hal yang tidak boleh berubah.'],
  ['Kumpulkan bahan yang dibutuhkan', 'Daftar data, berkas, orang, dan keputusan yang diperlukan sebelum mulai.'],
  ['Pecah pekerjaan utama', 'Urutkan pekerjaan dari yang paling menentukan ke pendukungnya.'],
  ['Kerjakan tahap pertama', 'Selesaikan bagian terkecil yang bisa diperiksa hasilnya.'],
  ['Periksa hasil dan risiko', 'Cek kesalahan, kekurangan, biaya, dan risiko sebelum lanjut.'],
  ['Selesaikan dan rapikan', 'Gabungkan hasil, buat checklist akhir, dan tentukan tindak lanjut.'],
] as const;
export function buildTaskPlan(goalRaw: string): TaskPlan | null {
  const goal = goalRaw.replace(/\s+/g, ' ').trim().slice(0, 500);
  if (goal.length < 3) return null;
  return { goal, steps: TEMPLATES.map(([title, detail], i) => ({ id: `langkah-${i + 1}`, title, detail: `${detail} Tujuan: ${goal}`.slice(0, 600) })) };
}
export function sanitizeTaskPlanSteps(raw: unknown): TaskPlanStep[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > TASK_PLAN_MAX_STEPS) return null;
  const steps: TaskPlanStep[] = [];
  for (const [i, item] of raw.entries()) {
    if (!item || typeof item !== 'object') return null;
    const title = String((item as any).title ?? '').replace(/\s+/g, ' ').trim();
    const detail = String((item as any).detail ?? '').replace(/\s+/g, ' ').trim();
    if (!title || title.length > 120 || detail.length < 3 || detail.length > 600) return null;
    steps.push({ id: `langkah-${i + 1}`, title, detail });
  }
  return steps;
}
export function buildTaskExecutionPrompt(goal: string, steps: TaskPlanStep[]): string {
  return [`Jalankan rencana tugas berikut persis sesuai urutan yang sudah saya setujui.`, `Tujuan: ${goal}`, '', ...steps.map((s, i) => `${i + 1}. ${s.title} — ${s.detail}`), '', 'Hasilkan checklist kerja interaktif dan isi tiap langkah secara konkret. Jangan menambah langkah baru tanpa menyebutnya sebagai usulan tambahan.'].join('\n');
}
