import {
  callCloudflareChatCompletion,
  callGeminiTextWithFallback,
  callGroqChatCompletion,
  callOmniRouteChatCompletion,
  callOpenAiChatCompletion,
  callOpenRouterChatCompletion,
  callRequestyChatCompletion,
  classifyLlmErrorCode,
  extractHttpStatus,
  getProviderCooldownRemainingMs,
  recordLlmDiagnosticError,
  recordProviderFailure,
  resolveLlmProviderPriority,
  sanitizeLogError,
} from './omnirouteClient.ts';
import { serverConfig } from './config.ts';
import {
  CURATED_SEED_TEMPLATES,
  searchPromptTemplates,
  type PromptSurface,
  type PromptTemplateRecord,
} from './promptEngine.ts';
import { dataStore } from './store.ts';
import { resolveSelectedSkill } from './skillRegistry.ts';

/**
 * Latensi tahap 3: planner LLM bersifat opsional (fallback heuristik selalu
 * tersedia), jadi timeout per provider dipangkas dan total anggaran planner
 * dibatasi. Sebelumnya rantai fallback bisa menumpuk 8+13+10+6 detik
 * sebelum jawaban dimulai.
 */
export const PLANNER_TIMEOUTS_MS = {
  groq: 4000,
  gemini: 6000,
  openrouter: 5000,
  requesty: 5000,
  cloudflare: 4000,
  openai: 4000,
} as const;
export const PLANNER_TOTAL_BUDGET_MS = 6000;

export type ReasoningIntent =
  | 'chat'
  | 'research'
  | 'image'
  | 'video'
  | 'pdf'
  | 'summarize'
  | 'studio'
  | 'task_plan'
  | 'canvas'
  | 'learning';

export interface ReasoningPlanInput {
  userId?: string;
  prompt: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  attachments?: Array<{ name: string; type: string; previewSummary?: string }>;
  activeSkill?: string | null;
  surface?: PromptSurface;
}

export interface ReasoningPlan {
  normalizedPrompt: string;
  intent: ReasoningIntent;
  confidence: number;
  toolPrompt: string;
  clarificationNeeded: boolean;
  clarificationQuestion: string;
  thinkingPlan: string[];
  suggestedTemplateSlug: string | null;
  source: 'llm-planner' | 'heuristic';
  plannerError?: string | null;
  /** True bila planner LLM sengaja dilewati karena heuristik sudah yakin (bukan kegagalan). */
  plannerSkipped?: boolean;
  plannerDecisionReason?: string;
}

const VALID_INTENTS = new Set<ReasoningIntent>([
  'chat',
  'research',
  'image',
  'video',
  'pdf',
  'summarize',
  'studio',
  'task_plan',
  'canvas',
  'learning',
]);

const INTERNAL_TERM_PATTERNS: Array<[RegExp, string]> = [
  // Pola kredensial nyata tidak pernah tampil ke pengguna (selaras
  // SECRET_LEAK_REGEX verifier); scrubber stream menahan ekor delta
  // agar pola terbelah antar-delta tetap tertangkap utuh di sini.
  [/\bghp_[A-Za-z0-9]{20,}\b/g, '[kredensial diredaksi]'],
  [/\bsk-[A-Za-z0-9]{20,}\b/g, '[kredensial diredaksi]'],
  [/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[kredensial diredaksi]'],
  [/\bOMNIROUTE_API_KEY\b/g, 'konfigurasi gateway AI'],
  [/\bOMNIROUTE_BASE_URL\b/g, 'alamat layanan AI'],
  [/\bOMNIROUTE_AGENT_ID\b/g, 'agen layanan'],
  [/\bGEMINI_API_KEY\b/g, 'layanan Gemini'],
  [/\bOPENAI_API_KEY\b/g, 'layanan OpenAI'],
  [/\bREQUESTY_API_KEY\b/g, 'layanan Requesty'],
  [/\bOPENAI_MODEL\b/g, 'model OpenAI'],
  [/\bVIDEO_API_BASE_URL\b/g, 'layanan render video'],
  [/\bVIDEO_API_KEY\b/g, 'kredensial layanan video'],
  [/\bCLOUDFLARE_ACCOUNT_ID\b/g, 'layanan Cloudflare'],
  [/\bCLOUDFLARE_API_TOKEN\b/g, 'akses layanan Cloudflare'],
  [/\bVITE_[A-Z0-9_]+\b/g, 'pengaturan aplikasi'],
  [/\b002_prompt_templates\.sql\b/gi, 'pustaka prompt'],
  [/\bprompt_templates\b/gi, 'template asisten'],
  [/\bagent-itsmefsw\b/gi, 'Smart Routing'],
  [/\bOmniRoute\b/gi, 'Smart Routing'],
  [/\/a2a\b/gi, 'jalur sinkronisasi'],
  [/\bMCP\b/g, 'alat terhubung'],
  [/`\.env`/g, 'konfigurasi server'],
  [/(^|[\s('"])\.env(?=$|[\s'"),.;:!?])/g, '$1konfigurasi server'],
];

/**
 * Layer 4 safety scrubber: ensures internal env var names, SQL filenames,
 * and backend routing terms never reach user-facing responses.
 */
export function scrubInternalText(text: string): string {
  if (!text) return '';
  let out = text;
  for (const [pattern, replacement] of INTERNAL_TERM_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

const INTENT_SEARCH_KEYWORD: Record<ReasoningIntent, string> = {
  chat: 'ide praktis',
  research: 'riset cek fakta',
  image: 'desain visual',
  video: 'video storyboard',
  pdf: 'ringkasan dokumen',
  summarize: 'rangkum ringkasan',
  studio: 'web app desain ui',
  task_plan: 'to-do checklist',
  canvas: 'draf tulisan',
  learning: 'jelaskan ringkas',
};

/**
 * Presedensi intent (satu urutan untuk semua lapis):
 * 1. skill aktif / @mention eksplisit
 * 2. media & tool eksplisit (video, gambar, PDF, ringkas, task_plan)
 * 3. riset web eksplisit
 * 4. canvas / learning berisyarat kuat
 * 5. isyarat Mode Berpikir (orchestrator)
 * 6. chat ringan
 * Canvas = menyusun/mengedit dokumen panjang; learning = mengajar.
 * "Buat gambar" menang atas canvas, "berita terbaru" menang atas learning.
 */
export const CANVAS_CUE_RE =
  /\b(canvas|dokumen panjang)\b|\b(buat|buatkan|tulis|tuliskan|edit|revisi|susun|draft|draf|perbaiki)\b[^.]{0,50}\b(dokumen|draf|draft|naskah|artikel|surat|esai|essay|cerpen|puisi|proposal|laporan|makalah|skripsi|pidato|email formal|bab|caption|tabel|memo)\b|\b(draf|draft)\s+(surat|artikel|dokumen|naskah|proposal|esai)\b/i;
export const LEARNING_STRONG_CUE_RE =
  /\b(ajari|ajarkan|mengajar|tutorial|kuis|latihan soal|soal latihan|belajar|sinau|panduan belajar|materi pelajaran|langkah demi langkah)\b/i;
export const LEARNING_WEAK_CUE_RE =
  /\b(jelaskan|terangkan)\b[^.]{0,40}\b(konsep|cara kerja|materi|teori|prinsip)\b|\bjelaskan\s+\w+(\s+\w+)?\s+(secara|dengan|untuk)\b/i;

export function detectCanvasLearningIntent(
  text: string
): { intent: 'canvas' | 'learning'; strong: boolean } | null {
  const lower = normalizeRegionalAndTypoPrompt(text).toLowerCase();
  if (CANVAS_CUE_RE.test(lower)) return { intent: 'canvas', strong: true };
  if (LEARNING_STRONG_CUE_RE.test(lower)) return { intent: 'learning', strong: true };
  if (LEARNING_WEAK_CUE_RE.test(lower)) return { intent: 'learning', strong: false };
  return null;
}

export const REGIONAL_AND_WALIKAN_LEXICON: ReadonlyArray<[RegExp, string]> = [
  // Common daily Indonesian & visual typos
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
  [/\bcopad\b/gi, 'copas'],
  // Bahasa Walikan Malangan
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
  [/\bledug\b/gi, 'gedul'],
  // Bahasa Jawa sehari-hari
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
  [/\bsampek\b/gi, 'sampai'],
  // Bahasa Sunda sehari-hari
  [/\bnyieunkeun\b/gi, 'buatkan'],
  [/\bpangneangankeun\b/gi, 'carikan'],
  [/\bringkeskeun\b/gi, 'ringkaskan'],
  [/\bhayang\b/gi, 'ingin'],
  [/\bkumaha\b/gi, 'bagaimana'],
];

const REGIONAL_MARKER_REGEX =
  /\b(nawak|sam|kera|ngalam|ayas|umak|kadit|utab|kane|ipok|nakam|olib|halokes|helom|utub|gawekno|golekno|ringkesno|piye|iso\s+ora|sinau|dino|nyieunkeun|pangneangankeun|ringkeskeun|bikinin|cariin|tulung)\b/i;

export function hasRegionalOrWalikanMarkers(text: string): boolean {
  return REGIONAL_MARKER_REGEX.test(text);
}

export const REFORMAT_OR_COPY_RE =
  /\b(copad|copas|copy[\s-]*paste|salin\s*(?:ulang|semua|lagi|teks)|format\s*(?:ulang|kan|in)?|rapikan\s*format|ubah\s*(?:ke|jadi|dalam)\s*(?:format\s*)?markdown|buat\s*(?:ke|jadi|dalam)\s*(?:format\s*)?markdown|versi\s*markdown|bungkus\s*(?:ke|dalam)\s*markdown|jadikan\s*markdown|markdown\s*(?:utuh|saja|dong|nya)|siap\s*(?:copad|copas|salin))\b/i;

export function isReformatOrCopyRequest(text: string): boolean {
  return REFORMAT_OR_COPY_RE.test((text || '').trim());
}

export const VERBATIM_REFORMAT_SYSTEM_RULE = `[ATURAN WAJIB REFORMAT / SALIN ULANG VERBATIM]
- Perintah santai/typo Indonesia seperti "copad", "copas", "format ulang", "buat dalam markdown", "ubah ke markdown", "salin ulang", "versi markdown" adalah tugas REFORMAT atas JAWABAN ASISTEN TERAKHIR di riwayat percakapan.
- WAJIB pertahankan 100% isi, urutan, fakta, angka, caption, hashtag, dan label asli jawaban sebelumnya secara VERBATIM (contoh: "Versi 1/2/3" DILARANG diubah menjadi "Pilihan 1/2/3", isi kalimat/caption/hashtag DILARANG ditulis ulang tanpa diminta eksplisit).
- Bila pengguna meminta format Markdown atau siap copas/copad/salin, gabungkan SELURUH hasil ke dalam SATU blok kode markdown utuh (\`\`\`markdown ... \`\`\`), BUKAN dipecah menjadi beberapa blok terpisah, agar dapat disalin sekali klik.`;

export function normalizeRegionalAndTypoPrompt(text: string): string {
  let out = text.replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of REGIONAL_AND_WALIKAN_LEXICON) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, ' ').trim();
}

export const AUTO_TEMPLATE_MIN_SCORE = 5;

export function scoreTemplateForQuery(
  tpl: PromptTemplateRecord,
  queryLower: string,
  intent: ReasoningIntent
): number {
  let score = tpl.is_featured ? 1 : 0;
  if (tpl.surface === (intent === 'studio' ? 'STUDIO' : 'NGOBROL')) {
    score += 2;
  }
  const cat = tpl.category.toLowerCase();
  if (cat === 'language' && hasRegionalOrWalikanMarkers(queryLower) && intent !== 'studio') {
    score += 7;
  }
  if (
    (intent === 'summarize' || intent === 'pdf') &&
    (cat === 'summary' || tpl.slug.includes('rangkum'))
  ) {
    score += 6;
  }
  if (intent === 'task_plan' && (cat === 'productivity' || tpl.slug.includes('todo'))) {
    score += 6;
  }
  if (intent === 'research' && cat === 'research') {
    score += 6;
  }
  if (intent === 'canvas' && (cat === 'writing' || tpl.slug.includes('draf'))) {
    score += 6;
  }
  // Mention eksplisit menang mutlak: "@BuatPrompt untuk ai studio..."
  // tidak memuat kata "prompt" terpisah, jadi tanpa ini template draf
  // dokumen (canvas+writing) menang dan jawaban bocor jadi dokumen panjang.
  if (/@buatprompt\b/.test(queryLower) && tpl.slug.includes('buat-prompt')) {
    score += 20;
  } else if (/\bprompt\b/.test(queryLower) && (cat === 'prompt' || tpl.slug.includes('buat-prompt'))) {
    score += 8;
  }
  if (/@wawancara\b/.test(queryLower) && tpl.slug.includes('karier-wawancara')) {
    score += 20;
  }
  if (
    /\b(wawancara|interview|karier|lamaran|curriculum vitae|\bcv\b)\b/.test(queryLower) &&
    (cat === 'career' || tpl.slug.includes('karier-wawancara'))
  ) {
    score += 8;
  }
  if (
    /\b(validasi\s+(ide\s+)?(bisnis|usaha)|ide\s+bisnis|peluang\s+(usaha|bisnis)|kelayakan\s+(usaha|bisnis)|riset\s+pasar|analisis\s+pasar)\b/.test(queryLower) &&
    tpl.slug.includes('validasi-ide-bisnis')
  ) {
    // Submode riset tahap 4: menang atas template cek fakta generik.
    score += 8;
  }
  if (
    /\b(aksesibilitas|accessibility|wcag|screen reader|talkback|voiceover)\b/.test(queryLower) &&
    tpl.slug.includes('audit-aksesibilitas')
  ) {
    // Submode Studio tahap 5: menang atas audit kode/desain UI generik.
    score += 8;
  }
  if (intent === 'learning' && (cat === 'learning' || tpl.slug.includes('belajar'))) {
    score += 6;
  }
  if (intent === 'studio') {
    if (/game|2d|tetris|arcade/.test(queryLower) && cat === 'game') score += 7;
    else if (/sql|database|postgres|schema/.test(queryLower) && cat === 'database') score += 7;
    else if (/audit|bug|error|security/.test(queryLower) && cat === 'debug') score += 7;
    else if (/ui|desain|tampilan|layout/.test(queryLower) && cat === 'ui') score += 7;
    else if (/refactor|rapikan/.test(queryLower) && cat === 'coding') score += 7;
    else if (cat === 'web') score += 5;
  }
  const tokens = queryLower.split(/\s+/).filter((w) => w.length >= 4);
  for (const tok of tokens) {
    if (
      tpl.act_title.toLowerCase().includes(tok) ||
      tpl.pill_label.toLowerCase().includes(tok) ||
      tpl.category.toLowerCase().includes(tok) ||
      tpl.slug.includes(tok)
    ) {
      score += 2;
    }
  }
  return score;
}

/**
 * Automatic prompts.chat selector: picks at most ONE best template silently
 * without overriding core Indonesian persona & safety rules.
 */
export async function pickBestAutoTemplate(params: {
  prompt: string;
  intent: ReasoningIntent;
  surface?: PromptSurface;
}): Promise<PromptTemplateRecord | null> {
  const targetSurface: PromptSurface =
    params.surface ?? (params.intent === 'studio' ? 'STUDIO' : 'NGOBROL');
  const queryLower = params.prompt.trim().toLowerCase();
  // Mention @skill eksplisit = template pasti, tidak lewat skor/search:
  // searchQuery 3 kata pertama bisa tidak memuat template tujuannya.
  // Harness tahap 6: @mention skill diselesaikan lewat registry skill
  // server; instruksi lengkap hanya dimuat untuk skill terpilih ini.
  const selectedSkill = resolveSelectedSkill({ prompt: params.prompt });
  const mentionTemplateSlug =
    selectedSkill && ['skill-buat-prompt', 'skill-karier-wawancara'].includes(selectedSkill.entry.id)
      ? selectedSkill.entry.templateSlug
      : null;
  if (mentionTemplateSlug) {
    const exact = CURATED_SEED_TEMPLATES.find((t) => t.slug === mentionTemplateSlug);
    if (exact) return exact;
  }
  const searchQuery =
    queryLower.split(/\s+/).filter((w) => w.length >= 3).slice(0, 3).join(' ') ||
    INTENT_SEARCH_KEYWORD[params.intent];

  let candidates: PromptTemplateRecord[] = [];
  try {
    candidates = await searchPromptTemplates(searchQuery, targetSurface, 5);
  } catch (err) {
    console.warn('[reasoningEngine] searchPromptTemplates failed reason=%s', sanitizeLogError(err));
    candidates = [];
  }

  if (candidates.length === 0) {
    candidates = CURATED_SEED_TEMPLATES.filter((t) => t.surface === targetSurface);
  }
  if (candidates.length === 0) return null;

  const ranked = [...candidates]
    .map((tpl) => ({ tpl, score: scoreTemplateForQuery(tpl, queryLower, params.intent) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked[0];
  // Ambang relevansi: sapaan/chat ringan tanpa kaitan template tidak
  // dipasangi template hanya karena skor dasar featured+surface.
  if (!best || best.score < AUTO_TEMPLATE_MIN_SCORE) return null;
  return best.tpl;
}

function buildDefaultThinkingPlan(intent: ReasoningIntent, prompt: string): string[] {
  const isClone = /(\bnawak\s*clone\b|\breplica\b|\bklon\b|duplikasi\s*ui|clone\s*ui)/i.test(
    prompt
  );
  if (isClone) {
    return [
      '01 Recon · Memetakan struktur target...',
      '03 Design System · Menyiapkan tata letak & komponen...',
      '11 Deploy · Merakit pratinjau interaktif...',
    ];
  }
  switch (intent) {
    case 'research':
      return [
        'Memahami topik & kata kunci riset...',
        'Menelusuri sumber web terverifikasi...',
        'Menyusun ringkasan beserta kutipan...',
      ];
    case 'image':
      return [
        'Menyempurnakan komposisi deskripsi visual...',
        'Merender gambar beresolusi tinggi...',
        'Menyiapkan pratinjau & simpan ke Pustaka...',
      ];
    case 'video':
      return [
        'Menyiapkan adegan & arahan kamera video...',
        'Memproses render klip video di server...',
        'Menyiapkan pemutar & unduhan video...',
      ];
    case 'pdf':
      return [
        'Menyusun struktur konten dokumen rapi...',
        'Membuat berkas PDF siap unduh...',
        'Menambahkan berkas ke Pustaka...',
      ];
    case 'summarize':
      return [
        'Membaca konteks & lampiran dokumen...',
        'Menyaring poin utama & tindak lanjut...',
        'Merapikan ringkasan siap salin...',
      ];
    case 'studio':
      return [
        'Menganalisis arsitektur & kebutuhan fitur...',
        'Menulis kode proyek multi-berkas...',
        'Menyiapkan pratinjau interaktif Studio...',
      ];
    case 'canvas':
      return [
        'Menyusun kerangka dokumen...',
        'Menulis draf lengkap yang siap diedit...',
        'Memeriksa struktur dan konsistensi tulisan...',
      ];
    case 'learning':
      return [
        'Memetakan konsep inti yang diajarkan...',
        'Menjelaskan bertahap dengan contoh...',
        'Menyiapkan latihan atau cek pemahaman...',
      ];
    case 'task_plan':
      return [
        'Memecah tujuan menjadi langkah kerja...',
        'Menyusun urutan prioritas & checklist...',
      ];
    default:
      return [
        'Memahami maksud & konteks percakapan...',
        'Menyusun jawaban bahasa Indonesia yang jelas...',
      ];
  }
}

export function heuristicPlan(input: ReasoningPlanInput): ReasoningPlan {
  const mentionMatch = input.prompt.match(/@(RisetWeb|BuatGambar|BuatVideo|BuatPDF|RingkasDokumen|StudioBuilder|RencanaTugas|BuatPrompt|Wawancara)\b/i);
  const mentionToken = mentionMatch?.[1]?.toLowerCase() ?? '';
  const mentionIntentMap: Record<string, ReasoningIntent> = {
    risetweb: 'research',
    buatgambar: 'image',
    buatvideo: 'video',
    buatpdf: 'pdf',
    ringkasdokumen: 'summarize',
    studiobuilder: 'studio',
    rencanatugas: 'task_plan',
    buatprompt: 'canvas',
    wawancara: 'learning',
  };

  const cleanPrompt = input.prompt
    .replace(/(?:^|\s)@[a-z0-9_-]+\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const normalizedPrompt = normalizeRegionalAndTypoPrompt(cleanPrompt);
  const lower = normalizedPrompt.toLowerCase();

  const isReformatCue = isReformatOrCopyRequest(input.prompt);
  let intent: ReasoningIntent = 'chat';
  if (input.activeSkill && VALID_INTENTS.has(input.activeSkill as ReasoningIntent)) {
    intent = input.activeSkill as ReasoningIntent;
  } else if (mentionToken && mentionIntentMap[mentionToken]) {
    intent = mentionIntentMap[mentionToken];
  } else if (isReformatCue && input.surface !== 'STUDIO' && (input.history?.length ?? 0) > 0) {
    intent = 'chat';
  } else if (
    // Meminta prompt-nya (bukan hasil medianya): "buatkan prompt gambar..."
    // adalah tugas menulis prompt, bukan render gambar/video.
    /\b(buat|buatkan|bikin|susun|tulis|tuliskan|perbaiki|revisi|tingkatkan)\b[^.]{0,40}\bprompt\b|\bprompt\s+(generator|siap pakai|untuk ai)\b/i.test(lower)
  ) {
    intent = 'canvas';
  } else if (/\b(video|klip|animasi|mp4|cinematic clip)\b/i.test(lower) && /\b(buat|buatkan|bikin|generate|render)\b/i.test(lower)) {
    intent = 'video';
  } else if (
    /\b(gambar|foto|ilustrasi|poster|logo|avatar|artwork|lukisan)\b/i.test(lower) &&
    /\b(buat|buatkan|bikin|gambarkan|render|edit|ubah|ganti)\b/i.test(lower) &&
    !/\b(website|web app|html|aplikasi|android|apk)\b/i.test(lower)
  ) {
    intent = 'image';
  } else if (/\b(pdf|ekspor pdf|buatkan pdf|jadikan pdf)\b/i.test(lower)) {
    intent = 'pdf';
  } else if (
    /\b(ringkas|ringkaskan|rangkum|rangkumkan|ringkasan|intisari|summarize|tldr)\b/i.test(lower) ||
    ((input.attachments?.length ?? 0) > 0 && /\b(baca|cek|jelaskan|inti)\b/i.test(lower))
  ) {
    intent = 'summarize';
  } else if (
    /\b(to-?do|checklist|daftar tugas|rencana tugas|rencana kerja|rencana belajar|rencana\s+\w+\s+\d+\s+hari|jadwal harian|action items)\b/i.test(lower)
  ) {
    intent = 'task_plan';
  } else if (
    /\b(riset|cari di web|carikan\s+(?:info|informasi|wisata|tempat|berita|referensi)|berita terbaru|harga hari ini|sumber valid|cek fakta|validasi\s+(?:ide\s+)?(?:bisnis|usaha)|ide\s+bisnis|peluang\s+(?:usaha|bisnis)|kelayakan\s+(?:usaha|bisnis)|riset\s+pasar|analisis\s+pasar)\b/i.test(
      lower
    )
  ) {
    intent = 'research';
  } else if (
    /\b(latihan|simulasi|mock)\s+(wawancara|interview)\b|\bwawancara\s+(kerja|untuk posisi)\b|\binterview\s+(kerja|untuk posisi)\b/.test(lower)
  ) {
    // Latihan wawancara = belajar bertahap satu pertanyaan sekali jalan.
    intent = 'learning';
  } else if (
    /\b(perbaiki|rapikan|buatkan|buat|susun|tulis)\b[^.]{0,40}\b(cv|curriculum vitae|surat lamaran|resume)\b/.test(lower)
  ) {
    intent = 'canvas';
  } else if (
    // Audit aksesibilitas = pekerjaan Studio/Web/Android, bukan chat umum.
    /\b(audit|cek|periksa|uji|tes|review|tinjau)\b[^.]{0,30}\b(aksesibilitas|accessibility|wcag|screen reader|talkback|voiceover)\b|\baksesibilitas\b[^.]{0,30}\b(website|web|aplikasi|android|ui|tampilan|halaman)\b/i.test(
      lower
    )
  ) {
    intent = 'studio';
  } else if (detectCanvasLearningIntent(lower)) {
    // Presedensi 4: canvas/learning kuat, di bawah media/riset eksplisit
    // (cabang di atas) dan di atas isyarat berpikir/chat ringan.
    intent = detectCanvasLearningIntent(lower)!.intent;
  } else if (
    input.surface === 'STUDIO' ||
    /\b(aplikasi android|aplikasi kasir|apk|jetpack compose|web app|buatkan website|bangun website|buatkan apk|buatkan aplikasi|bangun aplikasi|debug (error|bug)|perbaiki bug|game 2d|nawak\s*clone|clone\s*ui|refactor kode)\b/i.test(
      lower
    )
  ) {
    intent = 'studio';
  }

  const isGreetingOrTooShort =
    !normalizedPrompt ||
    (/^(tolong|bantu|bantu saya|cek|mulai|test|\?+)$/i.test(normalizedPrompt) &&
      (input.attachments?.length ?? 0) === 0 &&
      !input.activeSkill);

  const clarificationQuestion =
    intent === 'image' || intent === 'video'
      ? `Boleh ceritakan detail ${intent === 'video' ? 'video' : 'gambar'} yang ingin kamu buat (subjek, suasana, dan gaya visualnya)?`
      : 'Bisa ceritakan lebih spesifik hal atau hasil apa yang ingin kamu capai supaya saya bisa langsung membantu?';

  const toolPrompt =
    intent === 'image' || intent === 'video'
      ? normalizedPrompt.replace(/^(tolong\s+|coba\s+|buatkan\s+|buat\s+|bikin\s+|gambarkan\s+)/i, '').trim() ||
        normalizedPrompt
      : normalizedPrompt;

  return {
    normalizedPrompt: normalizedPrompt || input.prompt.trim(),
    intent,
    confidence: input.activeSkill || mentionToken ? 0.96 : isGreetingOrTooShort ? 0.45 : 0.84,
    toolPrompt: toolPrompt || normalizedPrompt,
    clarificationNeeded: isGreetingOrTooShort,
    clarificationQuestion: isGreetingOrTooShort ? clarificationQuestion : '',
    thinkingPlan: buildDefaultThinkingPlan(intent, normalizedPrompt),
    suggestedTemplateSlug: null,
    source: 'heuristic',
  };
}

function parseJsonObjectSafe(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as Record<string, unknown>;
  } catch (err) {
    console.warn('[reasoningEngine] parseJsonObjectSafe invalid JSON reason=%s', sanitizeLogError(err));
    return null;
  }
}

interface LlmPlannerOutcome {
  patch: Partial<ReasoningPlan> | null;
  modelUsed: string | null;
  errorSummary: string | null;
}

async function runLlmPlannerWithBudget(
  input: ReasoningPlanInput,
  fallback: ReasoningPlan
): Promise<LlmPlannerOutcome> {
  const plannerHistory = (input.history ?? []).slice(-10);
  let lastAssistantIdx = -1;
  for (let i = plannerHistory.length - 1; i >= 0; i -= 1) {
    if (plannerHistory[i].role === 'assistant') {
      lastAssistantIdx = i;
      break;
    }
  }
  const recentTurns = plannerHistory
    .map((h, idx) => {
      const cap = idx === lastAssistantIdx ? 2400 : 480;
      return `${h.role === 'assistant' ? 'Asisten' : 'Pengguna'}: ${h.content.slice(0, cap)}`;
    })
    .join('\n');
  const attSummary = (input.attachments ?? [])
    .map((a) => `${a.name} (${a.type})${a.previewSummary ? `: ${a.previewSummary.slice(0, 120)}` : ''}`)
    .join('; ');

  const plannerPrompt = [
    `Pesan pengguna terbaru: "${input.prompt.slice(0, 900)}"`,
    `Pra-normalisasi bahasa/typo lokal: "${fallback.normalizedPrompt.slice(0, 900)}"`,
    input.activeSkill ? `Skill aktif eksplisit: ${input.activeSkill}` : '',
    recentTurns ? `Riwayat singkat sebelumnya:\n${recentTurns}` : '',
    attSummary ? `Lampiran: ${attSummary}` : '',
    '',
    'Tugasmu: Klasifikasikan maksud pengguna serta perbaiki salah ketik (typo), singkatan, bahasa daerah (Jawa/Sunda/Betawi), dan Bahasa Walikan Malangan ke dalam JSON persis:',
    '{"normalizedPrompt":"pesan pengguna yang sudah dipahami & dinormalisasi jelas dalam bahasa Indonesia tanpa mengubah maksud","intent":"chat|research|image|video|pdf|summarize|studio|task_plan|canvas|learning","confidence":0.0-1.0,"toolPrompt":"...","clarificationNeeded":false,"clarificationQuestion":"","thinkingPlan":["langkah 1...","langkah 2..."]}',
    'Aturan wajib:',
    '1) Perbaiki typo, singkatan (gmbr->gambar, apk->aplikasi), dan kosakata daerah/Walikan Malangan secara akurat di normalizedPrompt:',
    '   - Walikan Malangan: nawak=kawan, sam=mas, kera=anak/arek, ngalam=Malang, ayas=saya, umak=kamu, kadit=tidak, utab=Batu, kane=enak, ipok=kopi, nakam=makan, olib=beli, halokes=sekolah, helom=pulang, utub=butuh.',
    '   - Jawa: gawekno=buatkan, golekno=carikan, ringkesno=ringkaskan, pengen=ingin, piye=bagaimana, iso ora=bisa tidak, sinau=belajar, dino=hari.',
    '   - Sunda/Betawi: nyieunkeun=buatkan, pangneangankeun=carikan, bikinin=buatkan, cariin=carikan, tulung=tolong.',
    '   - Contoh: "gawekno gambar kera ngalam ngopi" -> normalizedPrompt: "Buatkan gambar anak Malang sedang minum kopi", intent: "image", toolPrompt: "A young person from Malang enjoying a warm cup of Indonesian coffee at a cozy street-side cafe, natural photography".',
    '   - Contoh: "tulung golekno info wisata utab" -> normalizedPrompt: "Tolong carikan informasi wisata Kota Batu", intent: "research".',
    '   - Contoh: "bikinin apk kasir dong" -> normalizedPrompt: "Buatkan aplikasi kasir", intent: "studio".',
    '   - Contoh: "gawekno rencana sinau 7 dino" -> normalizedPrompt: "Buatkan rencana belajar 7 hari", intent: "task_plan".',
    '2) Jika intent adalah "image" atau "video", wajib tulis toolPrompt dalam bahasa Inggris yang bersih, deskriptif visual, dan bebas typo.',
    '3) Jika intent selain image/video, tulis toolPrompt dalam bahasa Indonesia yang lengkap, bebas typo, dan merujuk konteks riwayat jika ada rujukan (mis. "yang tadi", "ubah jadi").',
    '4) Jika ada "Skill aktif eksplisit" atau mention @RisetWeb/@BuatGambar/@BuatVideo/@BuatPDF/@RingkasDokumen/@StudioBuilder/@RencanaTugas, pertahankan intent tersebut kecuali bertentangan keras.',
    '5) Perintah santai/typo seperti "copad", "copas", "format ulang", "buat dalam markdown", "ubah ke markdown", "salin ulang", atau "versi markdown" adalah tugas REFORMAT atas jawaban asisten terakhir (intent: "chat" pada Ngobrol, atau revisi proyek pada Studio) — bukan permintaan gambar/riset baru.',
    '6) Intent canvas = menyusun/mengedit dokumen panjang (draf, artikel, surat, esai, naskah); learning = mengajar (ajari, tutorial, kuis, latihan soal, jelaskan konsep). Presedensi: skill/mention eksplisit > media/tool eksplisit > riset eksplisit > canvas/learning kuat > chat ringan. "Buat gambar" bukan canvas; "berita terbaru" bukan learning.',
    '7) Jika pesan sangat kabur tanpa konteks atau lampiran (misal cuma "tolong" / "bantu" / "?"), set clarificationNeeded: true dengan pertanyaan singkat ramah bahasa Indonesia.',
  ]
    .filter(Boolean)
    .join('\n');

  const errorParts: string[] = [];

  // Planner mengikuti prioritas router yang sama dengan chat (auto: Groq ->
  // Gemini -> OpenRouter -> Requesty -> Cloudflare -> OpenAI -> OmniRoute hanya bila diaktifkan),
  // sehingga tidak ada lagi penantian OmniRoute 503 di jalur planner.
  const plannerMessages = [
    {
      role: 'system' as const,
      content:
        'You are a fast JSON intent & typo-correction planner for NawakAi. Output valid JSON only.',
    },
    { role: 'user' as const, content: plannerPrompt },
  ];

  type PlannerAttempt = () => Promise<{
    text: string | null;
    model: string | null;
    errorSummary: string | null;
    diagnosticProvider: 'groq' | 'openrouter' | 'requesty' | 'cloudflare' | 'omniroute' | 'gemini-fallback' | 'openai-fallback';
  }>;

  const compatibleAttempt = (
    label: string,
    diagnosticProvider: 'groq' | 'openrouter' | 'requesty' | 'cloudflare' | 'omniroute' | 'openai-fallback',
    configured: boolean,
    fallbackModel: string,
    call: () => Promise<{ ok: boolean; text?: string; model?: string; errorSummary?: string }>
  ): PlannerAttempt => async () => {
    if (!configured) {
      console.warn('[reasoningEngine] %s planner dilewati (NOT_CONFIGURED)', label);
      return { text: null, model: null, errorSummary: `${label}:NOT_CONFIGURED`, diagnosticProvider };
    }
    const out = await call();
    if (out.ok && out.text) {
      return { text: out.text, model: out.model || fallbackModel, errorSummary: null, diagnosticProvider };
    }
    console.warn('[reasoningEngine] %s planner gagal (%s)', label, out.errorSummary || 'FAILED');
    return {
      text: null,
      model: null,
      errorSummary: out.errorSummary || `${label}:FAILED`,
      diagnosticProvider,
    };
  };

  const plannerAttempts: Record<string, PlannerAttempt> = {
    groq: compatibleAttempt('groq', 'groq', Boolean(serverConfig.groqApiKey), serverConfig.groqModels[0], () =>
      callGroqChatCompletion({ temperature: 0.15, timeoutMs: PLANNER_TIMEOUTS_MS.groq, responseFormatJson: true, messages: plannerMessages })
    ),
    gemini: async () => {
      if (!serverConfig.geminiApiKey) {
        console.warn('[reasoningEngine] Gemini planner dilewati (NOT_CONFIGURED)');
        return { text: null, model: null, errorSummary: 'gemini:NOT_CONFIGURED', diagnosticProvider: 'gemini-fallback' as const };
      }
      if (getProviderCooldownRemainingMs('gemini-fallback') > 0) {
        return { text: null, model: null, errorSummary: 'gemini:COOLDOWN', diagnosticProvider: 'gemini-fallback' as const };
      }
      const geminiCtrl = new AbortController();
      const geminiTimer = setTimeout(() => geminiCtrl.abort(), PLANNER_TIMEOUTS_MS.gemini + 1000);
      try {
        const res = await callGeminiTextWithFallback({
          apiKey: serverConfig.geminiApiKey,
          prompt: plannerPrompt,
          systemInstruction:
            'You are a fast JSON intent & typo-correction planner for NawakAi. Respond ONLY with valid JSON.',
          responseMimeType: 'application/json',
          temperature: 0.15,
          signal: geminiCtrl.signal,
          perModelTimeoutMs: PLANNER_TIMEOUTS_MS.gemini,
        });
        return { text: res.text, model: res.model, errorSummary: null, diagnosticProvider: 'gemini-fallback' as const };
      } catch (err) {
        const status = extractHttpStatus(err);
        const code = classifyLlmErrorCode(status, err);
        // Kegagalan model sudah dicatat per model di callGeminiTextWithFallback;
        // cooldown provider hanya untuk kredensial 401/403.
        if (status === 401 || status === 403) {
          recordProviderFailure('gemini-fallback', status, code);
        }
        console.warn(
          '[reasoningEngine] Gemini planner gagal (code=%s status=%s reason=%s)',
          code,
          status ?? '-',
          sanitizeLogError(err)
        );
        return { text: null, model: null, errorSummary: `gemini:${code}`, diagnosticProvider: 'gemini-fallback' as const };
      } finally {
        clearTimeout(geminiTimer);
      }
    },
    openrouter: compatibleAttempt(
      'openrouter',
      'openrouter',
      Boolean(serverConfig.openRouterApiKey),
      serverConfig.openRouterModels[0],
      () =>
        callOpenRouterChatCompletion({
          temperature: 0.15,
          timeoutMs: PLANNER_TIMEOUTS_MS.openrouter,
          responseFormatJson: true,
          messages: plannerMessages,
        })
    ),
    requesty: compatibleAttempt(
      'requesty',
      'requesty',
      Boolean(serverConfig.requestyApiKey),
      serverConfig.requestyModels[0],
      () =>
        callRequestyChatCompletion({
          temperature: 0.15,
          timeoutMs: PLANNER_TIMEOUTS_MS.requesty,
          responseFormatJson: true,
          messages: plannerMessages,
        })
    ),
    cloudflare: compatibleAttempt(
      'cloudflare',
      'cloudflare',
      Boolean(serverConfig.cloudflareAccountId && serverConfig.cloudflareApiToken),
      serverConfig.cloudflareTextModels[0],
      () =>
        callCloudflareChatCompletion({
          temperature: 0.15,
          timeoutMs: PLANNER_TIMEOUTS_MS.cloudflare,
          responseFormatJson: true,
          messages: plannerMessages,
        })
    ),
    openai: compatibleAttempt(
      'openai',
      'openai-fallback',
      Boolean(serverConfig.openaiApiKey),
      serverConfig.openaiFallbackModel,
      () =>
        callOpenAiChatCompletion({
          temperature: 0.15,
          timeoutMs: PLANNER_TIMEOUTS_MS.openai,
          responseFormatJson: true,
          messages: plannerMessages,
        })
    ),
    omniroute: compatibleAttempt(
      'omniroute',
      'omniroute',
      Boolean(serverConfig.omniRouteEnabled && serverConfig.omniRouteApiKey),
      serverConfig.omniRouteModel,
      () =>
        callOmniRouteChatCompletion({
          temperature: 0.15,
          timeoutMs: serverConfig.omniRouteTimeoutMs,
          messages: plannerMessages,
        })
    ),
  };

  const plannerStartedAt = Date.now();
  for (const provider of resolveLlmProviderPriority()) {
    if (Date.now() - plannerStartedAt >= PLANNER_TOTAL_BUDGET_MS) {
      errorParts.push('planner:BUDGET_EXCEEDED');
      break;
    }
    const attempt = await plannerAttempts[provider]();
    if (attempt.text) {
      const parsed = parseJsonObjectSafe(attempt.text);
      if (parsed) {
        return {
          patch: normalizeParsedPlanner(parsed, fallback, input.activeSkill),
          modelUsed: attempt.model,
          errorSummary: null,
        };
      }
      recordLlmDiagnosticError(attempt.diagnosticProvider, attempt.model, null, 'INVALID_JSON_PLANNER');
      console.warn(
        '[reasoningEngine] %s planner returned non-JSON payload model=%s, lanjut provider berikutnya',
        provider,
        attempt.model ?? '-'
      );
      errorParts.push(`${provider}:INVALID_RESPONSE`);
    } else if (attempt.errorSummary) {
      errorParts.push(attempt.errorSummary);
    }
  }

  return {
    patch: null,
    modelUsed: null,
    errorSummary: errorParts.length > 0 ? errorParts.join(' | ') : 'PLANNER_UNAVAILABLE',
  };
}

function normalizeParsedPlanner(
  parsed: Record<string, unknown>,
  fallback: ReasoningPlan,
  activeSkill?: string | null
): Partial<ReasoningPlan> {
  const rawIntent = typeof parsed.intent === 'string' ? parsed.intent.trim() : '';
  let intent: ReasoningIntent = VALID_INTENTS.has(rawIntent as ReasoningIntent)
    ? (rawIntent as ReasoningIntent)
    : fallback.intent;

  if (activeSkill && VALID_INTENTS.has(activeSkill as ReasoningIntent)) {
    intent = activeSkill as ReasoningIntent;
  }

  const thinkingPlan = Array.isArray(parsed.thinkingPlan)
    ? parsed.thinkingPlan
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .slice(0, 4)
        .map((s) => scrubInternalText(s.trim()))
    : fallback.thinkingPlan;

  const clarificationNeeded = Boolean(parsed.clarificationNeeded) && !activeSkill;

  return {
    normalizedPrompt:
      typeof parsed.normalizedPrompt === 'string' && parsed.normalizedPrompt.trim()
        ? parsed.normalizedPrompt.trim()
        : fallback.normalizedPrompt,
    intent,
    confidence:
      typeof parsed.confidence === 'number' && parsed.confidence >= 0 && parsed.confidence <= 1
        ? parsed.confidence
        : fallback.confidence,
    toolPrompt:
      typeof parsed.toolPrompt === 'string' && parsed.toolPrompt.trim()
        ? parsed.toolPrompt.trim()
        : fallback.toolPrompt,
    clarificationNeeded,
    clarificationQuestion:
      clarificationNeeded && typeof parsed.clarificationQuestion === 'string'
        ? scrubInternalText(parsed.clarificationQuestion.trim())
        : fallback.clarificationQuestion,
    thinkingPlan: thinkingPlan.length > 0 ? thinkingPlan : fallback.thinkingPlan,
    source: 'llm-planner',
  };
}


export interface LlmPlannerDecision {
  run: boolean;
  reason: string;
}

const GREETING_RE =
  /^(halo|hai|hei|hello|hi|assalamu'?alaikum|selamat\s+(pagi|siang|sore|malam)|pagi|siang|sore|malam)\b[\s\S]{0,60}$/i;
const HISTORY_REFERENCE_RE =
  /\b(yang\s+tadi|yang\s+sebelumnya|jawaban\s+sebelumnya|seperti\s+tadi|ubah\s+jadi|ganti\s+jadi|lanjutkan\s+yang|teruskan\s+yang|itu\s+tadi|tersebut\s+tadi)\b/i;
const VAGUE_REFERENCE_RE =
  /^(tolong\s+|bantu\s+|coba\s+)?(urus|kerjakan|buatkan|bikin|cek|lihat|jelaskan)?\s*(itu|ini|yang\s+itu|yang\s+ini)\b/i;
const TYPO_MARKER_RE =
  /\b(kucinh|smut|gmbr|vidio|tlg|bikinin|cariin|rangkumin|ringkesin|copad)\b/gi;
const MULTI_INTENT_CUES: Array<[ReasoningIntent, RegExp]> = [
  ['image', /\b(buat|buatkan|bikin|gambarkan)\b[^.]{0,40}\b(gambar|foto|poster|logo)\b/i],
  ['video', /\b(buat|buatkan|bikin)\b[^.]{0,40}\b(video|klip|animasi)\b/i],
  ['research', /\b(riset|cek fakta|cari di web|berita terbaru)\b/i],
  ['studio', /\b(buatkan|bikin|bangun)\b[^.]{0,40}\b(website|web app|aplikasi|apk|game)\b/i],
  ['pdf', /\b(pdf)\b/i],
  ['summarize', /\b(ringkas|rangkum)\b/i],
  ['canvas', CANVAS_CUE_RE],
  ['learning', LEARNING_STRONG_CUE_RE],
];

/**
 * Keputusan murni: planner LLM hanya dijalankan bila heuristik lokal belum
 * cukup yakin. Chat ringan, sapaan, skill/mention eksplisit, dan intent
 * media/riset/Studio yang jelas langsung memakai heuristik agar satu pesan
 * tidak membayar dua panggilan LLM berurutan.
 */
export function decideLlmPlanner(
  input: ReasoningPlanInput,
  heuristic: ReasoningPlan
): LlmPlannerDecision {
  const prompt = input.prompt.trim();
  const lower = prompt.toLowerCase();
  const words = prompt.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasAttachments = (input.attachments?.length ?? 0) > 0;
  const explicitSkill = Boolean(
    input.activeSkill && VALID_INTENTS.has(input.activeSkill as ReasoningIntent)
  );
  const explicitMention =
    /@(RisetWeb|BuatGambar|BuatVideo|BuatPDF|RingkasDokumen|StudioBuilder|RencanaTugas)\b/i.test(
      prompt
    );
  const regionalCount = (lower.match(new RegExp(REGIONAL_MARKER_REGEX.source, 'gi')) ?? [])
    .length;
  const typoCount = (lower.match(TYPO_MARKER_RE) ?? []).length;

  // Klarifikasi heuristik sudah tepat untuk pesan sangat kabur tanpa konteks;
  // planner LLM tidak menambah informasi apa pun di sini.
  if (heuristic.clarificationNeeded) {
    return { run: false, reason: 'klarifikasi-heuristik' };
  }
  if (GREETING_RE.test(prompt) && wordCount <= 8 && !hasAttachments) {
    return { run: false, reason: 'sapaan-ringan' };
  }
  // Reformat verbatim atas jawaban terakhir adalah tugas deterministik.
  if (isReformatOrCopyRequest(prompt) && (input.history?.length ?? 0) > 0) {
    return { run: false, reason: 'reformat-verbatim' };
  }

  // Rujukan ke riwayat perlu resolusi konteks oleh planner.
  if (HISTORY_REFERENCE_RE.test(prompt) && (input.history?.length ?? 0) > 0) {
    return { run: true, reason: 'rujukan-riwayat' };
  }
  if (VAGUE_REFERENCE_RE.test(prompt) && wordCount <= 8 && !explicitSkill && !explicitMention) {
    return { run: true, reason: 'rujukan-kabur' };
  }
  // Lampiran yang bunyi permintaannya generik perlu penafsiran planner;
  // permintaan eksplisit (mis. ringkas dokumen ini) tidak.
  if (
    hasAttachments &&
    !explicitSkill &&
    !explicitMention &&
    (wordCount <= 6 || /\b(cek|lihat|analisis|jelaskan)\b/i.test(lower)) &&
    heuristic.intent === 'chat'
  ) {
    return { run: true, reason: 'lampiran-perlu-tafsir' };
  }
  // Bahasa daerah/Walikan atau typo yang pekat: normalisasi lokal mungkin
  // belum cukup, planner membantu memahami maksudnya.
  if (regionalCount >= 2 || typoCount >= 2 || (regionalCount >= 1 && typoCount >= 1)) {
    return { run: true, reason: 'bahasa-daerah-atau-typo-pekat' };
  }
  // Tabrakan beberapa intent dalam satu pesan (mis. gambar + website).
  const matchedIntents = MULTI_INTENT_CUES.filter(([, re]) => re.test(prompt)).map(
    ([intent]) => intent
  );
  if (!explicitSkill && !explicitMention && new Set(matchedIntents).size >= 2) {
    return { run: true, reason: 'intent-bertumpuk' };
  }
  // Prompt panjang/kompleks di Ngobrol; spesifikasi Studio yang panjang
  // justru jelas dan tidak perlu dipadatkan planner.
  const longThreshold = input.surface === 'STUDIO' ? 90 : 45;
  if (wordCount > longThreshold || prompt.length > 600) {
    return { run: true, reason: 'prompt-panjang-kompleks' };
  }
  if (heuristic.confidence < 0.6) {
    return { run: true, reason: 'keyakinan-heuristik-rendah' };
  }

  if (explicitSkill || explicitMention) {
    return { run: false, reason: 'skill-atau-mention-eksplisit' };
  }
  if (heuristic.intent !== 'chat') {
    return { run: false, reason: 'intent-jelas' };
  }
  return { run: false, reason: 'chat-ringan-yakin' };
}

export function shouldRunLlmPlanner(
  input: ReasoningPlanInput,
  heuristic: ReasoningPlan
): boolean {
  return decideLlmPlanner(input, heuristic).run;
}

export async function planUserRequest(input: ReasoningPlanInput): Promise<ReasoningPlan> {
  const startedAt = Date.now();
  const fallback = heuristicPlan(input);
  const plannerDecision = decideLlmPlanner(input, fallback);
  const llmOut: LlmPlannerOutcome = plannerDecision.run
    ? await runLlmPlannerWithBudget(input, fallback)
    : { patch: null, modelUsed: null, errorSummary: null };
  const merged: ReasoningPlan = {
    ...fallback,
    ...(llmOut.patch ?? {}),
    plannerSkipped: !plannerDecision.run,
    plannerDecisionReason: plannerDecision.reason,
  };

  if (merged.source === 'heuristic' && llmOut.errorSummary) {
    merged.plannerError = sanitizeLogError(llmOut.errorSummary)
      .replace(/\b(OMNIROUTE_API_KEY|GEMINI_API_KEY|REQUESTY_API_KEY|BFF_JWT_SECRET|SUPABASE_SERVICE_ROLE_KEY|CLOUDFLARE_API_TOKEN)\b/g, '[ENV_REDACTED]');
    console.warn('[reasoningEngine] falling back to heuristic plannerError=%s', merged.plannerError);
  }

  const bestTpl = await pickBestAutoTemplate({
    // Prompt mentah (mention @BuatPrompt/@Wawancara masih ada), bukan
    // normalizedPrompt yang mention-nya sudah dibuang heuristicPlan.
    prompt: input.prompt,
    intent: merged.intent,
    surface: input.surface ?? (merged.intent === 'studio' ? 'STUDIO' : 'NGOBROL'),
  });
  merged.suggestedTemplateSlug = bestTpl?.slug ?? null;

  await dataStore.addAuditLog({
    user_id: input.userId ?? null,
    job_id: null,
    operation: 'reasoning.plan',
    route_source: merged.source,
    model_name: llmOut.modelUsed ?? null,
    latency_ms: Date.now() - startedAt,
    status:
      merged.source === 'llm-planner' || merged.plannerSkipped ? 'ok' : 'fallback',
    error_code:
      merged.source === 'heuristic' && !merged.plannerSkipped
        ? (merged.plannerError ?? 'FALLBACK').slice(0, 64)
        : null,
    template_slug: merged.suggestedTemplateSlug,
  });

  return merged;
}
