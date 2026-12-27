import type { AttachmentItem, ComposerToolMode } from '../types/nawakai';
import {
  resolveActiveSkillDispatch,
  type ActiveSkillDispatch,
} from '../data/skillRegistry';
import {
  decideNgobrolDispatch,
  type ExecutionMode,
  type NgobrolDispatchDecision,
} from './intentRouter';
import {
  classifyWorkflow,
  type ClassifyWorkflowOptions,
  type WorkflowRouteDecision,
} from './workflowRouter';

export interface NgobrolRoute {
  decision: WorkflowRouteDecision;
  dispatch: NgobrolDispatchDecision;
  executionMode: ExecutionMode;
  skillDispatch: ActiveSkillDispatch | null;
  /** Tool mode efektif: pilihan eksplisit pengguna selalu menang. */
  effectiveToolMode: ComposerToolMode | null;
  prompt: string;
  destination: NgobrolDispatchDecision['destination'];
  requiresApproval: boolean;
  attachments?: AttachmentItem[];
  memoryOptIn?: boolean;
  workflowOptions: ClassifyWorkflowOptions;
}

/**
 * Mode alat composer bersifat sekali pakai. Prioritas saat kirim:
 * 1. @mention yang baru diketik selalu menang atas mode lama yang tertinggal.
 * 2. Lampiran dokumen (pdf/doc/code) membatalkan mode media lama
 *    (video/gambar) — dokumen yang dilampirkan adalah intent eksplisit.
 * 3. Selain itu mode aktif yang dipilih pengguna dipakai untuk pesan ini,
 *    lalu dibersihkan pemanggil setelah terkirim.
 */
export function resolveComposerToolMode(params: {
  activeToolMode: ComposerToolMode | null;
  detectedMode: ComposerToolMode | null;
  attachments?: AttachmentItem[];
}): ComposerToolMode | null {
  if (params.detectedMode) return params.detectedMode;
  const hasDocument = (params.attachments ?? []).some((a) => a.type !== 'image');
  if (hasDocument && (params.activeToolMode === 'video' || params.activeToolMode === 'image')) {
    return null;
  }
  return params.activeToolMode;
}

const SKILL_INTENT_TOOL_MODES: Partial<Record<string, ComposerToolMode>> = {
  research: 'research',
  image: 'image',
  video: 'video',
  pdf: 'pdf',
  summarize: 'summarize',
  studio: 'studio',
  task_plan: 'task_plan',
  // Canvas/learning diteruskan ke tool mode efektif (dulu dibuang),
  // sehingga intent planner/skill tidak hilang di tengah jalan.
  canvas: 'canvas',
  learning: 'learning',
};

/**
 * Satu pintu keputusan NawakNgobrol: tier/workflow (classifyWorkflow),
 * mode/dispatch (decideNgobrolDispatch), dan metadata skill aktif
 * diselesaikan sekali di sini. workflowRouter tetap diekspor untuk
 * NawakVoice/NawakStudio yang punya kebutuhan sendiri.
 */
export function resolveNgobrolRoute(params: {
  prompt: string;
  toolMode?: ComposerToolMode | null;
  attachments?: AttachmentItem[];
  activeSkillId?: string | null;
  memoryOptIn?: boolean;
  workflowOptions?: Omit<ClassifyWorkflowOptions, 'toolMode' | 'attachments'>;
}): NgobrolRoute {
  const skillDispatch = resolveActiveSkillDispatch(params.activeSkillId);
  const effectiveToolMode =
    params.toolMode ??
    (skillDispatch
      ? SKILL_INTENT_TOOL_MODES[skillDispatch.reasoningIntent] ?? null
      : null);
  const workflowOptions: ClassifyWorkflowOptions = {
    ...params.workflowOptions,
    toolMode: effectiveToolMode,
    attachments: params.attachments,
  };
  const decision = classifyWorkflow(params.prompt, workflowOptions);
  const dispatch = decideNgobrolDispatch({
    prompt: params.prompt,
    // Skill aktif yang memetakan ke tool khusus memakai jalur tool itu;
    // canvas/learning diarahkan dispatch ke orchestrator Mode Berpikir.
    toolMode: effectiveToolMode,
    attachments: params.attachments,
    memoryOptIn: params.memoryOptIn,
    personalIntelligence: params.workflowOptions?.personalIntelligence,
  });
  const executionMode: ExecutionMode =
    dispatch.route === 'orchestrator_thinking'
      ? 'thinking_agent'
      : skillDispatch?.defaultExecutionMode === 'agentic_full' ||
          skillDispatch?.defaultExecutionMode === 'nawak_clone_11_stage'
        ? 'agentic_full'
        : dispatch.executionMode;
  return {
    decision,
    dispatch,
    executionMode,
    skillDispatch,
    effectiveToolMode,
    prompt: params.prompt,
    destination: dispatch.destination,
    requiresApproval: dispatch.requiresApproval,
    attachments: params.attachments,
    memoryOptIn: params.memoryOptIn,
    workflowOptions,
  };
}

/**
 * Setelah planner server: klasifikasi ulang hanya bila intent/tool mode
 * berubah material. Bila tidak, objek rute yang sama dikembalikan agar
 * keputusan awal dipakai ulang.
 */
export function refineNgobrolRoute(
  route: NgobrolRoute,
  planner: { intent?: string | null; normalizedPrompt?: string | null } | null,
  explicitToolMode?: ComposerToolMode | null
): NgobrolRoute {
  if (!planner) return route;
  const plannerToolMode =
    planner.intent && SKILL_INTENT_TOOL_MODES[planner.intent]
      ? SKILL_INTENT_TOOL_MODES[planner.intent] ?? null
      : null;
  const nextToolMode = explicitToolMode ?? route.effectiveToolMode ?? plannerToolMode;
  if (nextToolMode === route.effectiveToolMode) return route;
  const workflowOptions = { ...route.workflowOptions, toolMode: nextToolMode };
  const prompt = planner.normalizedPrompt || route.prompt;
  const dispatch = decideNgobrolDispatch({
    prompt,
    toolMode: nextToolMode,
    attachments: route.attachments,
    memoryOptIn: route.memoryOptIn,
    personalIntelligence: route.workflowOptions.personalIntelligence,
  });
  return {
    ...route,
    prompt,
    effectiveToolMode: nextToolMode,
    workflowOptions,
    dispatch,
    destination: dispatch.destination,
    requiresApproval: dispatch.requiresApproval,
    executionMode: dispatch.executionMode,
    decision: classifyWorkflow(prompt, workflowOptions),
  };
}
