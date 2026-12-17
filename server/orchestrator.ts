import crypto from 'node:crypto';
import { retrieveOptInMemories } from './memoryStore.ts';
import { generateChatCompletion } from './omnirouteClient.ts';
import { enrichSystemInstructionWithSuggestion } from './promptEngine.ts';
import { planSkillActivation, renderSkillActivationContext, type SkillActivationPlan } from './skillActivation.ts';
import { resolveIndividualSkills } from './aasSkillResolver.ts';
import {
  hasRegionalOrWalikanMarkers,
  normalizeRegionalAndTypoPrompt,
  pickBestAutoTemplate,
  scrubInternalText,
} from './reasoningEngine.ts';
import { dataStore } from './store.ts';
import { runLiveWebResearch } from './webSearch.ts';

export type ExecutionMode = 'fast_agent' | 'agentic_full' | 'nawak_clone_11_stage';

export interface OrchestratorStepTrace {
  agent:
    | 'Intent Analyst'
    | 'Voice Interface Agent'
    | 'Orchestrator'
    | 'Planner'
    | 'Ngobrol Specialist'
    | 'Studio Engineer'
    | 'Research Agent'
    | 'Memory & Context Agent'
    | 'QA Reviewer';
  action: string;
  status: 'done' | 'skipped' | 'retried' | 'failed';
  durationMs: number;
}

export interface OrchestratorRunResult {
  runId: string;
  executionMode: ExecutionMode;
  maxAgentLoops: number;
  loopsUsed: number;
  qaApproved: boolean;
  qaNotes: string[];
  output: string;
  citations?: Array<{ title: string; url: string; domain: string; snippet: string; verified: boolean }>;
  routeSource: string;
  usedMemoryCount: number;
  appliedTemplateSlug?: string | null;
  skillActivation?: SkillActivationPlan;
  trace: OrchestratorStepTrace[];
}

const SECRET_LEAK_REGEX = /(ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,})/;

export function buildContextualStudioSteps(
  prompt: string,
  executionMode?: ExecutionMode
): string[] {
  const lower = prompt.toLowerCase();
  if (
    executionMode === 'nawak_clone_11_stage' ||
    /(\bnawak\s*clone\b|\breplica\b|\bklon\b|duplikasi\s*ui|clone\s*ui)/.test(lower)
  ) {
    return [
      '01 Recon · Memetakan struktur & komponen target...',
      '02 Architect · Merancang arsitektur antarmuka & data...',
      '03 Design System · Menentukan palet, tema & tipografi...',
      '04 Layout · Menyusun kerangka grid & navigasi...',
      '05 Components · Membangun elemen UI interaktif...',
      '06 State & Flow · Menghubungkan interaksi pengguna...',
      '07 Responsive · Menyelaraskan tampilan mobile & desktop...',
      '08 Content · Mengisi data nyata & salinan lokal...',
      '09 QA Check · Memeriksa konsistensi & aksesibilitas...',
      '10 Polish · Menyempurnakan detail & transisi...',
      '11 Deploy · Menyiapkan pratinjau siap coba...',
    ];
  }
  if (/android|kotlin|compose|jetpack|apk|material 3/.test(lower)) {
    return [
      'Merancang arsitektur Jetpack Compose...',
      'Menulis screen Material 3 & state...',
      'Memeriksa struktur kode & kesiapan build...',
    ];
  }
  if (/game|2d|canvas|arcade|platformer|puzzle|tetris|snake/.test(lower)) {
    return [
      'Merancang loop permainan & kontrol...',
      'Menulis mekanik, fisika & tampilan kanvas...',
      'Menguji skor & responsivitas layar...',
    ];
  }
  if (/kasir|pos|toko|e-?commerce|keranjang|invoice|belanja/.test(lower)) {
    return [
      'Menyusun layout & state keranjang...',
      'Membangun UI responsif & alur transaksi...',
      'Validasi interaksi & tampilan mobile...',
    ];
  }
  if (/dashboard|admin|grafik|analitik|tabel|laporan/.test(lower)) {
    return [
      'Merancang struktur metrik & navigasi...',
      'Membangun komponen kartu & tabel data...',
      'Memeriksa kontras tema & responsivitas...',
    ];
  }
  if (/sql|database|schema|api|backend|server/.test(lower)) {
    return [
      'Menganalisis entitas & relasi data...',
      'Menyusun skema, endpoint & validasi...',
      'Meninjau keamanan & kesiapan integrasi...',
    ];
  }
  return [
    'Menganalisis kebutuhan & struktur proyek...',
    'Membangun kode & tampilan interaktif...',
    'Memeriksa kerapian & kesiapan pratinjau...',
  ];
}

function detectModeLocally(prompt: string, requestedMode?: string): {
  mode: ExecutionMode;
  intent: 'ngobrol' | 'studio' | 'research' | 'voice';
} {
  const normalized = normalizeRegionalAndTypoPrompt(prompt);
  const lower = normalized.toLowerCase();
  if (requestedMode === 'voice') return { mode: 'fast_agent', intent: 'voice' };
  if (
    requestedMode === 'research' ||
    /(riset mendalam|cari di web|carikan\s+(?:info|informasi|wisata|tempat|berita|referensi)|sumber terbaru|referensi valid|bandingkan berita|@risetweb)/.test(
      lower
    )
  ) {
    return { mode: 'agentic_full', intent: 'research' };
  }
  if (
    requestedMode === 'studio' ||
    /(bangun aplikasi|buatkan aplikasi|buatkan apk|aplikasi kasir|buatkan website|proyek studio|android apk|refactor|arsitektur|\bnawak\s*clone\b|\breplica\b|\bklon\b|clone\s*ui|@studiobuilder)/.test(
      lower
    )
  ) {
    return { mode: 'agentic_full', intent: 'studio' };
  }
  return { mode: 'fast_agent', intent: 'ngobrol' };
}

function runIndependentQaReview(output: string, intent: string): { approved: boolean; notes: string[] } {
  const notes: string[] = [];
  if (!output.trim() || output.trim().length < 20) {
    notes.push('Output terlalu pendek untuk lolos validasi QA.');
    return { approved: false, notes };
  }
  if (SECRET_LEAK_REGEX.test(output)) {
    notes.push('Terdeteksi pola kredensial sensitif — output diblokir demi keamanan.');
    return { approved: false, notes };
  }
  if (intent === 'studio' && !/(langkah|file|struktur|build|komponen|```)/i.test(output)) {
    notes.push('Output Studio perlu mencakup struktur file atau langkah teknis.');
    return { approved: false, notes };
  }
  notes.push('Validasi keamanan & kelengkapan output lolos QA Reviewer.');
  return { approved: true, notes };
}

export async function runMultiAgentOrchestrator(params: {
  userId: string;
  prompt: string;
  requestedMode?: 'ngobrol' | 'studio' | 'research' | 'voice';
  executionMode?: ExecutionMode;
  onPhase?: (phase: 'orchestrator' | 'planner' | 'specialist' | 'qa') => void;
}): Promise<OrchestratorRunResult> {
  const runId = `run_${crypto.randomUUID().slice(0, 10)}`;
  const trace: OrchestratorStepTrace[] = [];

  const tIntent = Date.now();
  const localDetect = detectModeLocally(params.prompt, params.requestedMode);
  const mode: ExecutionMode =
    params.executionMode === 'nawak_clone_11_stage'
      ? 'nawak_clone_11_stage'
      : localDetect.mode;
  const intent = params.executionMode === 'nawak_clone_11_stage' ? 'studio' : localDetect.intent;
  const initialSkillPlan = planSkillActivation(params.prompt, intent);
  const skillResolution = await resolveIndividualSkills(initialSkillPlan, params.prompt);
  const skillActivation = skillResolution.plan;
  const skillActivationContext = [
    renderSkillActivationContext(skillActivation),
    skillResolution.context,
  ].filter(Boolean).join('\n\n');
  trace.push({
    agent: intent === 'voice' ? 'Voice Interface Agent' : 'Intent Analyst',
    action: `Klasifikasi lokal → mode ${mode} (${intent}).`,
    status: 'done',
    durationMs: Math.max(1, Date.now() - tIntent),
  });
  if (skillActivation.telemetry && skillActivation.quality) {
    const { telemetry, quality } = skillActivation;
    trace.push({
      agent: 'Planner',
      action: `Skill Intelligence: stack=${quality.stack}; selected=${telemetry.selectedCount}; loaded=${telemetry.loadedCount}; failed=${telemetry.failedCount}; excluded=${telemetry.excludedCount}; conflicts=${telemetry.conflictCount}; compatibility=${quality.compatibilityScore}%.`,
      status: quality.status === 'degraded' ? 'retried' : 'done',
      durationMs: 1,
    });
    trace.push({
      agent: 'QA Reviewer',
      action: quality.conflicts.length > 0
        ? `Skill guidance ditahan karena konflik instruksi: ${quality.conflicts.join(' ')}`
        : quality.excludedSkillIds.length > 0
          ? `QA skill compatibility mengecualikan: ${quality.excludedSkillIds.join(', ')}.`
          : 'QA skill compatibility dan batasan aktivasi lolos pemeriksaan.',
      status: quality.status === 'warning' ? 'retried' : quality.status === 'degraded' ? 'skipped' : 'done',
      durationMs: 1,
    });
  }

  const isRegionalOrWalikan = hasRegionalOrWalikanMarkers(params.prompt);
  const autoTemplate = await pickBestAutoTemplate({
    prompt: params.prompt,
    intent: intent === 'studio' ? 'studio' : intent === 'research' ? 'research' : 'chat',
    surface: intent === 'studio' ? 'STUDIO' : 'NGOBROL',
  });
  const baseSystemPrompt = isRegionalOrWalikan
    ? 'Kamu adalah NawakAi yang akrab, hangat, dan paham bahasa daerah Indonesia (Jawa, Sunda, Betawi) serta Bahasa Walikan Malangan (mis. nawak=kawan, sam=mas, kera=arek/anak, ngalam=Malang, ayas=saya, umak=kamu, kadit=tidak, utab=Batu, kane=enak, ipok=kopi, nakam=makan, olib=beli, halokes=sekolah, helom=pulang, utub=butuh). Jawab tepat sasaran dalam bahasa Indonesia yang jernih dengan sentuhan ramah "nawak" secukupnya tanpa berlebihan atau mengorbankan akurasi fakta. Jangan menyebut istilah internal backend atau variabel server.'
    : 'Kamu adalah NawakAi. Pahami bahasa Indonesia santai, typo ringan, bahasa daerah (Jawa/Sunda/Betawi), maupun Bahasa Walikan Malangan. Jawab dalam bahasa Indonesia natural dan jangan menyebut istilah internal backend atau variabel server.';
  const enrichedSystem = await enrichSystemInstructionWithSuggestion({
    autoTemplate,
    systemInstruction: baseSystemPrompt,
    skillActivationContext,
  });

  // Opt-in Memory Agent (never reads unless user explicitly opted in)
  const tMem = Date.now();
  const memories = retrieveOptInMemories(params.userId, params.prompt, 3);
  if (memories.length > 0) {
    trace.push({
      agent: 'Memory & Context Agent',
      action: `Menyertakan ${memories.length} konteks memory opt-in.`,
      status: 'done',
      durationMs: Math.max(1, Date.now() - tMem),
    });
  }
  const memoryBlock =
    memories.length > 0
      ? `\n\n[Konteks preferensi pengguna opt-in:\n${memories.map((m) => `- ${m.content}`).join('\n')}]`
      : '';

  if (mode === 'fast_agent') {
    const tSpec = Date.now();
    const res = await generateChatCompletion({
      userId: params.userId,
      prompt: `${params.prompt}${memoryBlock}`,
      systemInstruction: enrichedSystem.systemInstruction || undefined,
      comboTier: 'combo-fast',
      templateSlug: enrichedSystem.appliedTemplateSlug,
    });
    const cleanText = scrubInternalText(res.text);
    trace.push({
      agent: 'Ngobrol Specialist',
      action: `Eksekusi jalur cepat; pack AAS: ${skillActivation.selectedPacks.map((pack) => pack.packId).join(', ') || 'none'}; skill individual: ${skillActivation.individualSkillIds.join(', ') || 'none'} (Planner multi-agent dilewati).`,
      status: 'done',
      durationMs: Math.max(1, Date.now() - tSpec),
    });

    return {
      runId,
      executionMode: 'fast_agent',
      maxAgentLoops: 1,
      loopsUsed: 1,
      qaApproved: !SECRET_LEAK_REGEX.test(cleanText),
      qaNotes: ['Jalur cepat selesai tanpa loop tambahan.'],
      output: SECRET_LEAK_REGEX.test(cleanText) ? '[Output disensor oleh proteksi keamanan]' : cleanText,
      routeSource: res.routeSource,
      usedMemoryCount: memories.length,
      appliedTemplateSlug: enrichedSystem.appliedTemplateSlug,
      skillActivation,
      trace,
    };
  }

  // agentic_full: Orchestrator -> Planner -> Specialist -> QA Reviewer (maxAgentLoops: 5)
  params.onPhase?.('orchestrator');
  const maxAgentLoops = 5;
  const tOrch = Date.now();
  trace.push({
    agent: 'Orchestrator',
    action: `Memulai koordinasi multi-agen untuk tugas ${intent}.`,
    status: 'done',
    durationMs: Math.max(1, Date.now() - tOrch),
  });

  params.onPhase?.('planner');
  const tPlan = Date.now();
  trace.push({
    agent: 'Planner',
    action:
      intent === 'studio'
        ? `Menyusun rencana struktur file, verifikasi keamanan, dan build; pack AAS: ${skillActivation.selectedPacks.map((pack) => pack.packId).join(', ') || 'none'}; skill dimuat: ${skillActivation.individualSkillIds.join(', ') || 'none'}.`
        : `Menyusun rencana pencarian web, sintesis temuan, dan sitasi; pack AAS: ${skillActivation.selectedPacks.map((pack) => pack.packId).join(', ') || 'none'}; skill dimuat: ${skillActivation.individualSkillIds.join(', ') || 'none'}.`,
    status: 'done',
    durationMs: Math.max(1, Date.now() - tPlan),
  });

  let output = '';
  let routeSource = 'local-safe';
  let citations: OrchestratorRunResult['citations'];
  let qaResult = { approved: false, notes: [] as string[] };
  let loopsUsed = 0;
  const isNawakClone =
    mode === 'nawak_clone_11_stage' ||
    /(\bnawak\s*clone\b|\breplica\b|\bklon\b|duplikasi\s*ui|clone\s*ui)/i.test(params.prompt);

  while (loopsUsed < maxAgentLoops && !qaResult.approved) {
    loopsUsed += 1;
    const tSpec = Date.now();
    params.onPhase?.('specialist');

    if (intent === 'research') {
      const research = await runLiveWebResearch({ userId: params.userId, query: params.prompt });
      output = scrubInternalText(research.summary);
      citations = research.citations;
      routeSource = research.routeSource;
      trace.push({
        agent: 'Research Agent',
        action: `Riset web percobaan #${loopsUsed} (${research.citations.length} sitasi).`,
        status: loopsUsed > 1 ? 'retried' : 'done',
        durationMs: Math.max(1, Date.now() - tSpec),
      });
    } else {
      const cloneGuidance = isNawakClone
        ? '\n\n[Mode Nawak Clone 11 Tahap: Rangkum hasil 11 tahap (01 Recon, 02 Architect, 03 Design System, 04 Layout, 05 Components, 06 State & Flow, 07 Responsive, 08 Content, 09 QA Check, 10 Polish, 11 Deploy) lalu berikan implementasi aplikasi web lengkap dan interaktif dalam satu blok ```html (HTML + CSS + JS) agar langsung bisa dicoba di Preview, ditambah blok ```css atau ```js terpisah bila membantu struktur proyek.]'
        : '';
      const studioGuidance =
        intent === 'studio'
          ? `\n\n[Instruksi NawakStudio: Balas ringkas dalam bahasa Indonesia dan sertakan kode lengkap siap pakai dalam code block. Untuk Web/PWA/Game 2D sertakan satu blok \`\`\`html yang utuh dan interaktif (HTML + CSS + JS). Untuk Android sertakan blok \`\`\`kotlin Jetpack Compose Material 3 dengan nama Composable dan layar nyata.]${cloneGuidance}`
          : '';
      const res = await generateChatCompletion({
        userId: params.userId,
        prompt: `${params.prompt}${memoryBlock}${studioGuidance}${
          loopsUsed > 1 ? '\n\n[Perbaikan QA: Sertakan struktur file atau langkah teknis konkret.]' : ''
        }`,
        systemInstruction: enrichedSystem.systemInstruction || undefined,
        comboTier: 'combo-builder',
        templateSlug: enrichedSystem.appliedTemplateSlug,
      });
      output = scrubInternalText(res.text);
      routeSource = res.routeSource;
      trace.push({
        agent: 'Studio Engineer',
        action: `Penyusunan solusi teknis percobaan #${loopsUsed}.`,
        status: loopsUsed > 1 ? 'retried' : 'done',
        durationMs: Math.max(1, Date.now() - tSpec),
      });
    }

    params.onPhase?.('qa');
    const tQa = Date.now();
    qaResult = runIndependentQaReview(output, intent);
    trace.push({
      agent: 'QA Reviewer',
      action: qaResult.notes.join(' '),
      status: qaResult.approved ? 'done' : 'retried',
      durationMs: Math.max(1, Date.now() - tQa),
    });

    if (qaResult.approved || routeSource === 'local-safe') break;
  }

  await dataStore.addAuditLog({
    user_id: params.userId,
    job_id: null,
    operation: `orchestrator.${mode}.${intent}`,
    route_source: routeSource,
    model_name: null,
    latency_ms: trace.reduce((sum, s) => sum + s.durationMs, 0),
    status: qaResult.approved ? 'ok' : 'fallback',
    error_code: null,
    template_slug: enrichedSystem.appliedTemplateSlug,
  });

  const finalCleanOutput = scrubInternalText(output);
  return {
    runId,
    executionMode: mode,
    maxAgentLoops,
    loopsUsed,
    qaApproved: qaResult.approved,
    qaNotes: qaResult.notes,
    output: SECRET_LEAK_REGEX.test(finalCleanOutput)
      ? '[Output disensor oleh QA Reviewer]'
      : finalCleanOutput,
    citations,
    routeSource,
    usedMemoryCount: memories.length,
    appliedTemplateSlug: enrichedSystem.appliedTemplateSlug,
    skillActivation,
    trace,
  };
}
