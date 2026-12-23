import crypto from 'node:crypto';
import { retrieveOptInMemories } from './memoryStore.ts';
import { generateChatCompletion } from './omnirouteClient.ts';
import { enrichSystemInstructionWithSuggestion } from './promptEngine.ts';
import {
  hasRegionalOrWalikanMarkers,
  isReformatOrCopyRequest,
  normalizeRegionalAndTypoPrompt,
  pickBestAutoTemplate,
  scrubInternalText,
  VERBATIM_REFORMAT_SYSTEM_RULE,
} from './reasoningEngine.ts';
import { dataStore } from './store.ts';
import { runLiveWebResearch } from './webSearch.ts';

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
  editIntent?: StudioEditIntent;
  maxAgentLoops: number;
  loopsUsed: number;
  qaApproved: boolean;
  qaNotes: string[];
  output: string;
  citations?: Array<{ title: string; url: string; domain: string; snippet: string; verified: boolean }>;
  routeSource: string;
  usedMemoryCount: number;
  appliedTemplateSlug?: string | null;
  trace: OrchestratorStepTrace[];
}

const SECRET_LEAK_REGEX = /(ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,})/;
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
  if (!Array.isArray(raw)) return [];
  const cap = Math.max(1, Math.min(20, maxTurns));
  const valid: ConversationHistoryTurn[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') continue;
    const trimmed = content.trim();
    if (!trimmed) continue;
    valid.push({ role, content: trimmed });
  }
  const sliced = valid.slice(-cap);
  let lastAssistantIdx = -1;
  for (let i = sliced.length - 1; i >= 0; i -= 1) {
    if (sliced[i].role === 'assistant') {
      lastAssistantIdx = i;
      break;
    }
  }
  return sliced.map((turn, idx) => {
    const limit = idx === lastAssistantIdx ? MAX_LAST_ASSISTANT_TURN_CHARS : MAX_HISTORY_TURN_CHARS;
    return {
      role: turn.role,
      content:
        turn.content.length > limit
          ? `${turn.content.slice(0, limit)}\n…[diringkas aman]`
          : turn.content,
    };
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
 * Isyarat Mode Berpikir (`thinking_agent`): perbandingan, keputusan,
 * hitungan, dan pertimbangan risiko/manfaat. Daftar ini harus selaras
 * dengan `THINKING_CUE_PATTERNS` di
 * `prototype/phase-1-web/src/services/intentRouter.ts`.
 */
const THINKING_CUE_PATTERNS = [
  /@(?:berpikir|thinking)\b/i,
  /\b(pikirkan baik-baik|berpikir mendalam|analisis mendalam|pertimbangkan dengan matang)\b/i,
  /\b(bandingkan|perbandingan|kelebihan dan kekurangan|pro dan kontra|untung rugi|risiko dan manfaat|trade-?off)\b/i,
  /\b(mana yang lebih baik|pilih mana|sebaiknya .{0,40}\batau\b|keputusan terbaik|ambil keputusan)\b/i,
  /\b(hitung(?:kan)?|matematika|peluang|probabilitas|logika|persentase kenaikan|bunga majemuk)\b/i,
  /\b(strategi|analisis|evaluasi|kaji)\b.{0,60}\b(risiko|dampak|biaya|manfaat|jangka panjang)\b/i,
];

export function hasThinkingCues(textLower: string): boolean {
  return THINKING_CUE_PATTERNS.some((re) => re.test(textLower));
}

export function detectModeLocally(prompt: string, requestedMode?: string): {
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
  if (hasThinkingCues(lower)) {
    return { mode: 'thinking_agent', intent: 'ngobrol' };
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
  conversationHistory?: ConversationHistoryTurn[];
  activeProjectContext?: ActiveProjectContext | null;
  onPhase?: (phase: 'orchestrator' | 'planner' | 'specialist' | 'qa') => void;
}): Promise<OrchestratorRunResult> {
  const runId = `run_${crypto.randomUUID().slice(0, 10)}`;
  const trace: OrchestratorStepTrace[] = [];

  const sanitizedHistory = sanitizeConversationHistory(params.conversationHistory, MAX_HISTORY_TURNS);
  const sanitizedProjectCtx = sanitizeActiveProjectContext(params.activeProjectContext);

  const tIntent = Date.now();
  const localDetect = detectModeLocally(params.prompt, params.requestedMode);
  // Mode Berpikir eksplisit dari klien dihormati selama tugasnya bukan
  // riset web atau pembangunan Studio, yang tetap Mode Agentik.
  const mode: ExecutionMode =
    params.executionMode === 'nawak_clone_11_stage'
      ? 'nawak_clone_11_stage'
      : params.executionMode === 'thinking_agent' && localDetect.intent === 'ngobrol'
        ? 'thinking_agent'
        : localDetect.mode;
  const intent = params.executionMode === 'nawak_clone_11_stage' ? 'studio' : localDetect.intent;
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

  const isRegionalOrWalikan = hasRegionalOrWalikanMarkers(params.prompt);
  const isReformatTask = isReformatOrCopyRequest(params.prompt) && sanitizedHistory.some((h) => h.role === 'assistant');
  const autoTemplate =
    editIntent === 'MODIFY_EXISTING' || isReformatTask
      ? null
      : await pickBestAutoTemplate({
          prompt: params.prompt,
          intent: intent === 'studio' ? 'studio' : intent === 'research' ? 'research' : 'chat',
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
    });
    const cleanText = scrubInternalText(res.text);
    trace.push({
      agent: 'Ngobrol Specialist',
      action: isReformatTask
        ? `Reformat verbatim 1 blok markdown (histori ${sanitizedHistory.length} pesan).`
        : `Eksekusi jalur cepat (histori ${sanitizedHistory.length} pesan).`,
      status: 'done',
      durationMs: Math.max(1, Date.now() - tSpec),
    });

    return {
      runId,
      executionMode: 'fast_agent',
      editIntent,
      maxAgentLoops: 1,
      loopsUsed: 1,
      qaApproved: !SECRET_LEAK_REGEX.test(cleanText),
      qaNotes: ['Jalur cepat selesai tanpa loop tambahan.'],
      output: SECRET_LEAK_REGEX.test(cleanText) ? '[Output disensor oleh proteksi keamanan]' : cleanText,
      routeSource: res.routeSource,
      usedMemoryCount: memories.length,
      appliedTemplateSlug: enrichedSystem.appliedTemplateSlug,
      trace,
    };
  }

  // thinking_agent / agentic_full: Orchestrator -> Planner -> Specialist
  // -> QA Reviewer. Mode Berpikir dibatasi 3 loop dan tidak menjalankan
  // riset web; Mode Agentik memakai 5 loop.
  params.onPhase?.('orchestrator');
  const maxAgentLoops = mode === 'thinking_agent' ? 3 : 5;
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
      });
      output = scrubInternalText(res.text);
      routeSource = res.routeSource;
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
    operation: `orchestrator.${mode}.${intent}${editIntent ? `.${editIntent.toLowerCase()}` : ''}`,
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
    editIntent,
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
    trace,
  };
}
