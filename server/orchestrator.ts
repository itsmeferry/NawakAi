import crypto from 'node:crypto';
import { buildOptInMemoryBlock } from './memoryStore.ts';
import { generateChatCompletion, type VisionImage } from './omnirouteClient.ts';
import { enrichSystemInstructionWithSuggestion } from './promptEngine.ts';
import {
  detectCanvasLearningIntent,
  hasRegionalOrWalikanMarkers,
  isReformatOrCopyRequest,
  normalizeRegionalAndTypoPrompt,
  pickBestAutoTemplate,
  scrubInternalText,
  VERBATIM_REFORMAT_SYSTEM_RULE,
} from './reasoningEngine.ts';
import { dataStore } from './store.ts';
import { runLiveWebResearch } from './webSearch.ts';
import {
  annotateUnsupportedClaims,
  buildCitationRepairInstruction,
  finalizeVerifiedOutput,
  stripUnsupportedClaims,
  verifyOutput,
  type QaStatus,
} from './verifier.ts';
import { sanitizeHistory } from './inputSanitize.ts';
import { runResearchToolLoop, type ToolLoopDeps } from './toolLoop.ts';
import { shouldVerifyAnswer, verifyAnswerWithModel } from './answerVerifier.ts';
import {
  runParallelCandidates,
  shouldUseParallelCandidates,
} from './parallelCandidates.ts';
import { summarizedTurnCount } from './contextCompaction.ts';
import { recordRunSummary } from './runTelemetry.ts';
import { buildThinkingSummary, type ThinkingSummary } from './thinkingSummary.ts';

export type ExecutionMode =
  | 'fast_agent'
  | 'thinking_agent'
  | 'agentic_full'
  | 'nawak_clone_11_stage';
export type StudioEditIntent = 'CREATE_NEW' | 'MODIFY_EXISTING';

export interface ConversationHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ActiveProjectContext {
  projectTitle: string;
  activeFilePath: string;
  existingCode: string;
  fileList: string[];
}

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
  requestedExecutionMode?: ExecutionMode;
  requiresApproval: boolean;
  activeAgents?: string[];
  editIntent?: StudioEditIntent;
  maxAgentLoops: number;
  loopsUsed: number;
  qaApproved: boolean;
  qaStatus: QaStatus;
  qaNotes: string[];
  output: string;
  citations?: Array<{ title: string; url: string; domain: string; snippet: string; verified: boolean }>;
  routeSource: string;
  /** Gambar yang benar-benar dikirim ke penyedia vision (0 bila gagal). */
  visionImageCount?: number;
  usedMemoryCount: number;
  appliedTemplateSlug?: string | null;
  trace: OrchestratorStepTrace[];
  thinkingSummary: ThinkingSummary;
}

const MAX_HISTORY_TURNS = 14;
const MAX_HISTORY_TURN_CHARS = 8000;
const MAX_LAST_ASSISTANT_TURN_CHARS = 24000;
const MAX_EXISTING_CODE_CHARS = 26000;

const EXPLICIT_START_OVER_RE =
  /\b(buat\s+baru\s+dari\s+awal|bikin\s+baru\s+dari\s+awal|mulai\s+(?:baru|ulang)\s+dari\s+(?:awal|nol)|ganti\s+total\s+(?:konsep|desain|website|tema|aplikasi)|reset\s+(?:total|proyek|website|aplikasi)|buang\s+semua|start\s+(?:over|fresh)|create\s+from\s+scratch|rebuild\s+from\s+scratch|brand\s+new\s+website)\b/i;

const MODIFY_EXISTING_CUE_RE =
  /\b(tambahkan|tambah|tambahin|ubah|ubahin|ganti|gantiin|edit|sunting|perbaiki|benahi|rapihkan|rapikan|hapus|hilangkan|kurangi|geser|pindahkan|perbesar|perkecil|sesuaikan|perbarui|update|revisi|modifikasi|poles|selaraskan|lanjutkan|lanjut|copad|copas|format\s*ulang|salin\s*ulang|versi\s*markdown|buat\s+dalam\s+markdown|ubah\s+ke\s+markdown|warna|font|tipografi|menu|navigasi|navbar|header|footer|hero|tombol|button|kartu|card|section|bagian|contact\s*us|kontak|form|formulir|harga|produk|item|tersebut|ini|sebelumnya|yang\s+tadi|di\s+atas|di\s+bawah|add|change|modify|fix|remove|delete|rename|restyle|keep|same)\b/i;

export function sanitizeConversationHistory(
  raw: unknown,
  maxTurns = MAX_HISTORY_TURNS
): ConversationHistoryTurn[] {
  // Satu pintu dengan chat/stream/plan (inputSanitize): role system
  // klien dibuang, null/non-string aman, cap turn/char/total sama.
  return sanitizeHistory(raw, {
    maxTurns,
    maxTurnChars: MAX_HISTORY_TURN_CHARS,
    maxLastAssistantChars: MAX_LAST_ASSISTANT_TURN_CHARS,
  });
}

export function sanitizeActiveProjectContext(raw: unknown): ActiveProjectContext | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const existingCode = typeof obj.existingCode === 'string' ? obj.existingCode.trim() : '';
  const activeFilePath = typeof obj.activeFilePath === 'string' ? obj.activeFilePath.trim() : '';
  const projectTitle = typeof obj.projectTitle === 'string' ? obj.projectTitle.trim() : '';
  const fileList = Array.isArray(obj.fileList)
    ? obj.fileList
        .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
        .map((f) => f.trim().slice(0, 160))
        .slice(0, 40)
    : [];

  if (!existingCode && !activeFilePath && !projectTitle) return null;
  return {
    projectTitle: projectTitle.slice(0, 120) || 'Proyek Studio',
    activeFilePath: activeFilePath.slice(0, 160) || 'index.html',
    existingCode: existingCode.slice(0, MAX_EXISTING_CODE_CHARS),
    fileList,
  };
}

export function classifyStudioEditIntent(
  prompt: string,
  activeProjectContext?: ActiveProjectContext | null
): StudioEditIntent {
  const cleaned = (prompt || '').trim();
  if (EXPLICIT_START_OVER_RE.test(cleaned)) {
    return 'CREATE_NEW';
  }
  const hasExistingCode = Boolean(activeProjectContext?.existingCode?.trim());
  if (!hasExistingCode) {
    return 'CREATE_NEW';
  }
  // When an active file with code already exists, treat revision cues — and any normal follow-up
  // that doesn't explicitly ask to start over — as MODIFY_EXISTING so we never wipe out user work.
  if (MODIFY_EXISTING_CUE_RE.test(cleaned) || hasExistingCode) {
    return 'MODIFY_EXISTING';
  }
  return 'CREATE_NEW';
}

export function buildStudioPromptWithContext(params: {
  prompt: string;
  memoryBlock: string;
  activeProjectContext?: ActiveProjectContext | null;
  isNawakClone: boolean;
  editIntent: StudioEditIntent;
  isQaRetry: boolean;
}): string {
  const cloneGuidance = params.isNawakClone
    ? '\n\n[Mode Nawak Clone 11 Tahap: Rangkum hasil 11 tahap (01 Recon, 02 Architect, 03 Design System, 04 Layout, 05 Components, 06 State & Flow, 07 Responsive, 08 Content, 09 QA Check, 10 Polish, 11 Deploy) lalu berikan implementasi aplikasi web lengkap dan interaktif dalam satu blok ```html (HTML + CSS + JS) agar langsung bisa dicoba di Preview, ditambah blok ```css atau ```js terpisah bila membantu struktur proyek.]'
    : '';

  const qaRetryNote = params.isQaRetry
    ? '\n\n[Perbaikan QA: Sertakan struktur file atau kode lengkap yang utuh agar Preview langsung berjalan.]'
    : '';

  const ctx = params.activeProjectContext;
  if (params.editIntent === 'MODIFY_EXISTING' && ctx && ctx.existingCode.trim().length > 0) {
    const ext = ctx.activeFilePath.split('.').pop()?.toLowerCase() || 'html';
    const fenceLang = ext === 'kt' ? 'kotlin' : ext === 'css' ? 'css' : ext === 'js' ? 'javascript' : 'html';
    const fileListText = ctx.fileList.length > 0 ? ctx.fileList.join(', ') : ctx.activeFilePath;
    return [
      `PERMINTAAN REVISI PENGGUNA:\n${params.prompt}`,
      params.memoryBlock.trim(),
      `[MODE: MODIFY_EXISTING — EDIT INKREMENTAL TERKUNCI]
Proyek Aktif: ${ctx.projectTitle}
Berkas Aktif: ${ctx.activeFilePath}
Daftar Berkas Proyek: ${fileListText}

ATURAN WAJIB (TIDAK BOLEH DILANGGAR):
1. Jadikan kode \`existingCode\` di bawah sebagai SUMBER KERJA YANG DIKUNCI.
2. WAJIB pertahankan 100% nama brand, judul, palet warna, tema gelap/terang, tipografi, struktur layout, navbar, item menu/produk, harga, dan seluruh fitur yang sudah ada.
3. HANYA tambahkan atau ubah bagian yang diminta pengguna (contoh: bila diminta tambah "Contact Us", tambahkan link menu & section "Contact Us" dengan palet warna, font, dan gaya visual yang PERSIS SAMA dengan kode lama!).
4. DILARANG KERAS mengganti seluruh website dengan template generik (seperti NawakStudio, landing page agency putih/ungu, atau contoh baru lainnya) karena pengguna tidak meminta membuat baru dari awal.
5. Jangan mengubah label, urutan, fakta, atau isi fitur lama yang tidak diminta diubah (kunci verbatim).
6. Kembalikan KODE LENGKAP yang sudah diperbarui di dalam satu blok \`\`\`${fenceLang} agar live Preview Studio langsung ter-update mulus tanpa ada fitur lama yang hilang. Beri penjelasan singkat dalam bahasa Indonesia sebelum atau sesudah blok kode.

KODE LAMA TERKUNCI (\`${ctx.activeFilePath}\`):
\`\`\`${fenceLang}
${ctx.existingCode}
\`\`\``,
      cloneGuidance.trim(),
      qaRetryNote.trim(),
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  const studioGuidance = `\n\n[Instruksi NawakStudio: Balas ringkas dalam bahasa Indonesia dan sertakan kode lengkap siap pakai dalam code block. Untuk Web/PWA/Game 2D sertakan satu blok \`\`\`html yang utuh dan interaktif (HTML + CSS + JS). Untuk Android sertakan blok \`\`\`kotlin Jetpack Compose Material 3 dengan nama Composable dan layar nyata.]${cloneGuidance}`;

  return `${params.prompt}${params.memoryBlock}${studioGuidance}${qaRetryNote}`;
}

export function buildContextualStudioSteps(
  prompt: string,
  executionMode?: ExecutionMode,
  editIntent?: StudioEditIntent
): string[] {
  const lower = prompt.toLowerCase();
  if (editIntent === 'MODIFY_EXISTING') {
    return [
      'Membaca kode proyek aktif & histori percakapan...',
      'Menerapkan revisi inkremental tanpa menghapus fitur lama...',
      'Memeriksa konsistensi desain & kesiapan pratinjau...',
    ];
  }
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

/**
 * Isyarat Mode Berpikir (`thinking_agent`): tugas analisis yang butuh
 * penalaran lebih dalam tanpa eksekusi tool panjang — perbandingan,
 * keputusan, hitungan, dan pertimbangan risiko/manfaat.
 *
 * Penjaga salah-picu (S3): isyarat eksplisit (`@Berpikir`) dan isyarat
 * kuat (pro/kontra, risiko/manfaat, bunga majemuk, keputusan terbaik)
 * selalu masuk Mode Berpikir. Isyarat lemah (`bandingkan`, `hitung`,
 * `sebaiknya … atau …`) hanya masuk bila prompt cukup kompleks:
 * panjang, menyebut taruhan nyata (rumah, KPR, investasi, karier, …),
 * atau hitungan non-trivial. Pertanyaan sepele seperti "Hitung 2+2
 * berapa?" dan "sebaiknya makan nasi atau mie malam ini?" tetap
 * `fast_agent`. Logika ini harus selaras antara klien
 * (`intentRouter.ts`) dan server (`server/orchestrator.ts`).
 */
const EXPLICIT_THINKING_PATTERNS = [
  /@(?:berpikir|thinking)\b/i,
  /\b(pikirkan baik-baik|berpikir mendalam|analisis mendalam|pertimbangkan dengan matang)\b/i,
];

const STRONG_THINKING_PATTERNS = [
  /\b(kelebihan dan kekurangan|pro dan kontra|untung rugi|risiko dan manfaat|trade-?off)\b/i,
  /\b(keputusan terbaik|ambil keputusan)\b/i,
  /\b(bunga majemuk|persentase kenaikan|probabilitas)\b/i,
  /\b(strategi|analisis|evaluasi|kaji)\b.{0,60}\b(risiko|dampak|biaya|manfaat|jangka panjang)\b/i,
];

const WEAK_THINKING_PATTERNS = [
  /\b(bandingkan|perbandingan)\b/i,
  /\b(mana yang lebih baik|pilih mana|sebaiknya .{0,40}\batau\b)\b/i,
  /\b(hitung(?:kan)?|matematika|peluang|logika)\b/i,
];

const THINKING_STAKES_PATTERN =
  /\b(rumah|kpr|sewa|investasi|saham|reksa dana|bisnis|usaha|modal|karier|kerja|kuliah|jurusan|laptop|komputer|ponsel|mobil|motor|asuransi|gaji|tabungan|cicilan|pinjaman|kredit|bank|harga|biaya|anggaran|risiko|jangka panjang|kedai|toko|properti|tanah|pindah|resign|tenor|uang muka)\b/i;

function hasNonTrivialMath(textLower: string): boolean {
  const numbers = textLower.match(/\d[\d.,]*/g) ?? [];
  const hasPercent = /\d\s*(%|persen)/.test(textLower);
  const hasLargeNumber = numbers.some((n) => {
    const value = Number(n.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(value) && value >= 1000;
  });
  const hasMoneyScale = /\b(juta|miliar|triliun|ribu)\b/.test(textLower);
  return (hasPercent && (hasLargeNumber || hasMoneyScale)) || numbers.length >= 3;
}

export function hasThinkingCues(text: string): boolean {
  const textLower = text.toLowerCase();
  if (EXPLICIT_THINKING_PATTERNS.some((re) => re.test(textLower))) return true;
  if (STRONG_THINKING_PATTERNS.some((re) => re.test(textLower))) return true;
  if (!WEAK_THINKING_PATTERNS.some((re) => re.test(textLower))) return false;
  const wordCount = textLower.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 10) return true;
  if (THINKING_STAKES_PATTERN.test(textLower)) return true;
  if (hasNonTrivialMath(textLower)) return true;
  return false;
}

export function detectModeLocally(prompt: string, requestedMode?: string): {
  mode: ExecutionMode;
  intent: 'ngobrol' | 'studio' | 'research' | 'voice' | 'canvas' | 'learning';
} {
  const normalized = normalizeRegionalAndTypoPrompt(prompt);
  const lower = normalized.toLowerCase();
  if (requestedMode === 'voice') return { mode: 'fast_agent', intent: 'voice' };
  if (
    requestedMode === 'research' ||
    /(riset mendalam|riset\b|berita terbaru|cari di web|carikan\s+(?:info|informasi|wisata|tempat|berita|referensi)|sumber terbaru|referensi valid|bandingkan berita|@risetweb)/.test(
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
  // Presedensi: riset/Studio eksplisit di atas, lalu canvas/learning
  // kuat (lantai thinking_agent: butuh struktur + QA loop, tanpa tool
  // agentik), learning lemah tetap cepat, lalu isyarat berpikir.
  const canvasLearning = detectCanvasLearningIntent(lower);
  if (canvasLearning) {
    return {
      mode: canvasLearning.strong ? 'thinking_agent' : 'fast_agent',
      intent: canvasLearning.intent,
    };
  }
  if (hasThinkingCues(lower)) {
    return { mode: 'thinking_agent', intent: 'ngobrol' };
  }
  return { mode: 'fast_agent', intent: 'ngobrol' };
}

const HIGH_IMPACT_PATTERNS = [
  /\b(publish|deploy|release|hapus permanen|delete all|drop table|transfer|bayar|spend|kirim email|send message|push to main|merge main)\b/i,
];

export function hasHighImpactCues(prompt: string): boolean {
  const lower = normalizeRegionalAndTypoPrompt(prompt).toLowerCase();
  return HIGH_IMPACT_PATTERNS.some((re) => re.test(lower));
}

export const MODE_LOOP_BUDGET: Record<ExecutionMode, number> = {
  fast_agent: 1,
  thinking_agent: 3,
  agentic_full: 5,
  nawak_clone_11_stage: 5,
};

/** Anggaran loop mode adalah batas atas; permintaan klien dijepit ke dalamnya. */
export function clampMaxAgentLoops(mode: ExecutionMode, requested?: number): number {
  const budget = MODE_LOOP_BUDGET[mode];
  if (!requested || !Number.isFinite(requested)) return budget;
  return Math.max(1, Math.min(budget, Math.floor(requested)));
}

/**
 * Gerbang loop tool harness tahap 2: hanya Tier 3 Agentik intent riset
 * yang ditawari tool riset-web. Tier 0/1/2, Voice cepat, Studio, dan
 * hub tidak berubah perilaku.
 */
export function shouldOfferResearchTool(mode: ExecutionMode, intent: string): boolean {
  return mode === 'agentic_full' && intent === 'research';
}

const KNOWN_AGENT_ROLES = new Set([
  'Intent Analyst',
  'Voice Interface Agent',
  'Orchestrator',
  'Planner',
  'Ngobrol Specialist',
  'Studio Engineer',
  'Research Agent',
  'Memory & Context Agent',
  'QA Reviewer',
]);

export function sanitizeActiveAgents(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const clean = raw.filter(
    (agent): agent is string => typeof agent === 'string' && KNOWN_AGENT_ROLES.has(agent)
  );
  return clean.length > 0 ? [...new Set(clean)] : undefined;
}

/**
 * Kontrak lantai mode (B2): mode pilihan klien tidak pernah diturunkan
 * diam-diam oleh server. Server hanya boleh menaikkan mode untuk riset
 * web, pembangunan Studio, Nawak Clone, atau aksi berdampak tinggi.
 * Tanpa mode klien, deteksi lokal server yang berlaku.
 */
export function resolveExecutionModeFloor(params: {
  clientMode?: ExecutionMode;
  localMode: ExecutionMode;
  localIntent: 'ngobrol' | 'studio' | 'research' | 'voice' | 'canvas' | 'learning';
  highImpact?: boolean;
}): { mode: ExecutionMode; intent: 'ngobrol' | 'studio' | 'research' | 'voice' | 'canvas' | 'learning' } {
  const { clientMode, localMode, localIntent } = params;
  if (clientMode === 'nawak_clone_11_stage') {
    return { mode: 'nawak_clone_11_stage', intent: 'studio' };
  }
  const serverUpgrade =
    localIntent === 'research' || localIntent === 'studio' || Boolean(params.highImpact);
  if (serverUpgrade) {
    return { mode: 'agentic_full', intent: localIntent };
  }
  if (clientMode) {
    return { mode: clientMode, intent: localIntent };
  }
  return { mode: localMode, intent: localIntent };
}

export async function runMultiAgentOrchestrator(params: {
  userId: string;
  prompt: string;
  requestedMode?: 'ngobrol' | 'studio' | 'research' | 'voice';
  /** Intent penalaran dari planner/klien (canvas/learning diteruskan, tidak dibuang). */
  reasoningIntent?: string;
  executionMode?: ExecutionMode;
  options?: { useMemory?: boolean; smartAgent?: boolean; maxAgentLoops?: number; preferLowLatency?: boolean };
  activeAgents?: string[];
  requiresApproval?: boolean;
  conversationHistory?: ConversationHistoryTurn[];
  activeProjectContext?: ActiveProjectContext | null;
  /** Gambar lampiran tervalidasi untuk vision Specialist. */
  images?: VisionImage[];
  onPhase?: (phase: 'orchestrator' | 'planner' | 'specialist' | 'qa') => void;
  /** Request untuk pagar kuota executeTool registry (loop tool Tier 3). */
  req?: { auth?: { sub: string } | null; ip?: string };
  /** Suntikan dependensi loop tool untuk test. */
  toolLoopDeps?: ToolLoopDeps;
}): Promise<OrchestratorRunResult> {
  const runId = `run_${crypto.randomUUID().slice(0, 10)}`;
  const trace: OrchestratorStepTrace[] = [];

  const sanitizedHistory = sanitizeConversationHistory(params.conversationHistory, MAX_HISTORY_TURNS);
  const compactedTurns = summarizedTurnCount(sanitizedHistory[0]);
  if (compactedTurns > 0) {
    trace.push({
      agent: 'Context Manager',
      action: `Compaction konteks: ${compactedTurns} turn lama diringkas, turn terbaru utuh.`,
      status: 'done',
      durationMs: 1,
    });
  }
  const sanitizedProjectCtx = sanitizeActiveProjectContext(params.activeProjectContext);

  const tIntent = Date.now();
  const localDetect = detectModeLocally(params.prompt, params.requestedMode);
  // Kontrak lantai mode (B2): mode klien adalah lantai, bukan saran.
  // Server hanya menaikkan untuk riset/Studio/aksi berdampak tinggi.
  const highImpact = hasHighImpactCues(params.prompt);
  const requiresApproval = Boolean(params.requiresApproval) || highImpact;
  const activeAgents = sanitizeActiveAgents(params.activeAgents);
  const floor = resolveExecutionModeFloor({
    clientMode: params.executionMode,
    localMode: localDetect.mode,
    localIntent: localDetect.intent,
    highImpact,
  });
  const mode = floor.mode;
  // Intent canvas/learning dari planner/klien diteruskan bila deteksi
  // lokal hanya melihat ngobrol; riset/Studio lokal tetap menang.
  const intent =
    floor.intent === 'ngobrol' &&
    (params.reasoningIntent === 'canvas' || params.reasoningIntent === 'learning')
      ? params.reasoningIntent
      : floor.intent;
  const editIntent: StudioEditIntent | undefined =
    intent === 'studio'
      ? classifyStudioEditIntent(params.prompt, sanitizedProjectCtx)
      : undefined;

  trace.push({
    agent: intent === 'voice' ? 'Voice Interface Agent' : 'Intent Analyst',
    action:
      editIntent
        ? `Klasifikasi lokal → mode ${mode} (${intent} · ${editIntent}, histori ${sanitizedHistory.length} pesan).`
        : `Klasifikasi lokal → mode ${mode} (${intent}, histori ${sanitizedHistory.length} pesan).`,
    status: 'done',
    durationMs: Math.max(1, Date.now() - tIntent),
  });

  if (requiresApproval) {
    trace.push({
      agent: 'Orchestrator',
      action:
        'Aksi berdampak tinggi terdeteksi: persetujuan eksplisit pengguna diperlukan. Orchestrator hanya menyusun analisis/rencana dan tidak mengeksekusi aksi keluar.',
      status: 'done',
      durationMs: 1,
    });
  }

  const isRegionalOrWalikan = hasRegionalOrWalikanMarkers(params.prompt);
  const isReformatTask = isReformatOrCopyRequest(params.prompt) && sanitizedHistory.some((h) => h.role === 'assistant');
  // Latensi tahap 3: pemilihan template dan retrieval memory opt-in tidak
  // saling bergantung, jadi jalankan paralel (sebelumnya berurutan dan
  // latensinya menumpuk sebelum token pertama).
  const tMem = Date.now();
  const memoryPromise = buildOptInMemoryBlock({
    userId: params.userId,
    query: params.prompt,
    enabled: params.options?.useMemory === true && params.options?.smartAgent !== false,
    surface: intent === 'studio' ? 'studio' : 'ngobrol',
  });
  const autoTemplate =
    editIntent === 'MODIFY_EXISTING' || isReformatTask
      ? null
      : await pickBestAutoTemplate({
          prompt: params.prompt,
          intent: intent === 'studio' ? 'studio' : intent === 'research' ? 'research' : intent === 'canvas' ? 'canvas' : intent === 'learning' ? 'learning' : 'chat',
          surface: intent === 'studio' ? 'STUDIO' : 'NGOBROL',
        });

  const baseSystemPrompt =
    editIntent === 'MODIFY_EXISTING'
      ? `Kamu adalah NawakAi Studio Engineer spesialis edit inkremental. Ketika kode proyek aktif disediakan, WAJIB pertahankan 100% brand, palet warna, tema, tipografi, struktur, menu, harga, dan fitur lama; hanya ubah atau tambahkan bagian yang diminta pengguna. DILARANG mengganti proyek dengan template generik seperti NawakStudio. Jawab ringkas dalam bahasa Indonesia dan sertakan kode lengkap hasil pembaruan dalam satu code block.${isReformatTask ? `\n\n${VERBATIM_REFORMAT_SYSTEM_RULE}` : ''}`
      : isReformatTask
        ? `Kamu adalah NawakAi yang patuh menjaga keutuhan teks pengguna.\n\n${VERBATIM_REFORMAT_SYSTEM_RULE}\n\nJangan menyebut istilah internal backend atau variabel server.`
        : isRegionalOrWalikan
          ? `Kamu adalah NawakAi yang akrab, hangat, dan paham bahasa daerah Indonesia (Jawa, Sunda, Betawi) serta Bahasa Walikan Malangan (mis. nawak=kawan, sam=mas, kera=arek/anak, ngalam=Malang, ayas=saya, umak=kamu, kadit=tidak, utab=Batu, kane=enak, ipok=kopi, nakam=makan, olib=beli, halokes=sekolah, helom=pulang, utub=butuh). Jawab tepat sasaran dalam bahasa Indonesia yang jernih dengan sentuhan ramah "nawak" secukupnya tanpa berlebihan atau mengorbankan akurasi fakta. Jangan menyebut istilah internal backend atau variabel server.\n\n${VERBATIM_REFORMAT_SYSTEM_RULE}`
          : `Kamu adalah NawakAi. Pahami bahasa Indonesia santai, typo ringan, bahasa daerah (Jawa/Sunda/Betawi), maupun Bahasa Walikan Malangan. Jawab dalam bahasa Indonesia natural dan jangan menyebut istilah internal backend atau variabel server.\n\n${VERBATIM_REFORMAT_SYSTEM_RULE}`;

  const enrichedSystem = await enrichSystemInstructionWithSuggestion({
    autoTemplate,
    systemInstruction: baseSystemPrompt,
  });

  // Opt-in Memory Agent: hanya bila klien eksplisit useMemory (Smart
  // Nawak Agent + opt-in memori di klien) dan Smart tidak dimatikan.
  // Consent server tetap diperiksa di buildOptInMemoryBlock. Promise-nya
  // sudah dimulai paralel dengan pemilihan template di atas.
  const memory = await memoryPromise;
  if (memory.count > 0) {
    trace.push({
      agent: 'Memory & Context Agent',
      action: `Menyertakan ${memory.count} konteks memory opt-in${memory.lessonCount ? ` (termasuk ${memory.lessonCount} pelajaran kesalahan terverifikasi)` : ''}.`,
      status: 'done',
      durationMs: Math.max(1, Date.now() - tMem),
    });
  }
  const memoryBlock = memory.block;

  const approvalSuffix = requiresApproval
    ? '\n\nCatatan persetujuan: aksi berdampak tinggi ini memerlukan persetujuan eksplisit Anda sebelum dijalankan. Saya belum mengeksekusinya.'
    : '';

  if (mode === 'fast_agent') {
    const tSpec = Date.now();
    const fastPrompt = isReformatTask
      ? `${params.prompt}${memoryBlock}\n\n[MODE: REFORMAT VERBATIM — 1 BLOK MARKDOWN]\nAmbil JAWABAN ASISTEN TERAKHIR di riwayat percakapan di atas secara UTUH. Pertahankan 100% isi, urutan, fakta, caption, hashtag, dan label asli (seperti "Versi 1/2/3" jangan diubah jadi "Pilihan 1/2/3"). Gabungkan seluruh hasilnya ke dalam SATU blok kode \`\`\`markdown ... \`\`\` utuh agar siap disalin sekali klik.`
      : `${params.prompt}${memoryBlock}`;
    const res = await generateChatCompletion({
      userId: params.userId,
      prompt: fastPrompt,
      history: sanitizedHistory,
      systemInstruction: enrichedSystem.systemInstruction || undefined,
      comboTier: isReformatTask ? 'combo-structured' : 'combo-fast',
      templateSlug: enrichedSystem.appliedTemplateSlug,
      images: params.images,
    });
    const cleanText = scrubInternalText(res.text);
    const fastQa = verifyOutput({ output: cleanText, intent, executionMode: mode, templateSlug: enrichedSystem.appliedTemplateSlug, userPrompt: params.prompt });
    const fastFinal = finalizeVerifiedOutput(cleanText, fastQa);
    trace.push({
      agent: 'Ngobrol Specialist',
      action: isReformatTask
        ? `Reformat verbatim 1 blok markdown (histori ${sanitizedHistory.length} pesan).`
        : `Eksekusi jalur cepat (histori ${sanitizedHistory.length} pesan).`,
      status: 'done',
      durationMs: Math.max(1, Date.now() - tSpec),
    });
    trace.push({
      agent: 'QA Reviewer',
      action: fastQa.notes.join(' '),
      status: fastFinal.qaStatus === 'approved' ? 'done' : 'failed',
      durationMs: 1,
    });

    recordRunSummary({
      surface: params.userId.startsWith('hub:') ? 'hub' : params.requestedMode || 'ngobrol',
      tier: 'fast_agent',
      branch: intent,
      provider: res.routeSource,
      model: res.model,
      routeSource: res.routeSource,
      compactionTurns: compactedTurns,
      qaStatus: fastFinal.qaStatus,
      latencyMs: res.latencyMs,
      inputChars: params.prompt.length,
      outputChars: fastFinal.output.length,
    });
    return {
      runId,
      executionMode: 'fast_agent',
      requestedExecutionMode: params.executionMode,
      requiresApproval,
      activeAgents,
      editIntent,
      maxAgentLoops: clampMaxAgentLoops('fast_agent', params.options?.maxAgentLoops),
      loopsUsed: 1,
      qaApproved: fastFinal.qaApproved,
      qaStatus: fastFinal.qaStatus,
      qaNotes: fastFinal.notes,
      output:
        fastFinal.qaStatus === 'blocked'
          ? fastFinal.output
          : `${fastFinal.output}${approvalSuffix}`,
      routeSource: res.routeSource,
      visionImageCount: res.visionImageCount ?? 0,
      usedMemoryCount: memory.count,
      appliedTemplateSlug: enrichedSystem.appliedTemplateSlug,
      trace,
    };
  }

  // thinking_agent / agentic_full: Orchestrator -> Planner -> Specialist
  // -> QA Reviewer. Mode Berpikir dibatasi 3 loop dan tidak menjalankan
  // riset web; Mode Agentik memakai 5 loop.
  params.onPhase?.('orchestrator');
  const maxAgentLoops = clampMaxAgentLoops(mode, params.options?.maxAgentLoops);
  const tOrch = Date.now();
  trace.push({
    agent: 'Orchestrator',
    action:
      editIntent === 'MODIFY_EXISTING' && sanitizedProjectCtx
        ? `Memulai revisi inkremental pada "${sanitizedProjectCtx.projectTitle}" (${sanitizedProjectCtx.activeFilePath}).`
        : `Memulai koordinasi multi-agen untuk tugas ${intent}.`,
    status: 'done',
    durationMs: Math.max(1, Date.now() - tOrch),
  });

  params.onPhase?.('planner');
  const tPlan = Date.now();
  trace.push({
    agent: 'Planner',
    action:
      editIntent === 'MODIFY_EXISTING'
        ? 'Mengunci kode lama & merencanakan perubahan tepat sasaran sesuai permintaan.'
        : intent === 'studio'
          ? 'Menyusun rencana struktur file, verifikasi keamanan, dan build.'
          : mode === 'thinking_agent'
            ? 'Menyusun kerangka analisis, alternatif, dan kriteria keputusan.'
            : 'Menyusun rencana pencarian web, sintesis temuan, dan sitasi.',
    status: 'done',
    durationMs: Math.max(1, Date.now() - tPlan),
  });

  let output = '';
  let routeSource = 'local-safe';
  let visionImageCount = 0;
  let citations: OrchestratorRunResult['citations'];
  let qaResult: ReturnType<typeof verifyOutput> = {
    approved: false,
    status: 'rejected',
    notes: [],
    issues: [],
  };
  let loopsUsed = 0;
  let simplifiedRetryUsed = false;
  // Harness tahap 2: loop tool Tier 3 riset hanya dicoba sekali dan
  // riset deterministik hanya jalan sekali, agar kuota riset tidak
  // dobel pada iterasi perbaikan QA.
  let toolLoopAttempted = false;
  let deterministicResearchDone = false;
  let researchQuotaBlocked = false;
  const isNawakClone =
    mode === 'nawak_clone_11_stage' ||
    /(\bnawak\s*clone\b|\breplica\b|\bklon\b|duplikasi\s*ui|clone\s*ui)/i.test(params.prompt);

  while (loopsUsed < maxAgentLoops && !qaResult.approved) {
    loopsUsed += 1;
    const tSpec = Date.now();
    params.onPhase?.('specialist');

    if (intent === 'research') {
      if (shouldOfferResearchTool(mode, intent) && !toolLoopAttempted) {
        toolLoopAttempted = true;
        const toolLoop = await runResearchToolLoop({
          systemInstruction: `${enrichedSystem.systemInstruction || baseSystemPrompt}\n\nKamu berada di Tier 3 Agentik dengan tool riset-web. Untuk informasi terbaru atau faktual yang perlu sumber, panggil tool riset-web dengan query yang spesifik, lalu jawab berdasarkan hasil tool. ATURAN SITASI WAJIB: setiap kalimat yang memuat angka, harga, persen, atau tanggal HARUS diakhiri penanda [n] dari sumber yang benar-benar memuat angka/tanggal itu, contoh: "Harga emas Rp2.160.694 per gram [1]." Dilarang menulis angka/tanggal tanpa penanda dan dilarang mengarang sumber. Angka turunan hasil hitungan/konversi (mis. per gram dari per ons, selisih/persen dua harga) wajib dinyatakan sebagai hitungan dari angka sumber asalnya dengan penanda sumber itu, contoh: "Setara sekitar Rp69.000 per gram (hasil hitungan dari harga per ons [1])." Dilarang menyajikan angka turunan seolah dikutip langsung; bila tidak bisa ditelusur ke sumber, jangan tulis angkanya. Bila pertanyaan tidak butuh data terbaru, jawab langsung.`,
          history: sanitizedHistory,
          prompt: `${params.prompt}${memoryBlock}`,
          userId: params.userId,
          req: params.req,
          deps: params.toolLoopDeps,
        });
        for (const event of toolLoop.trace) {
          trace.push({
            agent: 'Research Agent',
            action: `Loop tool iterasi ${event.iteration}: ${event.note}`,
            status: event.status,
            durationMs: Math.max(1, event.durationMs),
          });
        }
        if (toolLoop.outcome === 'quota-blocked') {
          researchQuotaBlocked = true;
          output = toolLoop.text;
          routeSource = 'local-safe';
        } else if (
          toolLoop.text.trim() &&
          toolLoop.outcome !== 'answered-no-tool' &&
          toolLoop.outcome !== 'unavailable'
        ) {
          output = scrubInternalText(toolLoop.text);
          citations = toolLoop.citations;
          routeSource = toolLoop.routeSource;
        }
        // answered-no-tool/unavailable: jatuh ke riset deterministik di
        // bawah, persis perilaku sebelum harness tahap 2.
      }
      if (!output && !researchQuotaBlocked && !deterministicResearchDone) {
        deterministicResearchDone = true;
        const research = await runLiveWebResearch({ userId: params.userId, query: params.prompt });
        output = scrubInternalText(research.summary);
        citations = research.citations;
        routeSource = research.routeSource;
        trace.push({
          agent: 'Research Agent',
          action: `Riset web deterministik percobaan #${loopsUsed} (${research.citations.length} sitasi).`,
          status: loopsUsed > 1 ? 'retried' : 'done',
          durationMs: Math.max(1, Date.now() - tSpec),
        });
      }
    } else {
      const composedPrompt =
        intent === 'studio'
          ? buildStudioPromptWithContext({
              prompt: params.prompt,
              memoryBlock,
              activeProjectContext: sanitizedProjectCtx,
              isNawakClone,
              editIntent: editIntent || 'CREATE_NEW',
              isQaRetry: loopsUsed > 1,
            })
          : intent === 'canvas'
            ? enrichedSystem.appliedTemplateSlug === 'nawak-buat-prompt'
              ? `${params.prompt}${memoryBlock}\n\n[MODE BUAT PROMPT]\nTulis HANYA satu prompt siap pakai dalam satu blok kode yang mudah disalin. Jangan mengerjakan isi prompt itu, jangan menambah arsitektur/workflow/tabel/JSON/email/langkah implementasi kecuali diminta eksplisit.${loopsUsed > 1 ? '\n[Perbaikan QA: Pangkas jadi satu blok prompt ringkas siap salin.]' : ''}`
              : `${params.prompt}${memoryBlock}\n\n[MODE CANVAS]\nSusun draf dokumen lengkap yang siap diedit: kerangka jelas, isi terstruktur per bagian. Tandai data yang belum diketahui dengan [isi: ...], jangan mengarang fakta.${loopsUsed > 1 ? '\n[Perbaikan QA: Lengkapi struktur dokumen.]' : ''}`
            : intent === 'learning'
              ? `${params.prompt}${memoryBlock}\n\n[MODE BELAJAR]\nAjarkan bertahap: konsep inti, contoh konkret, kesalahan umum, lalu latihan atau cek pemahaman singkat.${loopsUsed > 1 ? '\n[Perbaikan QA: Susun bertahap dengan langkah bernomor, contoh konkret, dan latihan singkat.]' : ''}`
              : mode === 'thinking_agent'
                ? `${params.prompt}${memoryBlock}\n\n[MODE BERPIKIR]\nPecah masalahnya, bandingkan alternatif yang relevan, periksa hitungan dan asumsi, lalu simpulkan dengan rekomendasi yang jelas. Bedakan fakta, perkiraan, dan opini. Jangan mengarang sumber atau angka.${
                loopsUsed > 1 ? '\n[Perbaikan QA: Lengkapi analisis dan pertegas kesimpulan.]' : ''
              }`
            : `${params.prompt}${memoryBlock}${
                loopsUsed > 1 ? '\n\n[Perbaikan QA: Sertakan detail dan langkah teknis konkret.]' : ''
              }`;

      const res = await generateChatCompletion({
        userId: params.userId,
        prompt: composedPrompt,
        history: sanitizedHistory,
        systemInstruction: enrichedSystem.systemInstruction || undefined,
        comboTier: mode === 'thinking_agent' ? 'combo-structured' : 'combo-builder',
        templateSlug: enrichedSystem.appliedTemplateSlug,
        images: params.images,
      });
      output = scrubInternalText(res.text);
      routeSource = res.routeSource;
      visionImageCount = res.visionImageCount ?? visionImageCount;
      trace.push({
        agent: intent === 'studio' ? 'Studio Engineer' : 'Ngobrol Specialist',
        action:
          editIntent === 'MODIFY_EXISTING'
            ? `Revisi inkremental percobaan #${loopsUsed} (histori ${sanitizedHistory.length} pesan).`
            : mode === 'thinking_agent'
              ? `Analisis mendalam percobaan #${loopsUsed} (histori ${sanitizedHistory.length} pesan).`
              : `Penyusunan solusi teknis percobaan #${loopsUsed}.`,
        status: loopsUsed > 1 ? 'retried' : 'done',
        durationMs: Math.max(1, Date.now() - tSpec),
      });
    }

    params.onPhase?.('qa');
    const tQa = Date.now();
    if (intent === 'research' && citations?.length) {
      // Penandaan deterministik dulu: klaim yang angkanya cocok unik ke
      // satu sitasi ditandai [n] tanpa panggilan model.
      const annotated = annotateUnsupportedClaims(output, citations);
      if (annotated.annotated > 0) {
        output = annotated.output;
        trace.push({
          agent: 'QA Reviewer',
          action: `Penandaan sitasi deterministik: ${annotated.annotated} klaim ditandai dari kecocokan angka unik.`,
          status: 'done',
          durationMs: 1,
        });
      }
    }
    qaResult = verifyOutput({ output, intent, executionMode: mode, citations, templateSlug: enrichedSystem.appliedTemplateSlug, userPrompt: params.prompt });
    if (
      intent === 'research' &&
      !qaResult.approved &&
      citations?.length &&
      qaResult.issues.some((issue) => issue.code === 'research_claims_unsupported') &&
      !qaResult.issues.some((issue) => issue.code === 'secret_leak')
    ) {
      // Satu iterasi perbaikan penandaan saja (tanpa riset ulang, kuota
      // riset tidak dobel): instruksi menyebut klaim spesifiknya.
      const tRepair = Date.now();
      const sourceList = citations
        .map((c, i) => `[${i + 1}] ${c.title} (${c.domain})\n${(c.snippet || '').slice(0, 300)}`)
        .join('\n\n');
      const repair = await generateChatCompletion({
        userId: params.userId,
        prompt: `${buildCitationRepairInstruction(qaResult.issues)}\n\nDaftar sumber:\n${sourceList}\n\nJawaban riset:\n${output}`,
        history: [],
        comboTier: 'combo-structured',
      });
      if (repair.routeSource !== 'local-safe' && repair.text.trim()) {
        const repaired = annotateUnsupportedClaims(scrubInternalText(repair.text), citations).output;
        const repairedQa = verifyOutput({ output: repaired, intent, executionMode: mode, citations, templateSlug: enrichedSystem.appliedTemplateSlug, userPrompt: params.prompt });
        const errorCount = (r: typeof qaResult) => r.issues.filter((i) => i.severity === 'error').length;
        if (errorCount(repairedQa) < errorCount(qaResult)) {
          output = repaired;
          qaResult = repairedQa;
        }
      }
      trace.push({
        agent: 'QA Reviewer',
        action: qaResult.approved
          ? 'Perbaikan penandaan sitasi berhasil; QA lolos.'
          : 'Perbaikan penandaan sitasi dicoba sekali; hasil terbaik dipakai.',
        status: qaResult.approved ? 'done' : 'retried',
        durationMs: Math.max(1, Date.now() - tRepair),
      });
    }
    if (
      intent === 'research' &&
      !qaResult.approved &&
      citations?.length &&
      qaResult.issues.some((issue) => issue.code === 'research_claims_unsupported') &&
      !qaResult.issues.some((issue) => issue.code === 'secret_leak')
    ) {
      // Gerbang terakhir: kalimat klaim yang tetap tak tertandai setelah
      // penandaan deterministik + perbaikan LLM dihapus server, lalu QA
      // ulang. Tidak ada angka tanpa sumber yang lolos dan tidak ada
      // catatan degraded untuk kasus ini; informasi berkurang adalah
      // trade-off sadar dibanding angka tak tertelusur.
      const stripped = stripUnsupportedClaims(output, citations);
      if (stripped.removed > 0) {
        output = stripped.output;
        qaResult = verifyOutput({ output, intent, executionMode: mode, citations, templateSlug: enrichedSystem.appliedTemplateSlug, userPrompt: params.prompt });
        trace.push({
          agent: 'QA Reviewer',
          action: stripped.usedFallback
            ? `Penghapusan klaim tak tertandai: ${stripped.removed} kalimat dihapus, jawaban diganti ringkasan sumber tertandai.`
            : `Penghapusan klaim tak tertandai: ${stripped.removed} kalimat dihapus sebelum jawaban dikirim.`,
          status: qaResult.approved ? 'done' : 'retried',
          durationMs: 1,
        });
      }
    }
    trace.push({
      agent: 'QA Reviewer',
      action: qaResult.notes.join(' '),
      status: qaResult.approved ? 'done' : 'retried',
      durationMs: Math.max(1, Date.now() - tQa),
    });

    if (qaResult.approved) break;
    if (intent === 'research' && (researchQuotaBlocked || deterministicResearchDone || citations?.length)) {
      // Hasil riset sudah final (loop tool, deterministik, atau kuota
      // habis): iterasi QA berikutnya tidak boleh meriset ulang dan
      // menghabiskan kuota dobel. QA degraded tetap jujur di hasil.
      break;
    }
    if (routeSource === 'local-safe') {
      // Penyedia gagal total pada percobaan penuh (biasanya timeout saat
      // generate jawaban panjang). Satu percobaan ulang yang disederhanakan
      // — prompt ringkas tanpa template — jauh lebih baik daripada langsung
      // menyerah ke local-safe. Hanya sekali, dan bukan untuk riset.
      if (intent === 'research' || simplifiedRetryUsed) break;
      simplifiedRetryUsed = true;
      const tRetry = Date.now();
      const retry = await generateChatCompletion({
        userId: params.userId,
        prompt: `${params.prompt}\n\nJawab langsung dan ringkas (maksimal sekitar 300 kata), tetap terstruktur dengan langkah atau poin bernomor bila relevan.`,
        history: [],
        comboTier: 'combo-fast',
        images: params.images,
      });
      trace.push({
        agent: 'Ngobrol Specialist',
        action: 'Percobaan ulang ringkas setelah penyedia gagal pada percobaan penuh.',
        status: 'retried',
        durationMs: Math.max(1, Date.now() - tRetry),
      });
      if (retry.routeSource !== 'local-safe' && retry.text.trim()) {
        output = scrubInternalText(retry.text);
        routeSource = retry.routeSource;
        visionImageCount = retry.visionImageCount ?? visionImageCount;
        qaResult = verifyOutput({ output, intent, executionMode: mode, citations, templateSlug: enrichedSystem.appliedTemplateSlug, userPrompt: params.prompt });
      }
      break;
    }
  }

  // T2 kandidat paralel Tier 3: draf utama dibandingkan dengan dua
  // kandidat sudut berbeda yang dibuat paralel, penilai memilih atau
  // mensintesis. Hasil hanya diterima bila QA heuristiknya tidak lebih
  // buruk dari draf. Berjalan sebelum T1 agar pemeriksa memeriksa
  // jawaban akhir. Riset bersitasi dikecualikan agar sitasi tidak
  // tercampur antar kandidat.
  if (
    routeSource !== 'local-safe' &&
    qaResult.approved &&
    shouldUseParallelCandidates({
      executionMode: mode,
      intent,
      prompt: params.prompt,
      output,
      isReformatTask,
      preferLowLatency: params.options?.preferLowLatency,
      hasImages: Boolean(params.images?.length),
    })
  ) {
    params.onPhase?.('qa');
    const tCandidates = Date.now();
    const compared = await runParallelCandidates({
      userPrompt: params.prompt,
      draft: output,
      generate: async (prompt) => {
        const res = await generateChatCompletion({
          userId: params.userId,
          prompt,
          history: [],
          systemInstruction: enrichedSystem.systemInstruction || undefined,
          comboTier: 'combo-structured',
          templateSlug: enrichedSystem.appliedTemplateSlug,
        });
        return { text: scrubInternalText(res.text), routeSource: res.routeSource };
      },
    });
    let candidateNote = compared.note;
    if (compared.output !== output) {
      const candidateQa = verifyOutput({
        output: compared.output,
        intent,
        executionMode: mode,
        citations,
        templateSlug: enrichedSystem.appliedTemplateSlug,
        userPrompt: params.prompt,
      });
      const errorCount = (r: typeof qaResult) =>
        r.issues.filter((i) => i.severity === 'error').length;
      if (errorCount(candidateQa) <= errorCount(qaResult)) {
        output = compared.output;
        qaResult = candidateQa;
      } else {
        candidateNote =
          'Kandidat paralel Tier 3 dibandingkan penilai, tetapi hasil pilihan gagal QA heuristik sehingga draf utama yang dikirim.';
      }
    }
    qaResult = { ...qaResult, notes: [...qaResult.notes, candidateNote] };
    trace.push({
      agent: 'QA Reviewer',
      action: candidateNote,
      status: compared.status === 'tidak-tersedia' ? 'retried' : 'done',
      durationMs: Math.max(1, Date.now() - tCandidates),
    });
  }

  // T1 pemeriksa jawaban Tier 2-3: di atas QA heuristik, isi draf
  // diperiksa model pemeriksa sekali; temuan nyata memicu satu
  // perbaikan. Hasil perbaikan hanya diterima bila QA heuristiknya
  // tidak lebih buruk dari draf. Pemeriksa tidak tersedia = draf
  // dikirim apa adanya dengan catatan jujur di trace/qaNotes.
  if (
    routeSource !== 'local-safe' &&
    shouldVerifyAnswer({
      executionMode: mode,
      intent,
      output,
      isReformatTask,
      preferLowLatency: params.options?.preferLowLatency,
    })
  ) {
    params.onPhase?.('qa');
    const tVerify = Date.now();
    const checked = await verifyAnswerWithModel({
      userPrompt: params.prompt,
      draft: output,
      citations,
      generate: async (prompt) => {
        const res = await generateChatCompletion({
          userId: params.userId,
          prompt,
          history: [],
          comboTier: 'combo-structured',
        });
        return { text: scrubInternalText(res.text), routeSource: res.routeSource };
      },
    });
    if (checked.status === 'diperbaiki') {
      const repairedQa = verifyOutput({
        output: checked.output,
        intent,
        executionMode: mode,
        citations,
        templateSlug: enrichedSystem.appliedTemplateSlug,
        userPrompt: params.prompt,
      });
      const errorCount = (r: typeof qaResult) =>
        r.issues.filter((i) => i.severity === 'error').length;
      if (errorCount(repairedQa) <= errorCount(qaResult)) {
        output = checked.output;
        qaResult = repairedQa;
      } else {
        checked.note =
          'Pemeriksa jawaban Tier 2-3 menemukan masalah isi, tetapi hasil perbaikan gagal QA heuristik sehingga draf awal yang dikirim.';
      }
    }
    qaResult = { ...qaResult, notes: [...qaResult.notes, checked.note] };
    trace.push({
      agent: 'QA Reviewer',
      action: checked.note,
      status: checked.status === 'tidak-terperiksa' ? 'retried' : 'done',
      durationMs: Math.max(1, Date.now() - tVerify),
    });
  }

  await dataStore.addAuditLog({
    user_id: params.userId,
    job_id: null,
    operation: `orchestrator.${mode}.${intent}${editIntent ? `.${editIntent.toLowerCase()}` : ''}`,
    route_source: routeSource,
    model_name: null,
    latency_ms: trace.reduce((sum, s) => sum + s.durationMs, 0),
    status: qaResult.approved ? 'ok' : 'fallback',
    error_code: null,
    template_slug: enrichedSystem.appliedTemplateSlug,
  });

  const finalCleanOutput = scrubInternalText(output);
  const finalized = finalizeVerifiedOutput(finalCleanOutput, qaResult);
  if (finalized.qaStatus !== 'approved') {
    trace.push({
      agent: 'QA Reviewer',
      action:
        finalized.qaStatus === 'blocked'
          ? 'Loop perbaikan habis dan output tetap bermasalah; jawaban diganti teks aman (blocked).'
          : 'Loop perbaikan habis; jawaban dikirim dengan catatan QA yang terlihat (degraded).',
      status: 'failed',
      durationMs: 1,
    });
  }
  recordRunSummary({
    surface: params.userId.startsWith('hub:') ? 'hub' : params.requestedMode || 'ngobrol',
    tier: mode,
    branch: intent,
    provider: routeSource,
    routeSource,
    toolIterations: trace.filter((t) => t.action.startsWith('Loop tool iterasi')).length,
    toolsUsed: trace.some((t) => t.action.includes('Tool riset-web dijalankan')) ? ['riset-web'] : [],
    permissionEffect: trace.some((t) => t.action.includes('permission allow'))
      ? 'allow'
      : trace.some((t) => t.action.includes('permission deny'))
        ? 'deny'
        : trace.some((t) => t.action.includes('permission ask'))
          ? 'ask'
          : null,
    compactionTurns: compactedTurns,
    qaStatus: finalized.qaStatus,
    latencyMs: trace.reduce((sum, t) => sum + t.durationMs, 0),
    inputChars: params.prompt.length,
    outputChars: finalized.output.length,
  });
  return {
    runId,
    executionMode: mode,
    requestedExecutionMode: params.executionMode,
    requiresApproval,
    activeAgents,
    editIntent,
    maxAgentLoops,
    loopsUsed,
    qaApproved: finalized.qaApproved,
    qaStatus: finalized.qaStatus,
    qaNotes: finalized.notes,
    output:
      finalized.qaStatus === 'blocked'
        ? finalized.output
        : `${finalized.output}${approvalSuffix}`,
    citations,
    routeSource,
    visionImageCount,
    usedMemoryCount: memory.count,
    appliedTemplateSlug: enrichedSystem.appliedTemplateSlug,
    trace,
    thinkingSummary: buildThinkingSummary({
      tierLabel: mode === 'agentic_full' || mode === 'nawak_clone_11_stage'
        ? 'Tier 3 Agentik'
        : mode === 'thinking_agent' ? 'Tier 2 Berpikir' : 'Tier 1 Cepat',
      trace,
      qaApproved: finalized.qaApproved,
      qaNotes: finalized.notes,
      usedMemoryCount: memory.count,
      citationsCount: citations?.length ?? 0,
    }),
  };
}
