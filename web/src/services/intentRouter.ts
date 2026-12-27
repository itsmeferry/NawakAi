import type {
  AgentRole,
  AttachmentItem,
  ComposerToolMode,
  RoutingDestination,
  RoutingResult,
} from '../types/nawakai';
import { isAmbiguousComplexPrompt, smartMemoryEnabled } from './smartAgent';
import { resolveAgentRoute, type AgentRouteMeta } from './agentRoute';

export type ExecutionMode = 'fast_agent' | 'thinking_agent' | 'agentic_full';
export type InputChannel = 'chat' | 'voice' | 'studio';
export type NawakAgentRole = AgentRole;

export interface RoutingInput {
  text: string;
  originSurface: 'Voice' | 'Ngobrol' | 'Studio' | 'Home';
  attachments?: AttachmentItem[];
  forcedMode?: 'NGOBROL' | 'STUDIO';
  channel?: InputChannel;
  toolMode?: ComposerToolMode | null;
  memoryOptIn?: boolean;
  personalIntelligence?: boolean;
}

export interface BffDispatchPayload {
  agentId: 'agent-itsmefsw';
  executionMode: ExecutionMode;
  surface: RoutingInput['originSurface'];
  channel: InputChannel;
  prompt: string;
  /** Intent penalaran (canvas/learning) diteruskan ke BFF orchestrator. */
  intent?: 'canvas' | 'learning';
  activeAgents: NawakAgentRole[];
  requiresApproval: boolean;
  route: AgentRouteMeta;
  stream: true;
  options: {
    useMemory: boolean;
    smartAgent: boolean;
    maxAgentLoops: 1 | 3 | 5;
    preferLowLatency: boolean;
  };
}

const CLIENT_REGIONAL_LEXICON: ReadonlyArray<[RegExp, string]> = [
  [/\bkucinh\b/gi, 'kucing'],
  [/\bsmut\b/gi, 'semut'],
  [/\bgmbr\b/gi, 'gambar'],
  [/\bvidio\b/gi, 'video'],
  [/\btlg\b/gi, 'tolong'],
  [/\btulung\b/gi, 'tolong'],
  [/\bbikinin\b/gi, 'buatkan'],
  [/\bcariin\b/gi, 'carikan'],
  [/\brangkumin\b/gi, 'rangkumkan'],
  [/\bringkesin\b/gi, 'ringkaskan'],
  [/\bsam\b/gi, 'mas'],
  [/\bnawak\b/gi, 'kawan'],
  [/\bkera\b/gi, 'anak'],
  [/\bngalam\b/gi, 'malang'],
  [/\bayas\b/gi, 'saya'],
  [/\bumak\b/gi, 'kamu'],
  [/\bkadit\b/gi, 'tidak'],
  [/\butab\b/gi, 'batu'],
  [/\bkane\b/gi, 'enak'],
  [/\bipok\b/gi, 'kopi'],
  [/\bnakam\b/gi, 'makan'],
  [/\bolib\b/gi, 'beli'],
  [/\bhalokes\b/gi, 'sekolah'],
  [/\bhelom\b/gi, 'pulang'],
  [/\butub\b/gi, 'butuh'],
  [/\bgawekno\b/gi, 'buatkan'],
  [/\bgawekan\b/gi, 'buatkan'],
  [/\bgolekno\b/gi, 'carikan'],
  [/\bringkesno\b/gi, 'ringkaskan'],
  [/\brangkumno\b/gi, 'rangkumkan'],
  [/\bpengen\b/gi, 'ingin'],
  [/\bpiye\b/gi, 'bagaimana'],
  [/\biso\s+ora\b/gi, 'bisa tidak'],
  [/\bsinau\b/gi, 'belajar'],
  [/\bdino\b/gi, 'hari'],
  [/\bnyieunkeun\b/gi, 'buatkan'],
  [/\bpangneangankeun\b/gi, 'carikan'],
  [/\bringkeskeun\b/gi, 'ringkaskan'],
  [/\bhayang\b/gi, 'ingin'],
  [/\bkumaha\b/gi, 'bagaimana'],
];

export function normalizeClientRegionalPrompt(text: string): string {
  let out = text.replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of CLIENT_REGIONAL_LEXICON) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, ' ').trim();
}

const HIGH_IMPACT_PATTERNS = [
  /\b(publish|deploy|release|hapus permanen|delete all|drop table|transfer|bayar|spend|kirim email|send message|push to main|merge main)\b/i,
];

const STUDIO_PATTERNS = [
  /\b(aplikasi android|aplikasi kasir|buatkan aplikasi|buatkan apk|android app|apk|jetpack compose|kotlin|website|web app|toko online|e-commerce|portofolio|portfolio|game|platformer|multi-?file|perbaiki bug|fix bug|debug|scaffold|dashboard app|kode project|code workspace|nawak\s*clone|replica|klon\s*aplikasi|duplikasi\s*ui|clone\s*ui)\b/i,
];

const NGOBROL_PATTERNS = [
  /\b(caption|instagram|sosmed|artikel|tulis|write|ringkas|ringkaskan|rangkum|rangkumkan|summarize|summary|pdf|dokumen|document|poster|gambar|image|ilustrasi|video|klip|animasi|brainstorm|riset|research|carikan|jelaskan|explain|email draft|terjemahkan|translate|rencana|resep)\b/i,
];

const AMBIGUOUS_PATTERNS = [
  /^(bantu saya|help me|tolong|test|cek|mulai|apa saja|\?+)$/i,
];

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

export function hasThinkingCues(text: string, smartAgent?: boolean): boolean {
  const textLower = text.toLowerCase();
  if (EXPLICIT_THINKING_PATTERNS.some((re) => re.test(textLower))) return true;
  if (STRONG_THINKING_PATTERNS.some((re) => re.test(textLower))) return true;
  // Smart Nawak Agent: prompt ambigu/kompleks naik Mode Berpikir lebih
  // mudah. Pertanyaan sepele tetap fast (tidak cocok pola ambigu).
  if (smartAgent && isAmbiguousComplexPrompt(text)) return true;
  if (!WEAK_THINKING_PATTERNS.some((re) => re.test(textLower))) return false;
  const wordCount = textLower.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 10) return true;
  // Smart: isyarat lemah cukup 8 kata (standar 10) untuk naik Berpikir;
  // jebakan sepele ("sebaiknya nasi atau mie", 7 kata) tetap fast.
  if (smartAgent && wordCount >= 8) return true;
  if (THINKING_STAKES_PATTERN.test(textLower)) return true;
  if (hasNonTrivialMath(textLower)) return true;
  return false;
}

function inferInputChannel(input: RoutingInput): InputChannel {
  if (input.channel) return input.channel;
  if (input.originSurface === 'Voice') return 'voice';
  if (input.originSurface === 'Studio') return 'studio';
  return 'chat';
}

function resolveExecutionModePlan(params: {
  destination: RoutingDestination;
  channel: InputChannel;
  toolMode?: ComposerToolMode | null;
  hasCodeAttachment: boolean;
  requiresApproval: boolean;
  memoryOptIn: boolean;
  personalIntelligence?: boolean;
  textLower: string;
}): { executionMode: ExecutionMode; activeAgents: NawakAgentRole[] } {
  const isDeepResearch =
    params.toolMode === 'research' || /\b(riset mendalam|deep research)\b/i.test(params.textLower);
  const isSingleToolFast =
    params.toolMode === 'image' ||
    params.toolMode === 'video' ||
    params.toolMode === 'canvas' ||
    /\b(ekspor|export)\s+(pdf|docx|xlsx|csv)\b/i.test(params.textLower);

  const shouldUseAgenticFull =
    params.destination === 'STUDIO' ||
    isDeepResearch ||
    params.hasCodeAttachment ||
    params.requiresApproval;

  if (shouldUseAgenticFull && !(isSingleToolFast && !params.requiresApproval && params.destination !== 'STUDIO' && !params.hasCodeAttachment)) {
    const specialists: NawakAgentRole[] = [];
    if (params.destination === 'STUDIO' || params.hasCodeAttachment) {
      specialists.push('Studio Engineer');
    }
    if (isDeepResearch) {
      specialists.push('Research Agent');
    }
    if (specialists.length === 0) {
      specialists.push('Ngobrol Specialist');
    }
    const activeAgents: NawakAgentRole[] = [
      'Intent Analyst',
      'Orchestrator',
      'Planner',
      ...specialists,
      ...(params.memoryOptIn ? (['Memory & Context Agent'] as NawakAgentRole[]) : []),
      'QA Reviewer',
    ];
    return { executionMode: 'agentic_full', activeAgents };
  }

  const shouldUseThinking =
    params.destination === 'NGOBROL' &&
    !isSingleToolFast &&
    hasThinkingCues(params.textLower, params.personalIntelligence);

  if (shouldUseThinking) {
    const activeAgents: NawakAgentRole[] = [
      'Intent Analyst',
      'Planner',
      'Ngobrol Specialist',
      ...(params.memoryOptIn ? (['Memory & Context Agent'] as NawakAgentRole[]) : []),
      'QA Reviewer',
    ];
    return { executionMode: 'thinking_agent', activeAgents };
  }

  const baseFastAgents: NawakAgentRole[] =
    params.channel === 'voice'
      ? ['Voice Interface Agent', 'Intent Analyst', 'Ngobrol Specialist']
      : ['Intent Analyst', 'Ngobrol Specialist'];
  if (params.memoryOptIn) {
    baseFastAgents.push('Memory & Context Agent');
  }
  return { executionMode: 'fast_agent', activeAgents: baseFastAgents };
}

export function routeIntent(input: RoutingInput): RoutingResult {
  const cleanText = input.text.trim();
  const normalizedText = normalizeClientRegionalPrompt(cleanText);
  const lower = normalizedText.toLowerCase();
  const hasCodeAttachment = (input.attachments ?? []).some((a) => a.type === 'code');
  const channel = inferInputChannel(input);
  const memoryOptIn = smartMemoryEnabled(input.personalIntelligence, input.memoryOptIn);

  const requiresApproval = HIGH_IMPACT_PATTERNS.some((re) => re.test(lower));
  const approvalReason = requiresApproval
    ? 'Permintaan menyebut aksi berdampak tinggi (publikasi/hapus/eksternal). Konfirmasi eksplisit diperlukan sebelum dijalankan.'
    : undefined;

  if (input.forcedMode) {
    const isStudio = input.forcedMode === 'STUDIO';
    const { executionMode, activeAgents } = resolveExecutionModePlan({
      destination: input.forcedMode,
      channel,
      toolMode: input.toolMode,
      hasCodeAttachment,
      requiresApproval,
      memoryOptIn,
      personalIntelligence: input.personalIntelligence,
      textLower: lower,
    });
    return {
      destination: input.forcedMode,
      reason: isStudio
        ? 'Diarahkan ke NawakStudio berdasarkan pilihan manual Anda untuk workspace project multi-file.'
        : 'Diarahkan ke NawakNgobrol berdasarkan pilihan manual Anda untuk percakapan dan hasil cepat.',
      confidence: 1.0,
      suggestedSkills: isStudio
        ? ['skill-android-scaffold', 'skill-code-debug']
        : ['skill-copywriter', 'skill-pdf-summary'],
      requiresApproval,
      approvalReason,
      taskPlan: isStudio
        ? [
            'Analisis tujuan & arsitektur project',
            'Siapkan struktur file & template workspace',
            'Tampilkan pratinjau & verifikasi log build',
          ]
        : [
            'Pahami konteks & lampiran pengguna',
            'Susun draf atau ringkasan terstruktur',
            'Sajikan hasil dengan opsi tindak lanjut',
          ],
      executionMode,
      activeAgents,
    };
  }

  if (cleanText.length < 4 || AMBIGUOUS_PATTERNS.some((re) => re.test(cleanText))) {
    const { executionMode, activeAgents } = resolveExecutionModePlan({
      destination: 'NEEDS_CLARIFICATION',
      channel,
      toolMode: input.toolMode,
      hasCodeAttachment,
      requiresApproval: false,
      memoryOptIn,
      personalIntelligence: input.personalIntelligence,
      textLower: lower,
    });
    return {
      destination: 'NEEDS_CLARIFICATION',
      reason:
        'Permintaan masih terlalu umum untuk memilih antara obrolan cepat (Ngobrol) atau pembangunan project (Studio).',
      confidence: 0.42,
      suggestedSkills: ['skill-copywriter', 'skill-task-planner'],
      requiresApproval: false,
      taskPlan: ['Minta satu klarifikasi singkat kepada pengguna'],
      executionMode,
      activeAgents,
      clarificationPrompt:
        'Apakah Anda ingin membuat konten/ringkasan cepat di NawakNgobrol, atau membangun aplikasi/website di NawakStudio?',
    };
  }

  // Whole-sentence evaluation: handle negation or mixed intents like "jelaskan cara kerja android tanpa membuat project"
  const asksExplanationOnly =
    /\b(jelaskan|apa itu|perbedaan|explain|ringkas|tips)\b/i.test(lower) &&
    !/\b(buat aplikasi|bangun website|buat game|scaffold|perbaiki bug)\b/i.test(lower);

  const matchesStudio = !asksExplanationOnly && (STUDIO_PATTERNS.some((re) => re.test(lower)) || hasCodeAttachment);
  const matchesNgobrol = NGOBROL_PATTERNS.some((re) => re.test(lower));

  let destination: RoutingDestination = 'NGOBROL';
  let reason =
    'Permintaan cocok untuk respons cepat, penulisan, atau analisis ringan di NawakNgobrol.';
  let confidence = 0.78;
  let suggestedSkills = ['skill-copywriter', 'skill-research'];
  let taskPlan = [
    'Analisis maksud memetakan permintaan ke NawakNgobrol',
    'Eksekusi jawaban menyusun respons terstruktur & artifact siap pakai',
    'Pemeriksaan hasil memverifikasi kejelasan keluaran',
  ];

  if (matchesStudio && !matchesNgobrol) {
    destination = 'STUDIO';
    reason =
      'Permintaan membutuhkan pembuatan atau perbaikan project terstruktur (kode, file tree, dan pratinjau) di NawakStudio.';
    confidence = 0.91;
    suggestedSkills = ['skill-nawak-clone', 'skill-android-scaffold', 'skill-web-builder', 'skill-code-debug'];
    taskPlan = [
      'Analisis maksud mengklasifikasikan tugas pembangunan project',
      'Penyusunan rencana daftar file & arsitektur',
      'Eksekusi kode menyiapkan workspace & pratinjau interaktif',
    ];
  } else if (matchesStudio && matchesNgobrol) {
    // Example: "buat gambar poster untuk website toko online" vs "bangun website toko online dengan ringkasan"
    if (/\b(buat aplikasi|bangun website|buat website|buat game|perbaiki bug)\b/i.test(lower)) {
      destination = 'STUDIO';
      reason =
        'Fokus utama kalimat adalah membangun produk digital multi-file, sehingga diarahkan ke NawakStudio.';
      confidence = 0.85;
      suggestedSkills = ['skill-web-builder', 'skill-android-scaffold'];
      taskPlan = [
        'Identifikasi tipe project & tujuan utama',
        'Buat struktur file awal di NawakStudio',
        'Tampilkan rencana kerja & pratinjau interaktif',
      ];
    }
  } else if (/\b(pdf|ringkas|summarize)\b/i.test(lower)) {
    suggestedSkills = ['skill-pdf-summary', 'skill-doc-writer'];
    reason = 'Permintaan ringkasan atau dokumen lebih tepat ditangani di NawakNgobrol dengan kartu artifact.';
    confidence = 0.89;
  } else if (/\b(poster|gambar|image|ilustrasi)\b/i.test(lower)) {
    suggestedSkills = ['skill-image-concept', 'skill-copywriter'];
    reason = 'Permintaan konsep visual atau poster diarahkan ke NawakNgobrol dengan pratinjau konsep lokal.';
    confidence = 0.87;
  } else if (cleanText.split(/\s+/).length <= 2 && !matchesNgobrol && !matchesStudio) {
    const { executionMode, activeAgents } = resolveExecutionModePlan({
      destination: 'NEEDS_CLARIFICATION',
      channel,
      toolMode: input.toolMode,
      hasCodeAttachment,
      requiresApproval: false,
      memoryOptIn,
      personalIntelligence: input.personalIntelligence,
      textLower: lower,
    });
    return {
      destination: 'NEEDS_CLARIFICATION',
      reason: 'Konteks singkat ini bisa berarti diskusi ringan atau pembuatan project. Perlu satu klarifikasi.',
      confidence: 0.51,
      suggestedSkills: ['skill-copywriter'],
      requiresApproval: false,
      taskPlan: ['Tanyakan workspace tujuan kepada pengguna'],
      executionMode,
      activeAgents,
      clarificationPrompt: `Untuk "${cleanText}", apakah Anda ingin berdiskusi di Ngobrol atau membuka workspace project di Studio?`,
    };
  }

  const { executionMode, activeAgents } = resolveExecutionModePlan({
    destination,
    channel,
    toolMode: input.toolMode,
    hasCodeAttachment,
    requiresApproval,
    memoryOptIn,
    personalIntelligence: input.personalIntelligence,
    textLower: lower,
  });

  return {
    destination,
    reason,
    confidence,
    suggestedSkills,
    requiresApproval,
    approvalReason,
    taskPlan,
    executionMode,
    activeAgents,
  };
}

export function buildBffDispatchPayload(
  input: RoutingInput,
  route: RoutingResult
): BffDispatchPayload {
  const channel = inferInputChannel(input);
  const useMemory = smartMemoryEnabled(input.personalIntelligence, input.memoryOptIn) && route.activeAgents.includes('Memory & Context Agent');
  return {
    agentId: 'agent-itsmefsw',
    executionMode: route.executionMode,
    surface: input.originSurface,
    channel,
    prompt: input.text.trim(),
    activeAgents: route.activeAgents,
    requiresApproval: route.requiresApproval,
    route: resolveAgentRoute({
      surface: input.originSurface,
      tier: route.executionMode,
      toolMode: input.toolMode,
      branch: route.destination === 'STUDIO' ? 'studio' : undefined,
    }),
    stream: true,
    options: {
      useMemory,
      smartAgent: Boolean(input.personalIntelligence),
      maxAgentLoops:
        route.executionMode === 'fast_agent'
          ? 1
          : route.executionMode === 'thinking_agent'
            ? 3
            : 5,
      preferLowLatency: route.executionMode === 'fast_agent' || channel === 'voice',
    },
  };
}

/**
 * Opsi memori chat ringan fast_agent (/chat/completions): memori hanya
 * bila Smart Nawak Agent DAN opt-in memori menyala; server tetap
 * memeriksa auth + consent, jadi tamu/consent mati tidak pernah
 * menerima konteks memori.
 */
export function lightChatMemoryOptions(
  smartAgent?: boolean,
  memoryOptIn?: boolean
): { useMemory: boolean; smartAgent: boolean } {
  return {
    useMemory: smartMemoryEnabled(smartAgent, memoryOptIn),
    smartAgent: Boolean(smartAgent),
  };
}

export interface NgobrolDispatchDecision {
  /** `orchestrator_thinking` = kirim ke BFF POST /orchestrator/run. */
  route: 'orchestrator_thinking' | 'chat';
  executionMode: ExecutionMode;
  reason: string;
  destination: RoutingDestination;
  requiresApproval: boolean;
  payload?: BffDispatchPayload;
}

/**
 * Isyarat canvas/learning sisi klien, cermin heuristik server
 * (server/reasoningEngine.ts). Presedensi bersama:
 * tool/@mention eksplisit > media/riset eksplisit > canvas/learning
 * kuat > isyarat berpikir > chat ringan.
 */
export const CANVAS_CUE_PATTERN =
  /\b(canvas|dokumen panjang)\b|\b(buat|buatkan|tulis|tuliskan|edit|revisi|susun|draft|draf|perbaiki)\b[^.]{0,50}\b(dokumen|draf|draft|naskah|artikel|surat|esai|essay|cerpen|puisi|proposal|laporan|makalah|skripsi|pidato|email formal|bab)\b|\b(draf|draft)\s+(surat|artikel|dokumen|naskah|proposal|esai)\b/i;
export const LEARNING_STRONG_CUE_PATTERN =
  /\b(ajari|ajarkan|mengajar|tutorial|kuis|latihan soal|soal latihan|belajar|sinau|panduan belajar|materi pelajaran|langkah demi langkah)\b/i;

export function detectCanvasLearningCue(
  prompt: string
): 'canvas' | 'learning' | null {
  const lower = normalizeClientRegionalPrompt(prompt).toLowerCase();
  if (CANVAS_CUE_PATTERN.test(lower)) return 'canvas';
  if (LEARNING_STRONG_CUE_PATTERN.test(lower)) return 'learning';
  return null;
}

const NGOBROL_MEDIA_GENERATION_PATTERN =
  /\b(buatkan|buat|bikin|generate|render)\b.{0,40}\b(gambar|image|poster|ilustrasi|video|klip|animasi)\b/i;

/**
 * Keputusan dispatch NawakNgobrol (B1): hanya prompt Ngobrol berisyarat
 * Mode Berpikir yang diarahkan ke orchestrator BFF agar melewati
 * Planner → Specialist → QA Reviewer dan verifier. Chat ringan, mode
 * tool eksplisit (gambar/video/riset/pdf/Studio/dll.), lampiran kode,
 * dan permintaan generasi media tetap jalur chat yang sudah ada.
 */
export function decideNgobrolDispatch(params: {
  prompt: string;
  toolMode?: ComposerToolMode | null;
  attachments?: AttachmentItem[];
  memoryOptIn?: boolean;
  personalIntelligence?: boolean;
}): NgobrolDispatchDecision {
  if (params.toolMode && params.toolMode !== 'canvas' && params.toolMode !== 'learning') {
    return {
      route: 'chat',
      executionMode: params.toolMode === 'studio' ? 'agentic_full' : 'fast_agent',
      destination: params.toolMode === 'studio' ? 'STUDIO' : 'NGOBROL',
      requiresApproval: routeIntent({ text: params.prompt, originSurface: 'Ngobrol', attachments: params.attachments }).requiresApproval,
      reason: `Mode tool ${params.toolMode} tetap jalur khusus yang sudah ada.`,
    };
  }
  if ((params.attachments ?? []).some((a) => a.type === 'code')) {
    return {
      route: 'chat',
      executionMode: 'agentic_full',
      destination: 'STUDIO',
      requiresApproval: routeIntent({ text: params.prompt, originSurface: 'Ngobrol', attachments: params.attachments }).requiresApproval,
      reason: 'Lampiran kode tetap jalur Studio/eskalasi yang sudah ada.',
    };
  }
  if (NGOBROL_MEDIA_GENERATION_PATTERN.test(params.prompt)) {
    return {
      route: 'chat',
      executionMode: 'fast_agent',
      destination: 'NGOBROL',
      requiresApproval: false,
      reason: 'Permintaan generasi media tetap jalur gambar/video yang sudah ada.',
    };
  }
  const input: RoutingInput = {
    text: params.prompt,
    originSurface: 'Ngobrol',
    attachments: params.attachments,
    toolMode: null,
    memoryOptIn: params.memoryOptIn,
    personalIntelligence: params.personalIntelligence,
  };
  const route = routeIntent(input);
  // Canvas/learning kuat (tool mode eksplisit atau isyarat bunyi prompt)
  // naik ke orchestrator Mode Berpikir agar dapat template + verifier;
  // media/riset eksplisit sudah menang di cabang-cabang di atas.
  const canvasLearning =
    params.toolMode === 'canvas' || params.toolMode === 'learning'
      ? params.toolMode
      : detectCanvasLearningCue(params.prompt);
  if (canvasLearning && route.destination !== 'STUDIO') {
    const payload = buildBffDispatchPayload(input, {
      ...route,
      executionMode: 'thinking_agent',
    });
    payload.intent = canvasLearning;
    return {
      route: 'orchestrator_thinking',
      executionMode: 'thinking_agent',
      destination: route.destination,
      requiresApproval: route.requiresApproval,
      reason: `Intent ${canvasLearning} diarahkan ke orchestrator BFF Mode Berpikir.`,
      payload,
    };
  }
  if (route.destination === 'NGOBROL' && route.executionMode === 'thinking_agent') {
    return {
      route: 'orchestrator_thinking',
      executionMode: 'thinking_agent',
      destination: route.destination,
      requiresApproval: route.requiresApproval,
      reason: 'Prompt Ngobrol berisyarat Mode Berpikir diarahkan ke orchestrator BFF.',
      payload: buildBffDispatchPayload(input, route),
    };
  }
  return {
    route: 'chat',
    executionMode: route.executionMode,
    destination: route.destination,
    requiresApproval: route.requiresApproval,
    reason: 'Chat ringan atau tujuan non-Ngobrol tetap jalur chat yang sudah ada.',
  };
}

export const APP_CURRENT_VERSION = '0.12.2-stable';
export const APP_VERSION_CODE = 140;

export function compareSemVer(candidate: string, current: string): number {
  const parse = (v: string) => {
    const clean = v.trim().replace(/^v/i, '');
    const [core, pre = ''] = clean.split('-', 2);
    const nums = core.split('.').map((n) => parseInt(n, 10) || 0);
    return {
      major: nums[0] ?? 0,
      minor: nums[1] ?? 0,
      patch: nums[2] ?? 0,
      pre,
    };
  };
  const a = parse(candidate);
  const b = parse(current);
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  // Skema NawakAi (VERSIONING.md): patch naik selama RC satu siklus
  // (0.12.0-rc … 0.12.4-rc, Build 133–137), lalu stable menjadi
  // 0.12.0-stable (suffix -stable resmi mulai bump stable/hotfix
  // berikutnya; rilis lama tanpa suffix seperti 0.12.0/0.12.1 tetap
  // tahap stable). Jadi dalam minor yang sama tahap stable selalu
  // lebih baru dari beta/rc berapa pun patch-nya — patch tidak boleh
  // dibandingkan sebelum tahap, kalau tidak 0.12.0-stable kalah dari
  // 0.12.4-rc dan updater tidak pernah memicu update ke stable.
  // Antar-stable patch yang menentukan (hotfix 0.12.2-stable >
  // 0.12.1-stable > 0.12.0-stable); antar-prerelease patch lalu nama
  // tahap (rc > beta pada patch sama).
  const stageRank = (pre: string) => (pre === '' || pre === 'stable' ? 2 : pre === 'rc' ? 1 : 0);
  const rankDiff = stageRank(a.pre) - stageRank(b.pre);
  if (rankDiff !== 0) return rankDiff;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (stageRank(a.pre) === 2) return 0; // -stable == tanpa suffix (rilis lama)
  return a.pre.localeCompare(b.pre);
}

export interface AssistantReplyPayload {
  thinkingSteps: import('../types/nawakai').ThinkingStep[];
  thinkingSummary: string;
  content: string;
  artifact?: import('../types/nawakai').ArtifactSummary;
  codeBlock?: { language: string; code: string };
  imagePreviewLabel?: string;
}

export function buildThinkingSteps(params: {
  prompt: string;
  attachments?: AttachmentItem[];
  toolMode?: import('../types/nawakai').ComposerToolMode | null;
  personalIntelligence?: boolean;
  nickname?: string;
}): import('../types/nawakai').ThinkingStep[] {
  const clean = params.prompt.trim();
  const lower = clean.toLowerCase();
  const atts = params.attachments ?? [];
  const wantsInspection = /\b(check|cek|periksa|lihat|analisis|analisa|review|audit|baca)\b/i.test(lower);
  const steps: import('../types/nawakai').ThinkingStep[] = [];

  if (wantsInspection && atts.length === 0 && clean.split(/\s+/).length <= 5) {
    steps.push(
      {
        id: 'step-1',
        kind: 'intent',
        title: `Memeriksa konteks permintaan "${clean}"`,
        detail: 'Mencari berkas, gambar, atau tautan yang dilampirkan pada pesan.',
      },
      {
        id: 'step-2',
        kind: 'context',
        title: 'Memeriksa lampiran & isi ruang kerja lokal',
        detail: 'Tidak ditemukan lampiran foto, dokumen, maupun potongan kode yang disematkan.',
      },
      {
        id: 'step-3',
        kind: 'compose',
        title: 'Menyusun klarifikasi singkat yang siap ditindaklanjuti',
        detail: 'Meminta pengguna melampirkan berkas atau menempelkan materi lewat tombol +.',
      }
    );
    return steps;
  }

  steps.push({
    id: 'step-1',
    kind: 'intent',
    title: 'Memahami permintaan',
    detail: `Menangkap inti pesan "${clean.slice(0, 56)}${clean.length > 56 ? '…' : ''}".`,
  });

  if (atts.length > 0) {
    steps.push({
      id: 'step-2',
      kind: 'context',
      title: `Memeriksa ${atts.length} lampiran`,
      detail: `Menelaah konteks dari ${atts.map((a) => a.name).join(', ')}.`,
    });
  } else if (params.toolMode === 'image') {
    steps.push({
      id: 'step-2',
      kind: 'context',
      title: 'Menyesuaikan konsep & gaya visual',
      detail: 'Memetakan komposisi, pencahayaan, dan detail utama gambar.',
    });
  } else if (params.toolMode === 'video') {
    steps.push({
      id: 'step-2',
      kind: 'context',
      title: 'Merencanakan adegan & gerakan video',
      detail: 'Menentukan transisi visual, durasi, dan framing video.',
    });
  } else if (params.personalIntelligence) {
    steps.push({
      id: 'step-2',
      kind: 'context',
      title: 'Menalar & memeriksa konteks',
      detail: `Menyesuaikan jawaban dengan preferensi percakapan untuk ${params.nickname || 'Nawak'}.`,
    });
  } else {
    steps.push({
      id: 'step-2',
      kind: 'context',
      title: 'Menalar & memeriksa konteks',
      detail: 'Menghubungkan poin penting dan alur percakapan sebelumnya.',
    });
  }

  if (params.toolMode === 'image') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Menghasilkan gambar',
      detail: 'Memproses render gambar resolusi tinggi dan menyiapkannya di obrolan.',
    });
  } else if (params.toolMode === 'video') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Merender & menyiapkan video',
      detail: 'Memproses klip video dan menyematkan pemutar di obrolan.',
    });
  } else if (params.toolMode === 'canvas') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Menyiapkan struktur Canvas',
      detail: 'Membentuk draf kode atau tulisan yang bisa dilanjutkan ke Studio.',
    });
  } else if (params.toolMode === 'research') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Menyusun ringkasan riset',
      detail: 'Merangkum temuan utama dan referensi yang relevan.',
    });
  } else if (params.toolMode === 'learning') {
    steps.push({
      id: 'step-3',
      kind: 'tool',
      title: 'Menyusun panduan belajar bertahap',
      detail: 'Memecah topik menjadi penjelasan singkat, contoh, dan latihan.',
    });
  } else {
    steps.push({
      id: 'step-3',
      kind: 'compose',
      title: 'Menyusun jawaban',
      detail: 'Merapikan kalimat agar jelas, ringkas, dan siap dibaca.',
    });
  }

  if (atts.length > 0 || params.toolMode) {
    steps.push({
      id: 'step-4',
      kind: 'compose',
      title: 'Memvalidasi hasil sebelum ditampilkan',
      detail: 'Memeriksa kelengkapan dan kesesuaian hasil dengan permintaan.',
    });
  }
  return steps;
}

export function generateLocalAssistantPayload(params: {
  prompt: string;
  attachments?: AttachmentItem[];
  toolMode?: import('../types/nawakai').ComposerToolMode | null;
  personalIntelligence?: boolean;
  nickname?: string;
  themeName?: string;
}): AssistantReplyPayload {
  const clean = params.prompt.trim();
  const lower = clean.toLowerCase();
  const atts = params.attachments ?? [];
  const thinkingSteps = buildThinkingSteps(params);

  const wantsInspection = /\b(check|cek|periksa|lihat|analisis|analisa|review|audit|baca)\b/i.test(lower);
  if (wantsInspection && atts.length === 0 && clean.split(/\s+/).length <= 5) {
    return {
      thinkingSteps,
      thinkingSummary: 'Belum ada dokumen atau gambar terlampir',
      content:
        'Sepertinya file, gambar, tautan, atau teksnya belum terlampir di pesan kamu.\n\nSilakan ketuk tombol + di kiri bawah untuk melampirkan foto, dokumen, atau tempelkan apa yang ingin dicek, nanti langsung saya periksa.',
    };
  }

  return {
    thinkingSteps,
    thinkingSummary: 'Koneksi ke server AI belum tersedia',
    content:
      'Koneksi ke server AI NawakAi belum dapat dijangkau saat ini. Periksa jaringan internet Anda lalu tekan "Coba lagi".',
  };
}
