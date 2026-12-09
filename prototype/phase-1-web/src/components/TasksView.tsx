import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  MessageSquare,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { AgentRole, TaskStatus } from '../types/nawakai';

const ALL_STATUSES: ('All' | TaskStatus)[] = [
  'All',
  'Queued',
  'Planning',
  'Running',
  'Waiting for approval',
  'Completed',
  'Failed',
  'Cancelled',
];

const AGENT_ROLES: { role: AgentRole; summary: string }[] = [
  { role: 'Orchestrator', summary: 'Mengkoordinasikan alur tugas antar permukaan.' },
  { role: 'Intent Analyst', summary: 'Mengklasifikasikan permintaan ke Ngobrol/Studio.' },
  { role: 'Planner', summary: 'Menyusun langkah rencana sebelum eksekusi.' },
  { role: 'Ngobrol Specialist', summary: 'Menangani konten ringan, ringkasan, dan draf.' },
  { role: 'Studio Engineer', summary: 'Mengelola struktur project & kode multi-file.' },
  { role: 'Voice Interface Agent', summary: 'Menangani interaksi dan transkrip suara.' },
  { role: 'Research Agent', summary: 'Mengumpulkan perbandingan topik (demo).' },
  { role: 'QA Reviewer', summary: 'Memeriksa kelengkapan dan batasan keamanan.' },
  { role: 'Memory & Context Agent', summary: 'Menjaga konteks tugas atas izin pengguna.' },
];

export const TasksView: React.FC = () => {
  const {
    tasks,
    activeTaskId,
    setActiveTaskId,
    approveTask,
    cancelTask,
    retryTask,
    navigate,
    setActiveConversationId,
    setActiveProjectId,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [showRolesInfo, setShowRolesInfo] = useState(false);

  const filteredTasks = useMemo(() => {
    if (statusFilter === 'All') return tasks;
    return tasks.filter((t) => t.status === statusFilter);
  }, [tasks, statusFilter]);

  const selectedTask =
    filteredTasks.find((t) => t.id === activeTaskId) ?? filteredTasks[0] ?? null;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Konteks Tugas Terpadu (Voice · Ngobrol · Studio) · Simulasi progres demo
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Tasks & Agent Activity
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowRolesInfo((s) => !s)}
          className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-medium self-start"
        >
          {showRolesInfo ? 'Tutup daftar peran agent' : 'Lihat 9 peran agent'}
        </button>
      </div>

      {showRolesInfo && (
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Model peran konseptual Phase 1 (bukan agen otonom yang tersambung ke LLM live):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {AGENT_ROLES.map((item) => (
              <div
                key={item.role}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs space-y-0.5"
              >
                <div className="font-semibold">{item.role}</div>
                <div className="text-slate-500 dark:text-slate-400">{item.summary}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status Filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {ALL_STATUSES.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          );
        })}
      </div>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-2.5">
          {filteredTasks.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm text-slate-500">
              Tidak ada tugas dengan status {statusFilter}.
            </div>
          ) : (
            filteredTasks.map((tk) => {
              const active = selectedTask?.id === tk.id;
              return (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => setActiveTaskId(tk.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors space-y-1.5 ${
                    active
                      ? 'bg-blue-50/70 dark:bg-blue-500/10 border-blue-600 dark:border-blue-400'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {tk.originSurface} → {tk.destination} · {tk.status}
                  </div>
                  <div className="font-display font-semibold text-sm">{tk.title}</div>
                  <div className="text-xs text-slate-400">{tk.createdAt}</div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7">
          {selectedTask ? (
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-6">
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Asal: {selectedTask.originSurface} · Tujuan: {selectedTask.destination} ·{' '}
                  {selectedTask.status}
                </div>
                <h2 className="font-display text-xl font-bold">{selectedTask.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  “{selectedTask.prompt}”
                </p>
              </div>

              {selectedTask.requiresApproval && selectedTask.status === 'Waiting for approval' && (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 space-y-3">
                  <div className="flex items-start gap-2.5 text-amber-800 dark:text-amber-300 text-sm font-medium">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{selectedTask.approvalReason || 'Memerlukan persetujuan Anda.'}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => approveTask(selectedTask.id)}
                      className="min-h-[40px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium"
                    >
                      Setujui & Lanjutkan (Demo)
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelTask(selectedTask.id)}
                      className="min-h-[40px] px-4 rounded-xl border border-amber-300 dark:border-amber-500/30 text-xs font-medium"
                    >
                      Batalkan Tugas
                    </button>
                  </div>
                </div>
              )}

              {/* Plan Steps */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">Rencana Langkah (Simulasi Demo)</span>
                  <span className="tabular-nums">
                    {selectedTask.planSteps.filter((s) => s.done).length} /{' '}
                    {selectedTask.planSteps.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {selectedTask.planSteps.map((step, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs flex items-center gap-2.5"
                    >
                      {step.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span>{step.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Agent Timeline */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Linimasa Aktivitas Agent
                </div>
                <div className="space-y-2">
                  {selectedTask.agentTimeline.map((ag) => (
                    <div
                      key={ag.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{ag.agent}</span>
                        <span className="text-slate-400 tabular-nums">{ag.timestamp}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{ag.action}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex flex-wrap gap-2.5">
                {selectedTask.conversationId && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConversationId(selectedTask.conversationId!);
                      navigate('ngobrol');
                    }}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Buka di NawakNgobrol
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {selectedTask.projectId && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProjectId(selectedTask.projectId!);
                      navigate('studio');
                    }}
                    className="min-h-[42px] px-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Buka di NawakStudio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => retryTask(selectedTask.id)}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Jalankan ulang
                </button>
                {selectedTask.status !== 'Cancelled' && selectedTask.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => cancelTask(selectedTask.id)}
                    className="min-h-[42px] px-4 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Batalkan
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
