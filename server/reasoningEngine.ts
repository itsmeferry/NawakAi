import { GoogleGenAI } from '@google/genai';
import { serverConfig } from './config.ts';
import {
  CURATED_SEED_TEMPLATES,
  searchPromptTemplates,
  type PromptSurface,
  type PromptTemplateRecord,
} from './promptEngine.ts';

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
  [/\bOMNIROUTE_API_KEY\b/g, 'konfigurasi gateway AI'],
  [/\bOMNIROUTE_BASE_URL\b/g, 'alamat layanan AI'],
  [/\bOMNIROUTE_AGENT_ID\b/g, 'agen layanan'],
  [/\bGEMINI_API_KEY\b/g, 'layanan Gemini'],
  [/\bVIDEO_API_BASE_URL\b/g, 'layanan render video'],
  [/\bVIDEO_API_KEY\b/g, 'kredensial layanan video'],
  [/\bCLOUDFLARE_ACCOUNT_ID\b/g, 'layanan render gambar'],
  [/\bCLOUDFLARE_API_TOKEN\b/g, 'akses layanan gambar'],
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

function scoreTemplateForQuery(
  tpl: PromptTemplateRecord,
  queryLower: string,
  intent: ReasoningIntent
): number {
  let score = tpl.is_featured ? 1 : 0;
  if (tpl.surface === (intent === 'studio' ? 'STUDIO' : 'NGOBROL')) {
    score += 2;
  }
  const cat = tpl.category.toLowerCase();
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
      tpl.prompt_body.toLowerCase().includes(tok)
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
  const searchQuery =
    queryLower.split(/\s+/).filter((w) => w.length >= 3).slice(0, 3).join(' ') ||
    INTENT_SEARCH_KEYWORD[params.intent];

  let candidates: PromptTemplateRecord[] = [];
  try {
    candidates = await searchPromptTemplates(searchQuery, targetSurface, 5);
  } catch {
    candidates = [];
  }

  if (candidates.length === 0) {
    candidates = CURATED_SEED_TEMPLATES.filter((t) => t.surface === targetSurface);
  }
  if (candidates.length === 0) return null;

  const ranked = [...candidates].sort(
    (a, b) =>
      scoreTemplateForQuery(b, queryLower, params.intent) -
      scoreTemplateForQuery(a, queryLower, params.intent)
  );
  return ranked[0] ?? null;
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

function heuristicPlan(input: ReasoningPlanInput): ReasoningPlan {
  const cleanPrompt = input.prompt
    .replace(/(?:^|\s)@[a-z0-9_-]+\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lower = cleanPrompt.toLowerCase();

  let intent: ReasoningIntent = 'chat';
  if (input.activeSkill && VALID_INTENTS.has(input.activeSkill as ReasoningIntent)) {
    intent = input.activeSkill as ReasoningIntent;
  } else if (/\b(video|klip|animasi|mp4|cinematic clip)\b/i.test(lower) && /\b(buat|buatkan|bikin|generate|render)\b/i.test(lower)) {
    intent = 'video';
  } else if (
    /\b(gambar|foto|ilustrasi|poster|logo|avatar|artwork|lukisan)\b/i.test(lower) &&
    /\b(buat|buatkan|bikin|gambarkan|render|edit|ubah|ganti)\b/i.test(lower) &&
    !/\b(website|web app|html|aplikasi|android)\b/i.test(lower)
  ) {
    intent = 'image';
  } else if (/\b(pdf|ekspor pdf|buatkan pdf|jadikan pdf)\b/i.test(lower)) {
    intent = 'pdf';
  } else if (
    /\b(ringkas|rangkum|ringkasan|intisari|summarize|tldr)\b/i.test(lower) ||
    ((input.attachments?.length ?? 0) > 0 && /\b(baca|cek|jelaskan|inti)\b/i.test(lower))
  ) {
    intent = 'summarize';
  } else if (/\b(to-?do|checklist|daftar tugas|rencana kerja|action items)\b/i.test(lower)) {
    intent = 'task_plan';
  } else if (/\b(riset|cari di web|berita terbaru|harga hari ini|sumber valid|cek fakta)\b/i.test(lower)) {
    intent = 'research';
  } else if (
    input.surface === 'STUDIO' ||
    /\b(aplikasi android|apk|jetpack compose|web app|buatkan website|game 2d|nawak\s*clone|clone\s*ui|refactor kode)\b/i.test(
      lower
    )
  ) {
    intent = 'studio';
  }

  const isGreetingOrTooShort =
    !cleanPrompt ||
    (/^(tolong|bantu|bantu saya|cek|mulai|test|\?+)$/i.test(cleanPrompt) &&
      (input.attachments?.length ?? 0) === 0 &&
      !input.activeSkill);

  const clarificationQuestion =
    intent === 'image' || intent === 'video'
      ? `Boleh ceritakan detail ${intent === 'video' ? 'video' : 'gambar'} yang ingin kamu buat (subjek, suasana, dan gaya visualnya)?`
      : 'Bisa ceritakan lebih spesifik hal atau hasil apa yang ingin kamu capai supaya saya bisa langsung membantu?';

  const toolPrompt =
    intent === 'image' || intent === 'video'
      ? cleanPrompt.replace(/^(tolong\s+|coba\s+|buatkan\s+|buat\s+|bikin\s+|gambarkan\s+)/i, '').trim() ||
        cleanPrompt
      : cleanPrompt;

  return {
    normalizedPrompt: cleanPrompt || input.prompt.trim(),
    intent,
    confidence: input.activeSkill ? 0.98 : isGreetingOrTooShort ? 0.45 : 0.82,
    toolPrompt: toolPrompt || cleanPrompt,
    clarificationNeeded: isGreetingOrTooShort,
    clarificationQuestion: isGreetingOrTooShort ? clarificationQuestion : '',
    thinkingPlan: buildDefaultThinkingPlan(intent, cleanPrompt),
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
  } catch {
    return null;
  }
}

async function runLlmPlannerWithBudget(
  input: ReasoningPlanInput,
  fallback: ReasoningPlan
): Promise<Partial<ReasoningPlan> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2300);

  const recentTurns = (input.history ?? [])
    .slice(-5)
    .map((h) => `${h.role === 'assistant' ? 'Asisten' : 'Pengguna'}: ${h.content.slice(0, 280)}`)
    .join('\n');
  const attSummary = (input.attachments ?? [])
    .map((a) => `${a.name} (${a.type})${a.previewSummary ? `: ${a.previewSummary.slice(0, 120)}` : ''}`)
    .join('; ');

  const plannerPrompt = [
    `Pesan pengguna terbaru: "${input.prompt.slice(0, 900)}"`,
    input.activeSkill ? `Skill aktif eksplisit: ${input.activeSkill}` : '',
    recentTurns ? `Riwayat singkat sebelumnya:\n${recentTurns}` : '',
    attSummary ? `Lampiran: ${attSummary}` : '',
    '',
    'Tugasmu: Klasifikasikan maksud pengguna menjadi JSON persis:',
    '{"normalizedPrompt":"...","intent":"chat|research|image|video|pdf|summarize|studio|task_plan|canvas|learning","confidence":0.0-1.0,"toolPrompt":"prompt bersih/lengkap untuk tool dengan merujuk konteks bila ada rujukan seperti yg tadi/itu/ubah jadi","clarificationNeeded":false,"clarificationQuestion":"","thinkingPlan":["langkah 1...","langkah 2..."]}',
    'Aturan: Jika ada "Skill aktif eksplisit", pertahankan intent tersebut kecuali bertentangan keras. Jika pesan sangat kabur tanpa konteks atau lampiran (misal cuma "tolong" / "bantu" / "?"), set clarificationNeeded: true dengan pertanyaan singkat ramah bahasa Indonesia.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    // 1. Prefer Gemini Interactions API (ai.interactions.create) if GEMINI_API_KEY exists
    if (serverConfig.geminiApiKey) {
      try {
        const ai = new GoogleGenAI({
          apiKey: serverConfig.geminiApiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });
        let rawText = '';
        try {
          const interaction = await ai.interactions.create(
            {
              model: serverConfig.geminiFallbackModel,
              input: plannerPrompt,
              system_instruction:
                'You are a fast JSON intent planner for NawakAi. Respond ONLY with valid JSON.',
              response_mime_type: 'application/json',
              store: false,
            },
            { signal: controller.signal }
          );
          const outputs =
            (interaction as unknown as { outputs?: Array<{ text?: string }> }).outputs ?? [];
          rawText = outputs
            .map((o) => (typeof o.text === 'string' ? o.text : ''))
            .join('');
        } catch {
          const genRes = await ai.models.generateContent({
            model: serverConfig.geminiFallbackModel,
            contents: [{ role: 'user', parts: [{ text: plannerPrompt }] }],
            config: {
              systemInstruction:
                'You are a fast JSON intent planner for NawakAi. Respond ONLY with valid JSON.',
              responseMimeType: 'application/json',
              temperature: 0.15,
              abortSignal: controller.signal,
            },
          });
          rawText = genRes.text ?? '';
        }

        const parsed = parseJsonObjectSafe(rawText);
        if (parsed) {
          return normalizeParsedPlanner(parsed, fallback, input.activeSkill);
        }
      } catch {
        // Fall through to OmniRoute lightweight planner
      }
    }

    // 2. Fallback to fast OmniRoute planner
    if (serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey) {
      const res = await fetch(`${serverConfig.omniRouteBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverConfig.omniRouteApiKey}`,
          'X-Nawak-Agent': serverConfig.omniRouteAgentId,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'nawak-auto',
          temperature: 0.15,
          messages: [
            {
              role: 'system',
              content: 'You are a fast JSON intent planner for NawakAi. Output valid JSON only.',
            },
            { role: 'user', content: plannerPrompt },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string }; text?: string }>;
        };
        const raw = data.choices?.[0]?.message?.content ?? data.choices?.[0]?.text ?? '';
        const parsed = parseJsonObjectSafe(raw);
        if (parsed) {
          return normalizeParsedPlanner(parsed, fallback, input.activeSkill);
        }
      }
    }
  } catch {
    // Budget exceeded or offline — cleanly use heuristic fallback
  } finally {
    clearTimeout(timer);
  }

  return null;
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

export async function planUserRequest(input: ReasoningPlanInput): Promise<ReasoningPlan> {
  const fallback = heuristicPlan(input);
  const llmPatch = await runLlmPlannerWithBudget(input, fallback);
  const merged: ReasoningPlan = {
    ...fallback,
    ...(llmPatch ?? {}),
  };

  const bestTpl = await pickBestAutoTemplate({
    prompt: merged.normalizedPrompt,
    intent: merged.intent,
    surface: input.surface ?? (merged.intent === 'studio' ? 'STUDIO' : 'NGOBROL'),
  });
  merged.suggestedTemplateSlug = bestTpl?.slug ?? null;
  return merged;
}
