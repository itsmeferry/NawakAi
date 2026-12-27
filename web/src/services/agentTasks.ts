import type {
  AgentRole,
  ComposerToolMode,
  ExecutionMode,
  RoutingDestination,
  SharedTask,
  TaskRetryPayload,
  TaskStatus,
} from '../types/nawakai';

/**
 * Registry tugas NawakAgent.
 *
 * Satu-satunya sumber tugas adalah event nyata dari NawakNgobrol,
 * NawakStudio, dan NawakVoice. Modul ini murni (tanpa timer/simulasi):
 * permukaan melaporkan lifecycle asli, halaman NawakAgent hanya membaca.
 */

export const SAMPLE_TASK_IDS = new Set(['task-voice-caption', 'task-studio-android']);

export const AGENT_TIER_LABELS: Record<ExecutionMode, string> = {
  fast_agent: 'NawakAgent · Tier 1 Cepat',
  thinking_agent: 'NawakAgent · Tier 2 Berpikir',
  agentic_full: 'NawakAgent · Tier 3 Agentik',
};

export function agentTierLabel(mode?: ExecutionMode): string {
  return AGENT_TIER_LABELS[mode ?? 'fast_agent'];
}

export const ACTIVE_TASK_STATUSES: TaskStatus[] = [
  'Queued',
  'Planning',
  'Running',
  'Waiting for approval',
];

export function isApprovalBlocked(task?: SharedTask | null): boolean {
  return Boolean(task && (task.status === 'Waiting for approval' || task.requiresApproval));
}

export function isActiveTaskStatus(status: TaskStatus): boolean {
  return ACTIVE_TASK_STATUSES.includes(status);
}

/**
 * Tugas otomatis hanya untuk pekerjaan nyata: Tier 2 (kompleks/tool/
 * @skill/lampiran) selalu, Tier 1 bila prompt cukup berisi. Sapaan/ack
 * Tier 0 tidak pernah dibuatkan tugas.
 */
export function shouldTrackAgentTask(params: {
  tier: 0 | 1 | 2;
  prompt: string;
  toolMode?: ComposerToolMode | string | null;
  hasSkillMention?: boolean;
  hasActiveSkill?: boolean;
  attachmentsCount?: number;
}): boolean {
  if (params.tier === 0) return false;
  if (params.toolMode || params.hasSkillMention || params.hasActiveSkill) return true;
  if ((params.attachmentsCount ?? 0) > 0) return true;
  if (params.tier === 2) return true;
  return params.prompt.trim().length >= 40;
}

/** Buang tugas contoh bawaan versi lama dari data tersimpan. */
export function sanitizeStoredTasks(tasks: unknown): SharedTask[] {
  if (!Array.isArray(tasks)) return [];
  return tasks.filter(
    (t): t is SharedTask =>
      Boolean(t) &&
      typeof (t as SharedTask).id === 'string' &&
      !SAMPLE_TASK_IDS.has((t as SharedTask).id)
  );
}

/**
 * Isolasi per-UID: tugas ber-owner hanya terlihat owner-nya. Tugas lama
 * tanpa owner (sebelum registry ini) hanya terlihat saat belum login,
 * agar tidak bocor ke akun lain di perangkat yang sama.
 */
export function visibleTasksForOwner(tasks: SharedTask[], ownerUid: string | null): SharedTask[] {
  if (!ownerUid) return tasks.filter((t) => !t.ownerUid);
  return tasks.filter((t) => t.ownerUid === ownerUid);
}

export interface AgentTaskEvent {
  status?: TaskStatus;
  stage?: AgentRole;
  action?: string;
  executionMode?: ExecutionMode;
  planSteps?: { label: string; done: boolean }[];
  errorMessage?: string;
  requiresApproval?: boolean;
  approvalReason?: string;
  conversationId?: string;
  projectId?: string;
  artifactId?: string;
  /** Hanya retry/approve eksplisit pengguna yang boleh membuka lagi. */
  reopen?: boolean;
  approved?: boolean;
}

const nowLabel = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function createAgentTask(params: {
  id: string;
  title: string;
  prompt: string;
  originSurface: SharedTask['originSurface'];
  destination: RoutingDestination;
  ownerUid: string | null;
  executionMode?: ExecutionMode;
  toolMode?: ComposerToolMode | null;
  conversationId?: string;
  projectId?: string;
  planSteps?: string[];
  requiresApproval?: boolean;
  approvalReason?: string;
  initialStage?: AgentRole;
  initialAction?: string;
  retryPayload?: TaskRetryPayload;
}): SharedTask {
  const waiting = Boolean(params.requiresApproval);
  const stage = params.initialStage ?? 'Intent Analyst';
  return {
    id: params.id,
    title: params.title,
    prompt: params.prompt,
    originSurface: params.originSurface,
    destination: params.destination,
    status: waiting ? 'Waiting for approval' : 'Queued',
    createdAt: `Hari ini, ${nowLabel()}`,
    updatedAt: nowLabel(),
    ownerUid: params.ownerUid ?? undefined,
    requiresApproval: waiting,
    approvalReason: params.approvalReason,
    planSteps: (params.planSteps ?? []).map((label) => ({ label, done: false })),
    agentTimeline: [
      {
        id: `ag-${params.id}-0`,
        agent: stage,
        action:
          params.initialAction ??
          (waiting
            ? 'Menunggu persetujuan sebelum NawakAgent menjalankan tugas.'
            : 'Tugas diterima NawakAgent dan masuk antrean.'),
        timestamp: nowLabel(),
        state: waiting ? 'waiting' : 'active',
      },
    ],
    executionMode: params.executionMode,
    toolMode: params.toolMode ?? undefined,
    currentStage: stage,
    conversationId: params.conversationId,
    projectId: params.projectId,
    retryPayload: params.retryPayload,
  };
}

/**
 * Terapkan event lifecycle nyata ke tugas. Status terminal tidak bisa
 * dihidupkan lagi oleh event telat (mis. selesai lalu event berjalan
 * dari stream lama) — kecuali retry membuat tugas baru.
 */
export function applyAgentTaskEvent(task: SharedTask, event: AgentTaskEvent): SharedTask {
  const terminal =
    task.status === 'Completed' || task.status === 'Failed' || task.status === 'Cancelled';
  if (terminal && !event.reopen && event.status && event.status !== task.status) return task;
  if (isApprovalBlocked(task) && !event.approved && event.status && event.status !== 'Waiting for approval' && event.status !== 'Cancelled') return task;

  const status = event.status ?? task.status;
  const stage = event.stage ?? task.currentStage;
  const timeline = event.action
    ? [
        ...task.agentTimeline.map((a) =>
          a.state === 'active' || a.state === 'waiting'
            ? { ...a, state: 'done' as const }
            : a
        ),
        {
          id: `ag-${task.id}-${task.agentTimeline.length}`,
          agent: stage ?? 'Orchestrator',
          action: event.action,
          timestamp: nowLabel(),
          state:
            status === 'Completed'
              ? ('done' as const)
              : status === 'Failed' || status === 'Cancelled'
                ? ('error' as const)
                : status === 'Waiting for approval'
                  ? ('waiting' as const)
                  : ('active' as const),
        },
      ]
    : task.agentTimeline;

  return {
    ...task,
    status,
    updatedAt: nowLabel(),
    currentStage: stage,
    executionMode: event.executionMode ?? task.executionMode,
    planSteps: event.planSteps ?? task.planSteps,
    agentTimeline: timeline,
    errorMessage:
      event.errorMessage ?? (status === 'Failed' ? task.errorMessage : undefined),
    requiresApproval: event.requiresApproval ?? (status === 'Waiting for approval'),
    approvalReason: event.approvalReason ?? task.approvalReason,
    conversationId: event.conversationId ?? task.conversationId,
    projectId: event.projectId ?? task.projectId,
    artifactId: event.artifactId ?? task.artifactId,
  };
}

/**
 * Rekonsiliasi saat aplikasi dibuka: tugas Queued/Planning/Running dari
 * sesi lama tidak punya eksekusi hidup lagi, jadi tandai Failed terminal
 * (bisa dijalankan ulang) — bukan Running selamanya. Waiting for approval
 * tetap hidup karena masih bisa disetujui pengguna.
 */
export function reconcileStaleTasks(tasks: SharedTask[]): SharedTask[] {
  return tasks.map((task) => {
    if (task.status !== 'Queued' && task.status !== 'Planning' && task.status !== 'Running') return task;
    return {
      ...task,
      status: 'Failed' as const,
      updatedAt: nowLabel(),
      errorMessage: 'Eksekusi terputus saat aplikasi ditutup. Jalankan ulang untuk mencoba lagi.',
      agentTimeline: [
        ...task.agentTimeline.map((a) => a.state === 'active' ? { ...a, state: 'done' as const } : a),
        { id: `ag-${task.id}-${task.agentTimeline.length}`, agent: task.currentStage ?? 'Orchestrator', action: 'Sesi sebelumnya berakhir sebelum tugas selesai; tugas ditandai gagal agar bisa dijalankan ulang.', timestamp: nowLabel(), state: 'error' as const },
      ],
    };
  });
}
