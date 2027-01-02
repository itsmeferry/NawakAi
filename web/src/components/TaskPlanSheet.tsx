// T3 perencana tugas umum: rencana tampil dulu dan bisa diedit
// (judul/rincian, tambah/hapus/geser) sebelum dijalankan setelah ACC.
import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ListChecks, Loader2, Play, Plus, Trash2, X } from 'lucide-react';
import { bffClient, type TaskPlanStep } from '../services/bffClient';
import { TASK_PLAN_MAX_STEPS, isTaskPlanValid, moveTaskPlanStep } from '../services/taskPlanner';

interface Props { goal: string; onClose: () => void; onRun: (executionPrompt: string) => void; }
export default function TaskPlanSheet({ goal, onClose, onRun }: Props) {
  const [steps, setSteps] = useState<TaskPlanStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { let alive = true; bffClient.taskPlan(goal).then(({ plan }) => { if (alive) { setSteps(plan.steps); setLoading(false); } }).catch(() => { if (alive) { setError('Rencana gagal dibuat. Periksa koneksi lalu coba lagi.'); setLoading(false); } }); return () => { alive = false; }; }, [goal]);
  const update = (i: number, patch: Partial<TaskPlanStep>) => setSteps((p) => p.map((s, j) => j === i ? { ...s, ...patch } : s));
  const valid = isTaskPlanValid(steps);
  const run = async () => { if (!valid || running) return; setRunning(true); setError(null); try { const { executionPrompt } = await bffClient.taskPlanApprove({ goal, steps }); onRun(executionPrompt); } catch { setError('Rencana gagal disetujui. Periksa koneksi lalu coba lagi.'); setRunning(false); } };
  const inputStyle: React.CSSProperties = { backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface)' };
  return (<div className="fixed inset-0 z-[70] flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Rencana Tugas">
    <button type="button" aria-label="Tutup Rencana Tugas" className="absolute inset-0" style={{ backgroundColor: 'rgba(0,0,0,0.55)' }} onClick={onClose} />
    <div style={{ backgroundColor: 'var(--md-surface)', color: 'var(--md-on-surface)' }} className="relative w-full max-w-2xl h-[86vh] rounded-t-[28px] flex flex-col overflow-hidden shadow-2xl">
      <div className="px-4 py-3 flex items-center justify-between gap-2"><div className="flex items-center gap-2 font-display font-semibold text-sm min-w-0"><ListChecks style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" /><span className="truncate">Rencana Tugas</span></div><button type="button" onClick={onClose} aria-label="Tutup" className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive shrink-0"><X className="w-4 h-4" /></button></div>
      <div className="px-4 pb-2 text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>Tujuan: <span style={{ color: 'var(--md-on-surface)' }}>{goal}</span></div>
      {error && <div className="px-4 py-2 text-xs" style={{ color: 'var(--md-error)' }} role="alert">{error}</div>}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {loading ? <div className="flex items-center gap-2 text-sm py-8 justify-center"><Loader2 className="w-4 h-4 animate-spin" />Menyusun rencana…</div> : <>
          <p className="text-xs pb-3" style={{ color: 'var(--md-on-surface-variant)' }}>Periksa dan edit rencana ini dulu. Tugas baru berjalan setelah kamu menekan Jalankan rencana.</p>
          <div className="space-y-2">{steps.map((step, i) => (<div key={step.id} className="rounded-[20px] p-3" style={{ backgroundColor: 'var(--md-surface-container-low, var(--md-surface-container))' }}>
            <div className="flex items-center gap-1.5"><span className="w-6 h-6 rounded-full text-[11px] font-semibold inline-flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--md-primary-container)', color: 'var(--md-on-primary-container)' }}>{i + 1}</span>
            <input value={step.title} disabled={running} onChange={(e) => update(i, { title: e.target.value })} aria-label={`Judul langkah ${i + 1}`} className="flex-1 h-8 px-3 rounded-full text-xs font-semibold focus:outline-none min-w-0" style={inputStyle} />
            <button type="button" aria-label="Geser langkah ke atas" disabled={i === 0 || running} onClick={() => setSteps((p) => moveTaskPlanStep(p, i, -1))} className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
            <button type="button" aria-label="Geser langkah ke bawah" disabled={i === steps.length - 1 || running} onClick={() => setSteps((p) => moveTaskPlanStep(p, i, 1))} className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
            <button type="button" aria-label="Hapus langkah" disabled={steps.length <= 1 || running} onClick={() => setSteps((p) => p.filter((_, j) => j !== i))} className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive disabled:opacity-30"><Trash2 className="w-3.5 h-3.5" /></button></div>
            <textarea value={step.detail} disabled={running} onChange={(e) => update(i, { detail: e.target.value })} aria-label={`Rincian langkah ${i + 1}`} placeholder="Rincian langkah…" rows={2} className="w-full px-3 py-2 mt-2 rounded-[16px] text-xs focus:outline-none resize-none" style={inputStyle} />
          </div>))}</div>
          <button type="button" disabled={steps.length >= TASK_PLAN_MAX_STEPS || running} onClick={() => setSteps((p) => [...p, { id: `langkah-${Date.now()}`, title: 'Langkah baru', detail: goal }])} className="mt-3 h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-30" style={{ backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface-variant)' }}><Plus className="w-3.5 h-3.5" />Tambah langkah ({steps.length}/{TASK_PLAN_MAX_STEPS})</button>
        </>}
      </div>
      <div className="px-4 pt-2" style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}><button type="button" disabled={!valid || running || loading} onClick={run} className="w-full h-11 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40" style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}>{running ? <><Loader2 className="w-4 h-4 animate-spin" />Menjalankan…</> : <><Play className="w-4 h-4" />Jalankan rencana</>}</button></div>
    </div></div>);
}
