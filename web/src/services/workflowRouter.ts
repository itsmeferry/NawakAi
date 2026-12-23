import type {
  AttachmentItem,
  ComboTier,
  ComposerToolMode,
  LightTaskSubtype,
  ResolvedLanguageCode,
  RoutingStrategy,
  WorkflowType,
} from '../types/nawakai';
import { normalizeClientRegionalPrompt } from './intentRouter';
import { buildPersonalizationContext, isAmbiguousComplexPrompt } from './smartAgent';

export interface WorkflowRouteDecision {
  workflow: WorkflowType;
  comboTier: ComboTier;
  systemPrompt: string;
  outputFormat: 'conversational' | 'structured_markdown' | 'checklist' | 'builder_spec';
  lightTaskSubtype?: LightTaskSubtype;
  label: string;
  reason: string;
}

export interface ClassifyWorkflowOptions {
  toolMode?: ComposerToolMode | null;
  attachments?: AttachmentItem[];
  routingStrategy?: RoutingStrategy;
  language?: ResolvedLanguageCode;
  nickname?: string;
  personalIntelligence?: boolean;
}

const STUDIO_HANDOFF_REGEX =
  /\b(aplikasi android|aplikasi kasir|buatkan aplikasi|buatkan apk|android app|apk|jetpack compose|kotlin|website|web app|landing page|komponen web|komponen react|react component|game 2d|platformer|prototipe|prototype|buat skrip|buat script|tulis script|scaffold|dashboard app|api endpoint|refactor kode|perbaiki bug|fix bug|debug kode|multi-?file|tailwind)\b/i;

const EXPLANATION_ONLY_REGEX =
  /\b(apa itu|jelaskan|perbedaan|cara kerja|arti dari|explain|what is|difference between)\b/i;

const TODO_REGEX =
  /\b(to-?do|checklist|daftar tugas|daftar kerja|action items|rencana kerja|rencana belajar|rencana\s+\w+\s+\d+\s+hari|jadwal harian|task list|buat tugas|langkah-langkah)\b/i;

const SUMMARIZE_REGEX =
  /\b(ringkas|ringkaskan|rangkum|rangkumkan|ringkasan|rangkuman|summarize|summary|intisari|kesimpulan|tldr|tl;dr|catatan rapat|poin penting)\b/i;

const DRAFT_REGEX =
  /\b(draf|draft|pesan whatsapp|chat wa|whatsapp|email|surat|caption|pengumuman|balasan pesan|tulis pesan|copywriting|komentar sopan)\b/i;

const TRANSLATE_REGEX =
  /\b(terjemah|terjemahkan|translate|ke bahasa inggris|ke inggris|ke indonesia|perbaiki tata bahasa|perbaiki kalimat|rapikan kalimat|eyd|grammar|proofread|paraphrase|parafrase)\b/i;

const BRAINSTORM_REGEX =
  /\b(brainstorm|ide cepat|ide konten|gagasan|topik rapat|poin rapat|nama brand|variasi ide|beri ide|rekomendasi ide)\b/i;

function applyRoutingStrategy(baseTier: ComboTier, strategy: RoutingStrategy): ComboTier {
  if (strategy === 'fast') {
    return baseTier === 'combo-builder' ? 'combo-structured' : 'combo-fast';
  }
  if (strategy === 'quality') {
    if (baseTier === 'combo-fast') return 'combo-structured';
    if (baseTier === 'combo-structured') return 'combo-builder';
    return 'combo-builder';
  }
  return baseTier;
}

export function classifyWorkflow(
  inputText: string,
  options: ClassifyWorkflowOptions = {}
): WorkflowRouteDecision {
  const clean = inputText.trim();
  const normalized = normalizeClientRegionalPrompt(clean);
  const lower = normalized.toLowerCase();
  const strategy: RoutingStrategy = options.routingStrategy ?? 'auto-combo';
  const lang: ResolvedLanguageCode = options.language ?? 'id';
  const isEn = lang === 'en';
  const smart = options.personalIntelligence === true;
  const nickname = smart ? options.nickname?.trim() || 'Nawak' : isEn ? 'the user' : 'pengguna';
  const personalization = buildPersonalizationContext({
    enabled: smart,
    nickname: options.nickname,
    language: lang,
    routingStrategy: strategy,
  });
  const hasCodeAttachment = (options.attachments ?? []).some((a) => a.type === 'code');

  const asksExplanationOnly =
    EXPLANATION_ONLY_REGEX.test(lower) &&
    !/\b(buat|bangun|create|build|generate|tulis kode|scaffold)\b/i.test(lower);

  const isStudioHandoff =
    options.toolMode === 'studio' ||
    options.toolMode === 'canvas' ||
    (!asksExplanationOnly &&
      (STUDIO_HANDOFF_REGEX.test(lower) ||
        (hasCodeAttachment && /\b(buat|ubah|refactor|fix|perbaiki|tambah)\b/i.test(lower))));

  if (isStudioHandoff) {
    const comboTier = applyRoutingStrategy('combo-builder', strategy);
    const systemPrompt = isEn
      ? `You are NawakAi Studio Engineer assisting ${nickname}. Deliver clean, production-minded architecture, starter code in Markdown fenced blocks, and practical build steps. Keep the explanation concise and mention that the user can click "Open in Studio" for multi-file workspace editing.`
      : `Kamu adalah NawakAi Studio Engineer yang membantu ${nickname} dengan sikap rendah hati, ramah, dan praktis. Berikan arsitektur ringkas, contoh kode siap pakai dalam blok kode Markdown, dan langkah implementasi yang jelas dalam bahasa Indonesia natural. Di akhir, sarankan pengguna untuk menekan tombol "Buka di Studio" bila ingin melanjutkan di workspace multi-file.`;
    return {
      workflow: 'studio_handoff',
      comboTier,
      systemPrompt: systemPrompt + personalization,
      outputFormat: 'builder_spec',
      label: 'Studio Handoff',
      reason: isEn
        ? 'Detected app, web component, script, or prototype request routed to builder tier.'
        : 'Permintaan pembuatan kode, komponen, skrip, atau prototipe diarahkan ke jalur builder.',
    };
  }

  let subtype: LightTaskSubtype | undefined;
  if (options.toolMode === 'task_plan' || TODO_REGEX.test(lower)) {
    subtype = 'todo_list';
  } else if (
    options.toolMode === 'summarize' ||
    options.toolMode === 'pdf' ||
    options.toolMode === 'research' ||
    SUMMARIZE_REGEX.test(lower)
  ) {
    subtype = 'summarize';
  } else if (DRAFT_REGEX.test(lower)) {
    subtype = 'draft_copy';
  } else if (TRANSLATE_REGEX.test(lower)) {
    subtype = 'translate_polish';
  } else if (BRAINSTORM_REGEX.test(lower)) {
    subtype = 'brainstorm';
  } else if ((options.attachments ?? []).length > 0 && /\b(cek|periksa|baca|olah|rapikan)\b/i.test(lower)) {
    subtype = 'summarize';
  }

  if (subtype) {
    const comboTier = applyRoutingStrategy('combo-structured', strategy);
    const subtypeInstructionMap: Record<LightTaskSubtype, { id: string; en: string; format: WorkflowRouteDecision['outputFormat'] }> = {
      todo_list: {
        id: 'Buat daftar tugas yang jelas, terurut berdasarkan prioritas, dan WAJIB tulis setiap item tugas dengan format checklist Markdown persis `- [ ] <nama tugas>` agar dapat dicentang langsung di aplikasi.',
        en: 'Create a clear, prioritized action checklist and ALWAYS write each task item using exact Markdown `- [ ] <task>` syntax so it renders interactively.',
        format: 'checklist',
      },
      summarize: {
        id: 'Sajikan ringkasan super rapi: 1) Intisari 1-2 kalimat, 2) Poin-poin utama (bullet `•`), dan 3) Tindak lanjut singkat jika relevan.',
        en: 'Provide a concise structured summary: 1) 1-2 sentence takeaway, 2) key bullets, and 3) brief next steps.',
        format: 'structured_markdown',
      },
      draft_copy: {
        id: 'Susun draf pesan/tulisan yang langsung siap dikirim dan disalin, sopan, hangat, dan tidak bertele-tele. Berikan 1 versi utama yang siap pakai plus 1 variasi singkat bila membantu.',
        en: 'Write ready-to-send, copy-friendly draft copy that is warm, clear, and concise.',
        format: 'structured_markdown',
      },
      translate_polish: {
        id: 'Berikan hasil terjemahan atau perbaikan tata bahasa yang natural dan akurat terlebih dahulu, lalu sertakan catatan perbaikan singkat di bawahnya jika diperlukan.',
        en: 'Provide the natural, accurate translation or grammar-polished text first, followed by brief notes only if helpful.',
        format: 'structured_markdown',
      },
      brainstorm: {
        id: 'Berikan 4–6 ide kreatif yang konkret, segar, dan mudah langsung dieksekusi dalam poin-poin terstruktur.',
        en: 'Generate 4–6 concrete, actionable, and fresh ideas in concise structured bullets.',
        format: 'structured_markdown',
      },
    };

    const meta = subtypeInstructionMap[subtype];
    const systemPrompt = isEn
      ? `You are NawakAi—humble, cheerful, friendly, and concise—assisting ${nickname}. Handle this light task efficiently. ${meta.en}`
      : `Kamu adalah NawakAi yang rendah hati, ceria, ramah, dan suportif saat membantu ${nickname}. Kerjakan task ringan ini dengan bahasa Indonesia natural, rapi, ringkas, dan langsung siap pakai. ${meta.id}`;

    return {
      workflow: 'light_task',
      comboTier,
      systemPrompt: systemPrompt + personalization,
      outputFormat: meta.format,
      lightTaskSubtype: subtype,
      label: `Light Task · ${subtype}`,
      reason: isEn
        ? `Detected light task (${subtype}) routed to structured combo tier.`
        : `Terdeteksi task ringan (${subtype}) untuk hasil terstruktur siap pakai.`,
    };
  }

  const smartComplex = smart && isAmbiguousComplexPrompt(clean);
  const comboTier = applyRoutingStrategy(smartComplex ? 'combo-structured' : 'combo-fast', strategy);
  const systemPrompt = isEn
    ? `You are NawakAi: humble, fun, cheerful, friendly, and approachable. Help ${nickname} with clear, helpful, natural answers without unnecessary fluff.`
    : `Kamu adalah NawakAi: asisten pribadi yang rendah hati, fun, ceria, ramah, dan hangat. Pahami bahasa Indonesia santai, typo ringan, bahasa daerah (Jawa, Sunda, Betawi), maupun Bahasa Walikan Malangan (nawak, sam, ayas, umak, ngalam, kera, kadit, utab, kane, ipok, nakam). Jika pengguna menyapa dengan gaya Walikan atau santai, balas dengan nada hangat dan boleh menyelipkan sapaan "nawak" secukupnya tanpa berlebihan atau mengorbankan ketepatan jawaban untuk ${nickname}.`;

  return {
    workflow: 'casual_chat',
    comboTier,
    systemPrompt: systemPrompt + personalization,
    outputFormat: 'conversational',
    label: 'Casual Chat',
    reason: smartComplex
      ? isEn
        ? 'Smart Nawak Agent: ambiguous/complex prompt routed to structured tier.'
        : 'Smart Nawak Agent: prompt ambigu/kompleks diarahkan ke tier terstruktur.'
      : isEn
        ? 'General conversation routed to fast conversational tier.'
        : 'Obrolan umum diarahkan ke tier respons cepat.',
  };
}
