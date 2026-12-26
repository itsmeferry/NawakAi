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
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import { agentStageLabel, type AgentRole, type TaskStatus } from '../types/nawakai';
import { COPY } from '../utils/i18n';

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

const TASK_STATUS_LABELS: Record<'All' | TaskStatus, string> = {
  All: 'Semua',
  Queued: 'Antre',
  Planning: 'Merencana',
  Running: 'Berjalan',
  'Waiting for approval': 'Perlu Persetujuan',
  Completed: 'Selesai',
  Failed: 'Gagal',
  Cancelled: 'Dibatalkan',
};

const AGENT_ROLES: { role: AgentRole; summary: string }[] = [
  { role: 'Orchestrator', summary: 'Mengkoordinasikan alur tugas antar permukaan.' },
  { role: 'Intent Analyst', summary: 'Mengklasifikasikan permintaan ke Ngobrol/Studio.' },
  { role: 'Planner', summary: 'Menyusun langkah rencana sebelum eksekusi.' },
  { role: 'Ngobrol Specialist', summary: 'Menangani konten ringan, ringkasan, dan draf.' },
  { role: 'Studio Engineer', summary: 'Mengelola struktur project & kode multi-file.' },
  { role: 'Voice Interface Agent', summary: 'Menangani interaksi dan transkrip suara.' },
  { role: 'Research Agent', summary: 'Mengumpulkan perbandingan topik & referensi terstruktur.' },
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
    setStudioViewMode,
    activeLanguage,
    reducedMotion,
  } = useApp();

  const t = COPY[activeLanguage];
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [showRolesInfo, setShowRolesInfo] = useState(false);

  const filteredTasks = useMemo(() => {
    if (statusFilter === 'All') return tasks;
    return tasks.filter((t) => t.status === statusFilter);
  }, [tasks, statusFilter]);

  const selectedTask =
    filteredTasks.find((t) => t.id === activeTaskId) ?? filteredTasks[0] ?? null;

  return (
    <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-7 nawak-footer-pad space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
            Konteks Tugas Terpadu · Voice · Ngobrol · Studio · Nawak Clone
          </p>
          <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t.navTasks}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowRolesInfo((s) => !s)}
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="min-h-[40px] px-4 rounded-full border text-xs font-medium self-start sm:self-auto whitespace-nowrap shrink-0 nawak-row-interactive m3-transition m3-pressable"
        >
          {showRolesInfo ? 'Tutup tahap kerja' : 'Lihat tahap kerja'}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showRolesInfo && (
          <motion.div
            key="agent-roles-panel"
            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="p-4 rounded-2xl border space-y-3 nawak-card-surface overflow-hidden"
          >
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
              Tahap kerja NawakAi: satu eksekutor LLM, pencarian web sebagai tool, tahap lain koordinasi dan pemeriksaan deterministik.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {AGENT_ROLES.map((item) => (
                <div
                  key={item.role}
                  style={{ backgroundColor: 'var(--md-surface-container)' }}
                  className="p-3 rounded-xl text-xs space-y-0.5"
                >
                  <div className="font-semibold">{agentStageLabel(item.role)}</div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }}>{item.summary}</div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status Filter */}
      <div data-no-drawer-swipe="true" className="flex gap-1.5 overflow-x-auto pb-1 touch-pan-x">
        {ALL_STATUSES.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={
                active
                  ? {
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                      borderColor: 'var(--md-primary)',
                    }
                  : {
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface-variant)',
                    }
              }
              className="min-h-[40px] px-3.5 rounded-xl border text-xs font-medium whitespace-nowrap m3-transition m3-pressable"
            >
              {TASK_STATUS_LABELS[st] ?? st}
            </button>
          );
        })}
      </div>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2.5">
          {filteredTasks.length === 0 ? (
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface-variant)',
              }}
              className="p-5 rounded-2xl border text-sm"
            >
              Tidak ada tugas dengan status {TASK_STATUS_LABELS[statusFilter] ?? statusFilter}.
            </div>
          ) : (
            filteredTasks.map((tk) => {
              const active = selectedTask?.id === tk.id;
              return (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => setActiveTaskId(tk.id)}
                  style={{
                    backgroundColor: active
                      ? 'var(--md-primary-container)'
                      : 'var(--md-surface-container-low)',
                    borderColor: active ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                    color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                  }}
                  className="w-full text-left p-3.5 rounded-2xl border m3-transition m3-pressable space-y-1 nawak-card-surface"
                >
                  <div className="text-xs opacity-80">
                    {tk.originSurface} → {tk.destination} · {TASK_STATUS_LABELS[tk.status] ?? tk.status}
                  </div>
                  <div className="font-display font-semibold text-sm">{tk.title}</div>
                  <div className="text-xs opacity-70">{tk.createdAt}</div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7">
          {selectedTask ? (
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="p-4 sm:p-5 rounded-2xl border space-y-4 nawak-card-surface"
            >
              <div className="space-y-1.5">
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
                  Asal: {selectedTask.originSurface} · Tujuan: {selectedTask.destination} ·{' '}
                  {TASK_STATUS_LABELS[selectedTask.status] ?? selectedTask.status}
                </div>
                <h2 className="font-display text-xl font-bold">{selectedTask.title}</h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">
                  “{selectedTask.prompt}”
                </p>
              </div>

              {selectedTask.requiresApproval && selectedTask.status === 'Waiting for approval' && (
                <div
                  style={{
                    backgroundColor: 'var(--md-warning-container)',
                    color: 'var(--md-on-warning-container)',
                    borderColor: 'var(--md-warning)',
                  }}
                  className="p-4 rounded-2xl border space-y-3"
                >
                  <div className="flex items-start gap-2.5 text-sm font-medium">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{selectedTask.approvalReason || 'Memerlukan persetujuan Anda.'}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => approveTask(selectedTask.id)}
                      style={{
                        backgroundColor: 'var(--md-warning)',
                        color: 'var(--md-on-warning)',
                      }}
                      className="min-h-[40px] px-4 rounded-xl text-xs font-medium m3-transition m3-pressable"
                    >
                      Setujui & Lanjutkan
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelTask(selectedTask.id)}
                      style={{ borderColor: 'var(--md-outline)' }}
                      className="min-h-[40px] px-4 rounded-xl border text-xs font-medium m3-transition m3-pressable"
                    >
                      Batalkan Tugas
                    </button>
                  </div>
                </div>
              )}

              {/* Plan Steps */}
              <div className="space-y-2.5">
                <div
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="font-semibold">Rencana Langkah Eksekusi</span>
                  <span className="tabular-nums">
                    {selectedTask.planSteps.filter((s) => s.done).length} /{' '}
                    {selectedTask.planSteps.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {selectedTask.planSteps.map((step, i) => (
                    <div
                      key={i}
                      style={{ backgroundColor: 'var(--md-surface-container)' }}
                      className="p-3 rounded-xl text-xs flex items-center gap-2.5"
                    >
                      {step.done ? (
                        <CheckCircle2
                          style={{ color: 'var(--md-success)' }}
                          className="w-4 h-4 shrink-0"
                        />
                      ) : (
                        <Clock
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-4 h-4 shrink-0"
                        />
                      )}
                      <span>{step.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Agent Timeline */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs font-semibold"
                  >
                    Linimasa Aktivitas Agent
                  </div>
                  {selectedTask.executionMode && (
                    <span
                      style={{
                        backgroundColor:
                          selectedTask.executionMode === 'agentic_full'
                            ? 'var(--md-primary-container)'
                            : 'var(--md-secondary-container)',
                        color:
                          selectedTask.executionMode === 'agentic_full'
                            ? 'var(--md-on-primary-container)'
                            : 'var(--md-on-secondary-container)',
                      }}
                      className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                    >
                      {selectedTask.executionMode === 'agentic_full'
                        ? 'Jalur Agen Penuh'
                        : selectedTask.executionMode === 'thinking_agent'
                          ? 'Jalur Berpikir'
                          : 'Jalur Cepat'}
                    </span>
                  )}
                </div>
                {selectedTask.activeAgents && selectedTask.activeAgents.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTask.activeAgents.map((role) => (
                      <span
                        key={role}
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          color: 'var(--md-on-surface-variant)',
                        }}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-lg"
                      >
                        {agentStageLabel(role)}
                      </span>
                    ))}
                  </div>
                )}
                <div className="space-y-2">
                  {selectedTask.agentTimeline.map((ag) => (
                    <div
                      key={ag.id}
                      style={{ borderColor: 'var(--md-outline-variant)' }}
                      className="p-3 rounded-xl border text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{agentStageLabel(ag.agent)}</span>
                        <span
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="tabular-nums"
                        >
                          {ag.timestamp}
                        </span>
                      </div>
                      <p style={{ color: 'var(--md-on-surface-variant)' }}>{ag.action}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div
                style={{ borderColor: 'var(--md-divider)' }}
                className="pt-3 border-t flex flex-wrap gap-2.5"
              >
                {selectedTask.conversationId && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConversationId(selectedTask.conversationId!);
                      navigate('ngobrol');
                    }}
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="min-h-[42px] px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable"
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
                      navigate('studio');
                      setActiveProjectId(selectedTask.projectId!);
                      setStudioViewMode('workspace');
                    }}
                    style={{
                      backgroundColor: 'var(--md-secondary-container)',
                      color: 'var(--md-on-secondary-container)',
                    }}
                    className="min-h-[42px] px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Buka di NawakStudio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => retryTask(selectedTask.id)}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[42px] px-4 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive m3-transition m3-pressable"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Jalankan ulang
                </button>
                {selectedTask.status !== 'Cancelled' && selectedTask.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => cancelTask(selectedTask.id)}
                    style={{
                      borderColor: 'var(--md-error)',
                      color: 'var(--md-error)',
                    }}
                    className="min-h-[42px] px-4 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--md-error-container)] m3-transition m3-pressable"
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
