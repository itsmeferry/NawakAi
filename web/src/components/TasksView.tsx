import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  MessageSquare,
  RefreshCw,
  XCircle,
  Zap,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import {
  agentStageLabel,
  type AgentRole,
  type ExecutionMode,
  type SharedTask,
  type TaskStatus,
} from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { ScheduledTasksPanel } from './ScheduledTasksPanel';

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

/** Status yang masih hidup: boleh dibatalkan, tahapnya bisa menyala. */
const ACTIVE_STATUSES: TaskStatus[] = ['Queued', 'Planning', 'Running', 'Waiting for approval'];

/** Tier NawakAgent. Tanpa executionMode, tier aktif default Tier 1 Cepat. */
const TIERS: { mode: ExecutionMode; label: string; Icon: typeof Zap }[] = [
  { mode: 'fast_agent', label: 'Tier 1 · Cepat', Icon: Zap },
  { mode: 'thinking_agent', label: 'Tier 2 · Berpikir', Icon: Brain },
  { mode: 'agentic_full', label: 'Tier 3 · Agentik', Icon: Bot },
];

function activeTier(task: Pick<SharedTask, 'executionMode'>) {
  return TIERS.find((g) => g.mode === task.executionMode) ?? TIERS[0];
}

function modeLabel(task: Pick<SharedTask, 'executionMode'>): string {
  return `NawakAgent · ${activeTier(task).label}`;
}

type StageState = 'done' | 'active' | 'waiting' | 'error' | 'pending';

/**
 * Tahap berjalan ringkas dari data tugas yang nyata: urutan agentTimeline,
 * lalu activeAgents yang belum mulai, plus currentStage bila ada.
 * Selesai = redup + centang, aktif = menyala, belum mulai = sangat redup.
 */
function deriveStages(task: SharedTask): { role: AgentRole; state: StageState }[] {
  const order: AgentRole[] = [];
  const fromTimeline = new Map<AgentRole, StageState>();
  for (const entry of task.agentTimeline) {
    if (!order.includes(entry.agent)) order.push(entry.agent);
    fromTimeline.set(entry.agent, entry.state);
  }
  for (const role of task.activeAgents ?? []) {
    if (!order.includes(role)) order.push(role);
  }
  if (task.currentStage && !order.includes(task.currentStage)) {
    order.push(task.currentStage);
  }

  const isActive = ACTIVE_STATUSES.includes(task.status);
  const stages = order.map((role) => {
    let state: StageState = fromTimeline.get(role) ?? 'pending';
    if (task.status === 'Completed') {
      state = 'done';
    } else if (role === task.currentStage) {
      if (task.status === 'Waiting for approval') state = 'waiting';
      else if (isActive && task.status !== 'Queued') state = 'active';
      else if (task.status === 'Failed') state = 'error';
      else if (task.status === 'Cancelled' && state === 'active') state = 'pending';
    }
    return { role, state };
  });

  // Tugas sedang jalan tapi tidak ada tahap yang ditandai aktif (mis. data
  // lama tanpa currentStage): nyalakan tahap terakhir yang sudah tersentuh.
  if (
    (task.status === 'Planning' || task.status === 'Running' || task.status === 'Waiting for approval') &&
    !stages.some((s) => s.state === 'active' || s.state === 'waiting')
  ) {
    const lastTouched = [...stages].reverse().find((s) => s.state !== 'pending') ?? stages[0];
    if (lastTouched) {
      lastTouched.state = task.status === 'Waiting for approval' ? 'waiting' : 'active';
    }
  }
  return stages;
}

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
  } = useApp();

  const t = COPY[activeLanguage];
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');

  const filteredTasks = useMemo(() => {
    const all = tasks;
    if (statusFilter === 'All') return all;
    return all.filter((task) => task.status === statusFilter);
  }, [tasks, statusFilter]);

  const selectedTask =
    filteredTasks.find((task) => task.id === activeTaskId) ?? filteredTasks[0] ?? null;

  const stages = selectedTask ? deriveStages(selectedTask) : [];
  const latestTimelineEntry = selectedTask?.agentTimeline[selectedTask.agentTimeline.length - 1];
  const canCancel = selectedTask ? ACTIVE_STATUSES.includes(selectedTask.status) : false;
  const canRetry =
    selectedTask?.status === 'Failed' || selectedTask?.status === 'Cancelled';

  return (
    <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-7 nawak-footer-pad space-y-4">
      <div className="min-w-0">
        <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t.navTasks}
        </h1>
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs sm:text-sm">
          Otomatis dari Ngobrol, Studio &amp; Voice — tugas kompleks muncul sendiri di sini,
          tanpa perlu dibuat manual.
        </p>
      </div>

      <ScheduledTasksPanel />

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
        {filteredTasks.length === 0 ? (
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="lg:col-span-12 p-6 rounded-2xl border text-center space-y-2 nawak-card-surface"
          >
            <div
              style={{
                backgroundColor: 'var(--md-primary-container)',
                color: 'var(--md-on-primary-container)',
              }}
              className="mx-auto w-11 h-11 rounded-2xl flex items-center justify-center"
            >
              <Bot className="w-5 h-5" />
            </div>
            {tasks.length === 0 ? (
              <>
                <div className="font-display font-semibold text-base">Belum ada tugas</div>
                <p
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-sm max-w-md mx-auto"
                >
                  Tugas muncul otomatis di sini saat kamu meminta hal kompleks, memakai @skill
                  atau tool di Ngobrol, bekerja di Studio, atau memberi perintah lewat Voice.
                  Sapaan dan obrolan ringan tidak dibuatkan tugas — jadi kalau halaman ini
                  kosong, itu normal.
                </p>
              </>
            ) : (
              <>
                <div className="font-display font-semibold text-base">
                  Tidak ada tugas dengan status {TASK_STATUS_LABELS[statusFilter] ?? statusFilter}
                </div>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">
                  Coba pilih filter status lain di atas.
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="lg:col-span-5 space-y-2.5">
              {filteredTasks.map((tk) => {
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
                      {tk.originSurface} → {tk.destination} ·{' '}
                      {TASK_STATUS_LABELS[tk.status] ?? tk.status}
                    </div>
                    <div className="font-display font-semibold text-sm">{tk.title}</div>
                    <div className="text-xs opacity-70">
                      {modeLabel(tk)}
                      {tk.currentStage && ACTIVE_STATUSES.includes(tk.status)
                        ? ` · ${agentStageLabel(tk.currentStage)}`
                        : ''}{' '}
                      · {tk.updatedAt ?? tk.createdAt}
                    </div>
                  </button>
                );
              })}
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
                    <div
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium"
                    >
                      <span>
                        Asal: {selectedTask.originSurface} · Tujuan: {selectedTask.destination} ·{' '}
                        {TASK_STATUS_LABELS[selectedTask.status] ?? selectedTask.status}
                      </span>
                      <span
                        style={{
                          backgroundColor: 'var(--md-primary-container)',
                          color: 'var(--md-on-primary-container)',
                        }}
                        className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                      >
                        {modeLabel(selectedTask)}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold">{selectedTask.title}</h2>
                    <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">
                      “{selectedTask.prompt}”
                    </p>
                  </div>

                  {selectedTask.errorMessage && (
                    <div
                      style={{
                        backgroundColor: 'var(--md-error-container)',
                        color: 'var(--md-on-error-container)',
                        borderColor: 'var(--md-error)',
                      }}
                      className="p-3.5 rounded-2xl border flex items-start gap-2.5 text-sm"
                      role="alert"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{selectedTask.errorMessage}</span>
                    </div>
                  )}

                  {selectedTask.status === 'Waiting for approval' && (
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
                          Setujui &amp; Lanjutkan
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

                  {/* Indikator hidup: tier mode + tahap berjalan tugas terpilih */}
                  <div className="space-y-2.5">
                    <div
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                      }}
                      className="flex rounded-full border p-1"
                      role="img"
                      aria-label={`Mode ${modeLabel(selectedTask)}`}
                    >
                      {TIERS.map(({ mode, label, Icon }) => {
                        const tierActive = activeTier(selectedTask).mode === mode;
                        return (
                          <div
                            key={mode}
                            aria-hidden="true"
                            style={
                              tierActive
                                ? {
                                    backgroundColor: 'var(--md-primary)',
                                    color: 'var(--md-on-primary)',
                                  }
                                : { color: 'var(--md-on-surface-variant)', opacity: 0.55 }
                            }
                            className="flex-1 min-h-[36px] rounded-full flex items-center justify-center gap-1.5 text-xs font-semibold m3-transition"
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {label}
                          </div>
                        );
                      })}
                    </div>

                    {stages.length > 0 && (
                      <div className="flex flex-wrap items-center gap-y-1.5">
                        {stages.map((stage, i) => (
                          <React.Fragment key={stage.role}>
                            {i > 0 && (
                              <ChevronRight
                                style={{ color: 'var(--md-on-surface-variant)', opacity: 0.4 }}
                                className="w-3.5 h-3.5 mx-0.5 shrink-0"
                              />
                            )}
                            <span
                              style={
                                stage.state === 'active'
                                  ? {
                                      backgroundColor: 'var(--md-primary-container)',
                                      color: 'var(--md-on-primary-container)',
                                    }
                                  : stage.state === 'waiting'
                                    ? {
                                        backgroundColor: 'var(--md-warning-container)',
                                        color: 'var(--md-on-warning-container)',
                                      }
                                    : stage.state === 'error'
                                      ? {
                                          backgroundColor: 'var(--md-error-container)',
                                          color: 'var(--md-on-error-container)',
                                        }
                                      : {
                                          color: 'var(--md-on-surface-variant)',
                                          opacity: stage.state === 'done' ? 0.75 : 0.4,
                                        }
                              }
                              className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full ${
                                stage.state === 'active' || stage.state === 'waiting'
                                  ? 'font-semibold'
                                  : 'font-medium'
                              }`}
                            >
                              {stage.state === 'done' ? (
                                <Check className="w-3 h-3 shrink-0" />
                              ) : stage.state === 'error' ? (
                                <XCircle className="w-3 h-3 shrink-0" />
                              ) : (
                                <span
                                  style={{
                                    backgroundColor:
                                      stage.state === 'active'
                                        ? 'var(--md-primary)'
                                        : stage.state === 'waiting'
                                          ? 'var(--md-warning)'
                                          : 'var(--md-on-surface-variant)',
                                  }}
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    stage.state === 'active' ? 'animate-pulse' : ''
                                  }`}
                                />
                              )}
                              {agentStageLabel(stage.role)}
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}

                    {latestTimelineEntry && (
                      <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                        {latestTimelineEntry.action}
                        {latestTimelineEntry.timestamp ? (
                          <span className="tabular-nums"> · {latestTimelineEntry.timestamp}</span>
                        ) : null}
                      </p>
                    )}
                  </div>

                  {/* Plan Steps */}
                  {selectedTask.planSteps.length > 0 && (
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
                  )}

                  {/* Agent Timeline ringkas */}
                  {selectedTask.agentTimeline.length > 0 && (
                    <div className="space-y-1">
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="text-xs font-semibold pb-1"
                      >
                        Linimasa Aktivitas Agent
                      </div>
                      {selectedTask.agentTimeline.map((ag) => (
                        <div key={ag.id} className="flex items-start gap-2.5 text-xs py-1">
                          <span
                            style={{
                              backgroundColor:
                                ag.state === 'done'
                                  ? 'var(--md-success)'
                                  : ag.state === 'error'
                                    ? 'var(--md-error)'
                                    : ag.state === 'waiting'
                                      ? 'var(--md-warning)'
                                      : 'var(--md-primary)',
                              opacity: ag.state === 'done' ? 0.6 : 1,
                            }}
                            className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${
                              ag.state === 'active' ? 'animate-pulse' : ''
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <span className="font-semibold">{agentStageLabel(ag.agent)}</span>
                            <span style={{ color: 'var(--md-on-surface-variant)' }}>
                              {' — '}
                              {ag.action}
                            </span>
                          </div>
                          <span
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="tabular-nums shrink-0"
                          >
                            {ag.timestamp}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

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
                    {canRetry && (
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
                    )}
                    {canCancel && (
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
          </>
        )}
      </div>
    </div>
  );
};
