import type {
  AppColorThemeId,
  McpToolDefinition,
  ResolvedLanguageCode,
  RouteId,
  RouteSource,
  SettingsState,
  ThemeMode,
  VoicePersonaConfig,
  VoicePersonaId,
  VoicePresetConfig,
  VoicePresetId,
} from '../types/nawakai';
import {
  decideNgobrolDispatch,
  generateLocalAssistantPayload,
  type ExecutionMode,
} from './intentRouter';
import { smartMemoryEnabled } from './smartAgent';
import { bffClient, getBffServerRoot } from './bffClient';
import {
  getCachedVoiceAudio,
  putCachedVoiceAudio,
  voiceAudioCacheKey,
} from './voiceCharacters';
import { MCP_TOOLS_CATALOG } from './omniRouteMcp';
import {
  loadOmniRouteConfigFromStorage,
  normalizeOmniRouteEndpoints,
  resolveComboModelName,
  type ChatTurnMessage,
} from './omnirouteService';
import { classifyWorkflow } from './workflowRouter';
import { getPreferredAudioSinkId, isNativeApp, speakSentenceChunk, stopAssistantSpeech } from '../utils/nativeBridge';

export const VOICE_PERSONAS: Record<VoicePersonaId, VoicePersonaConfig> = {
  santai: {
    id: 'santai',
    label: 'Nawak Santai',
    shortLabel: 'Santai',
    descriptionId: 'Hangat, ceria, humor ringan Indonesia, tempo santai.',
    descriptionEn: 'Warm, cheerful, light humor, natural pace.',
    ttsRate: 1.02,
    ttsPitch: 1.04,
    ttsVolume: 1.0,
    systemPromptHint:
      'Gunakan gaya bicara yang hangat, santai, ramah, dan ceria dengan humor ringan natural bila cocok. Jawab dengan kalimat lisan pendek yang enak didengar (maksimal 2-4 kalimat kecuali diminta detail).',
  },
  fokus: {
    id: 'fokus',
    label: 'Nawak Fokus',
    shortLabel: 'Fokus',
    descriptionId: 'Ringkas, tegas, bebas basa-basi, langsung ke inti.',
    descriptionEn: 'Crisp, direct, zero-fluff execution answers.',
    ttsRate: 1.12,
    ttsPitch: 0.98,
    ttsVolume: 1.0,
    systemPromptHint:
      'Gunakan gaya bicara ringkas, lugas, tegas, dan bebas basa-basi. Langsung sampaikan inti jawaban atau langkah eksekusi terpenting dalam kalimat padat.',
  },
  malam: {
    id: 'malam',
    label: 'Nawak Malam',
    shortLabel: 'Malam',
    descriptionId: 'Volume lebih lembut, tempo tenang, UI redup ramah mata.',
    descriptionEn: 'Softer volume, calmer cadence, restful night UI.',
    ttsRate: 0.92,
    ttsPitch: 0.94,
    ttsVolume: 0.72,
    systemPromptHint:
      'Gunakan nada suara yang tenang, lembut, menenangkan, dan nyaman untuk sesi malam hari. Hindari kalimat terburu-buru atau tanda seru berlebihan.',
  },
};

export function getVoicePersonaConfig(personaId?: VoicePersonaId): VoicePersonaConfig {
  if (personaId && personaId in VOICE_PERSONAS) {
    return VOICE_PERSONAS[personaId];
  }
  return VOICE_PERSONAS.santai;
}

export const VOICE_PRESETS: Record<VoicePresetId, VoicePresetConfig> = {
  nadia: {
    id: 'nadia',
    label: 'Nadia',
    descId: 'Ramah & Natural',
    descEn: 'Warm & Natural',
    ttsPitch: 1.06,
    ttsRateMultiplier: 1.0,
  },
  arga: {
    id: 'arga',
    label: 'Arga',
    descId: 'Tegas & Jelas',
    descEn: 'Crisp & Clear',
    ttsPitch: 0.82,
    ttsRateMultiplier: 1.04,
  },
  sena: {
    id: 'sena',
    label: 'Sena',
    descId: 'Tenang & Hangat',
    descEn: 'Calm & Soothing',
    ttsPitch: 0.91,
    ttsRateMultiplier: 0.90,
  },
};

export function getVoicePresetConfig(presetId?: VoicePresetId): VoicePresetConfig {
  if (presetId && presetId in VOICE_PRESETS) {
    return VOICE_PRESETS[presetId];
  }
  return VOICE_PRESETS.nadia;
}

export function cleanSpeechChunk(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' kode disiapkan di layar. ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^\s*[-*+•]\s+/gm, '')
    .replace(/[*_`#>~•]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\bsebagai (asisten )?AI[,.]?\s*/gi, '')
    // Normalisasi lisan: tanda baca TIDAK boleh terbaca sebagai kata
    // ("koma"/"titik"). Chunk klausa berakhir koma, elipsis, titik koma,
    // kutip, kurung, persen, versi/ribuan bertitik adalah pemicunya di
    // ElevenLabs multilingual + TTS perangkat. Sisakan hanya . ? ! akhir
    // kalimat untuk intonasi; koma internal jadi jeda napas alami.
    .replace(/\bv(\d+)\.(\d+)\.(\d+)\b/gi, 'versi $1 $2 $3')
    .replace(/(\d)\.(\d{3})\b/g, '$1$2')
    .replace(/(\d),(\d)/g, '$1 koma $2')
    .replace(/%/g, ' persen')
    .replace(/\s&\s/g, ' dan ')
    .replace(/\.{2,}|…/g, ',')
    .replace(/[;:]/g, ',')
    .replace(/["'“”‘’«»()\[\]{}<>|\\/+=@#$^]/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/,+/g, ',')
    .replace(/([.!?])[,\s]+/g, '$1 ')
    .replace(/[,\s]+$/, '')
    .replace(/^[,\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts completed speakable sentences or long comma clauses from a streaming buffer.
 * Guarantees first TTS chunk fires early (<800ms TTFA) while keeping natural prosody.
 */
export function extractSpeakableChunks(
  buffer: string,
  forceFlush = false,
  opts?: { firstChunk?: boolean }
): { chunks: string[]; remainder: string } {
  const chunks: string[] = [];
  let working = buffer;

  // Match sentence ends (. ! ? \n) avoiding version numbers / decimals like v0.10.13 or 3.14
  const sentenceBoundaryRegex = /([.!?](?=\s|$)(?!\d)|\n+)/;

  while (true) {
    const match = sentenceBoundaryRegex.exec(working);
    if (!match || match.index === undefined) break;

    const endPos = match.index + match[0].length;
    const candidate = working.slice(0, endPos).trim();
    const rest = working.slice(endPos).trimStart();

    // Avoid splitting on tiny abbreviations like "No." or "1."
    if (candidate.length >= 12 || match[0].includes('\n')) {
      const cleaned = cleanSpeechChunk(candidate);
      if (cleaned) chunks.push(cleaned);
      working = rest;
    } else {
      break;
    }
  }

  // Chunk pertama sengaja lebih kecil (klausa koma >=18 char / buffer >=28)
  // agar TTS mulai generate jauh sebelum kalimat pertama selesai ditulis LLM;
  // chunk berikutnya tetap >=52/36 demi prosodi alami.
  const clauseBufferMin = opts?.firstChunk && chunks.length === 0 ? 28 : 52;
  const clauseMin = opts?.firstChunk && chunks.length === 0 ? 18 : 36;
  if (!forceFlush && working.length >= clauseBufferMin) {
    const clauseMatch = new RegExp(`^(.{${clauseMin},}?[,;:])\\s+(.*)$`, 's').exec(working);
    if (clauseMatch) {
      const cleaned = cleanSpeechChunk(clauseMatch[1]);
      if (cleaned) chunks.push(cleaned);
      working = clauseMatch[2].trimStart();
    }
  }

  if (forceFlush && working.trim()) {
    const cleaned = cleanSpeechChunk(working);
    if (cleaned) chunks.push(cleaned);
    working = '';
  }

  return { chunks, remainder: working };
}

/**
 * Penyatuan sebagian NawakVoice dengan router/BFF NawakNgobrol.
 *
 * Latensi suara tetap prioritas: sapaan dan pertanyaan ringan memakai
 * jalur stream langsung yang sudah ada (TTFA rendah). Hanya prompt
 * berisyarat Mode Berpikir, riset web, atau cue eksplisit
 * (@Berpikir / "mode berpikir" / "pikirkan dulu") yang diarahkan ke
 * orchestrator BFF agar melewati planner, prompt template, dan
 * verifier yang sama dengan NawakNgobrol. Keputusan ini murni dan
 * teruji; kegagalan BFF jatuh kembali ke jalur langsung.
 */
export type VoiceRoutePath = 'direct_fast' | 'bff_thinking' | 'bff_research';

export interface VoiceRouteDecision {
  path: VoiceRoutePath;
  executionMode: ExecutionMode;
  /** Label jujur jalur yang dipakai, ditampilkan di transkrip. */
  label: string;
  reason: string;
}

const VOICE_EXPLICIT_THINKING_PATTERN =
  /(@(?:berpikir|thinking)\b|\bmode berpikir\b|\bberpikir dulu\b|\bpikirkan dulu\b|\bthinking mode\b)/i;

const VOICE_RESEARCH_PATTERN =
  /(@risetweb\b|\briset(?: mendalam| web)?\b|\bdeep research\b|\bcari di web\b|\bcarikan\s+(?:info|informasi|berita|referensi|sumber)\b|\bberita terbaru\b|\binfo(?:rmasi)? terbaru\b|\bsumber terbaru\b|\breferensi valid\b|\bbandingkan berita\b)/i;

export function decideVoiceRoute(prompt: string, opts?: { engine?: string; webSearch?: boolean }): VoiceRouteDecision {
  const text = prompt.trim();
  const engine = opts?.engine || 'auto';
  const wantsResearch = VOICE_RESEARCH_PATTERN.test(text) || (opts?.webSearch === true && /\b(siapa|kapan|berapa|harga|cuaca|terbaru|hari ini)\b/i.test(text));
  if (wantsResearch && opts?.webSearch !== false && engine !== 'combo-fast' && engine !== 'gemini-flash') {
    return {
      path: 'bff_research',
      executionMode: 'agentic_full',
      label: 'Riset Web · BFF',
      reason: 'Prompt suara berisyarat riset web diarahkan ke orchestrator BFF agar bersitasi dan terverifikasi.',
    };
  }
  if (VOICE_EXPLICIT_THINKING_PATTERN.test(text)) {
    return {
      path: 'bff_thinking',
      executionMode: 'thinking_agent',
      label: 'Mode Berpikir · BFF',
      reason: 'Cue eksplisit Mode Berpikir dari suara/teks dihormati lewat orchestrator BFF.',
    };
  }
  if (engine === 'combo-fast' || engine === 'gemini-flash') return { path:'direct_fast', executionMode:'fast_agent', label: engine==='gemini-flash'?'Gemini Flash · Langsung':'Nawak Fast · Langsung', reason:'Mesin suara pilihan pengguna memaksa jalur stream langsung.' };
  if (engine === 'combo-structured') return { path:'bff_thinking', executionMode:'thinking_agent', label:'Nawak Pro · BFF', reason:'Nawak Pro memakai orchestrator BFF dengan verifier.' };
  const dispatch = decideNgobrolDispatch({ prompt: text });
  if (dispatch.route === 'orchestrator_thinking') {
    return {
      path: 'bff_thinking',
      executionMode: 'thinking_agent',
      label: 'Mode Berpikir · BFF',
      reason: 'Prompt suara berisyarat analisis/perbandingan memakai router yang sama dengan NawakNgobrol.',
    };
  }
  return {
    path: 'direct_fast',
    executionMode: 'fast_agent',
    label: 'Suara Cepat',
    reason: 'Prompt ringan tetap jalur stream suara langsung demi latensi.',
  };
}

/**
 * Ringkasan lisan dari jawaban BFF yang bisa panjang/terstruktur:
 * transkrip menampilkan teks penuh, TTS hanya membacakan inti awal
 * (kesimpulan lebih dulu diminta di prompt) maksimal ~5 kalimat.
 */
export function summarizeForSpeech(fullText: string, maxChars = 620): string {
  const cleaned = cleanSpeechChunk(
    fullText
      .replace(/^#{1,6}\s+.*$/gm, ' ')
      .replace(/^\s*[-*+]\s+/gm, '')
      .replace(/\n{2,}/g, '. ')
      .replace(/\n/g, ' ')
  );
  if (cleaned.length <= maxChars) return cleaned;
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) ?? [cleaned];
  let out = '';
  for (const sentence of sentences) {
    if (out && (out.length + sentence.length > maxChars || out.split(/[.!?]+/).filter(Boolean).length >= 5)) break;
    out += sentence;
  }
  const summary = (out || cleaned.slice(0, maxChars)).trim();
  return `${summary} Detail lengkapnya ada di transkrip.`;
}

export interface VoiceMcpActionMatch {
  tool: McpToolDefinition;
  title: string;
  summary: string;
  targetRoute?: RouteId;
  actionLabel?: string;
  spokenConfirmId: string;
  spokenConfirmEn: string;
  themeModeSwitch?: ThemeMode;
  paletteSwitch?: AppColorThemeId;
  shouldCheckUpdates?: boolean;
  shouldOpenAudioSheet?: boolean;
  shouldLaunchBubble?: boolean;
  shouldScaffoldStudio?: boolean;
}

export function detectVoiceMcpAction(
  spokenText: string,
  language: ResolvedLanguageCode
): VoiceMcpActionMatch | null {
  const lower = spokenText.toLowerCase().trim();
  const byId = (id: string) =>
    MCP_TOOLS_CATALOG.find((t) => t.id === id) ?? MCP_TOOLS_CATALOG[0];

  // 1. Check OTA release / updates
  if (/\b(cek update|periksa update|cek pembaruan|update apk|versi baru|check update|ota)\b/i.test(lower)) {
    const tool = byId('mcp-24-ota-check');
    return {
      tool,
      title: language === 'en' ? 'OTA Release Check' : 'Pemeriksaan Update OTA',
      summary:
        language === 'en'
          ? 'Checking GitHub Releases for the latest NawakAi build.'
          : 'Memeriksa rilis NawakAi terbaru di GitHub Releases.',
      targetRoute: 'settings',
      actionLabel: language === 'en' ? 'Open About' : 'Buka Tentang',
      spokenConfirmId: 'Siap, saya periksa pembaruan NawakAi dari GitHub Releases sekarang.',
      spokenConfirmEn: 'Sure, checking GitHub Releases for the latest NawakAi update now.',
      shouldCheckUpdates: true,
    };
  }

  // 2. Sync Smart Routing & katalog aksi
  if (/\b(sinkron|sync|segarkan)\b.*\b(omniroute|routing|mcp|a2a|agent|engine)\b/i.test(lower)) {
    const tool = byId('mcp-25-workmanager-sync');
    return {
      tool,
      title: 'Sinkronisasi Smart Routing',
      summary:
        language === 'en'
          ? 'Synchronized smart routing catalog, models, and quick actions.'
          : 'Menyinkronkan katalog smart routing, model, dan alat aksi.',
      targetRoute: 'settings',
      actionLabel: language === 'en' ? 'View Smart Routing' : 'Lihat Smart Routing',
      spokenConfirmId: 'Katalog Smart Routing dan alat aksi sudah saya sinkronkan.',
      spokenConfirmEn: 'Smart Routing catalog and actions have been synchronized.',
    };
  }

  // 3. Theme / Palette / Material You Monet switch
  if (/\b(ganti|ubah|aktifkan|pakai|switch|set)\b.*\b(tema|theme|mode gelap|dark mode|mode terang|light mode|sistem|material you|monet|palet)\b/i.test(lower)) {
    const isDark = /\b(gelap|dark|malam)\b/i.test(lower);
    const isLight = /\b(terang|light|siang)\b/i.test(lower);
    const isSystem = /\b(sistem|system|otomatis|auto)\b/i.test(lower);
    const isMonet = /\b(material you|monet|wallpaper)\b/i.test(lower);

    const themeModeSwitch: ThemeMode | undefined = isDark
      ? 'dark'
      : isLight
        ? 'light'
        : isSystem
          ? 'system'
          : undefined;

    const tool = byId(isMonet ? 'mcp-14-monet-sync' : 'mcp-15-switch-palette');
    return {
      tool,
      title: isMonet
        ? 'Material You Monet Sync'
        : language === 'en'
          ? 'Theme & Palette Updated'
          : 'Tema Tampilan Diperbarui',
      summary: themeModeSwitch
        ? `Mode tampilan dialihkan ke ${themeModeSwitch.toUpperCase()}.`
        : isMonet
          ? 'Menyelaraskan warna dinamis Material You.'
          : 'Membuka pengaturan tampilan & palet NawakAi.',
      targetRoute: 'settings',
      actionLabel: language === 'en' ? 'Theme Settings' : 'Atur Tema',
      spokenConfirmId: themeModeSwitch
        ? `Baik, mode tampilan sudah saya ubah ke ${themeModeSwitch === 'dark' ? 'gelap' : themeModeSwitch === 'light' ? 'terang' : 'otomatis sistem'}.`
        : 'Siap, warna Material You sudah diselaraskan.',
      spokenConfirmEn: themeModeSwitch
        ? `Done, appearance switched to ${themeModeSwitch} mode.`
        : 'Done, Material You colors synced.',
      themeModeSwitch,
      paletteSwitch: isMonet ? 'material_you' : undefined,
    };
  }

  // 4. Floating App Bubble / Quick Bubble
  if (/\b(bubble|gelembung cepat|floating chat)\b/i.test(lower)) {
    const tool = byId('mcp-22-bubble-chat');
    return {
      tool,
      title: 'Android 17 App Bubble',
      summary:
        language === 'en'
          ? 'Launching floating NawakVoice / Chat Bubble.'
          : 'Membuka jendela cepat App Bubble Android 17.',
      spokenConfirmId: 'Gelembung cepat NawakAi sudah saya aktifkan.',
      spokenConfirmEn: 'NawakAi quick bubble has been launched.',
      shouldLaunchBubble: true,
    };
  }

  // 5. Bluetooth / Audio output routing
  if (/\b(bluetooth|headset|earphone|tws|audio output|speaker luar|ganti audio)\b/i.test(lower)) {
    const tool = byId('mcp-19-bluetooth-route');
    return {
      tool,
      title: language === 'en' ? 'Audio & Bluetooth Route' : 'Routing Audio & Bluetooth',
      summary:
        language === 'en'
          ? 'Refreshed connected audio devices and Bluetooth SCO/BLE.'
          : 'Memindai perangkat audio & koneksi headset Bluetooth.',
      spokenConfirmId: 'Daftar perangkat audio sudah saya segarkan, silakan pilih output yang diinginkan.',
      spokenConfirmEn: 'Audio output devices refreshed. You can pick your preferred device.',
      shouldOpenAudioSheet: true,
    };
  }

  // 6. Export Workspace
  if (/\b(ekspor|export|backup)\b.*\b(data|workspace|riwayat|json)\b/i.test(lower)) {
    const tool = byId('mcp-10-export-workspace');
    return {
      tool,
      title: language === 'en' ? 'Workspace Export' : 'Ekspor Ruang Kerja',
      summary:
        language === 'en'
          ? 'Prepared workspace JSON bundle in Data settings.'
          : 'Menyiapkan bundel JSON percakapan, tugas, dan project.',
      targetRoute: 'settings',
      actionLabel: language === 'en' ? 'Open Data' : 'Buka Data',
      spokenConfirmId: 'Bundel ekspor ruang kerja siap diakses melalui menu Data.',
      spokenConfirmEn: 'Workspace export bundle is ready in Data settings.',
    };
  }

  // 7. Search / Open History
  if (/\b(cari|buka|lihat)\b.*\b(riwayat|history|percakapan lama|arsip)\b/i.test(lower)) {
    const tool = byId('mcp-05-search-history');
    return {
      tool,
      title: language === 'en' ? 'History Index' : 'Pencarian Riwayat',
      summary:
        language === 'en'
          ? 'Ready to browse saved voice and chat conversations.'
          : 'Menyiapkan daftar riwayat percakapan NawakNgobrol dan NawakVoice.',
      targetRoute: 'history',
      actionLabel: language === 'en' ? 'Open History' : 'Buka Riwayat',
      spokenConfirmId: 'Riwayat obrolan dan sesi suara sudah siap dilihat.',
      spokenConfirmEn: 'Your chat and voice history is ready to browse.',
    };
  }

  // 8. Scaffold Studio Project via explicit build command
  if (/\b(buat|bangun|scaffold|bikin)\b.*\b(aplikasi|android|web app|website|game|project|prototipe)\b/i.test(lower)) {
    const tool = byId('mcp-06-studio-scaffold');
    return {
      tool,
      title: 'NawakStudio Scaffold',
      summary:
        language === 'en'
          ? 'Drafted workspace structure in NawakStudio.'
          : 'Menyiapkan kerangka project baru langsung di NawakStudio.',
      targetRoute: 'studio',
      actionLabel: language === 'en' ? 'Open Studio' : 'Buka Studio',
      spokenConfirmId: 'Siap, kerangka project sudah saya siapkan di NawakStudio.',
      spokenConfirmEn: 'Done, your project workspace is ready in NawakStudio.',
      shouldScaffoldStudio: true,
    };
  }

  return null;
}

function parseApiKeys(rawApiKey: string): string[] {
  return rawApiKey
    .split(/[\n,]+/)
    .map((k) => k.trim())
    .filter(Boolean);
}

async function consumeOpenAISseStream(
  response: Response,
  signal: AbortSignal,
  onDelta: (delta: string) => void
): Promise<string> {
  if (!response.body) throw new Error('Empty stream body');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let lineBuffer = '';

  try {
    while (true) {
      if (signal.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      lineBuffer += decoder.decode(value, { stream: true });

      const lines = lineBuffer.split(/\r?\n/);
      lineBuffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') {
          return fullText;
        }
        try {
          const parsed = JSON.parse(payload) as {
            delta?: string;
            error?: string;
            choices?: Array<{ delta?: { content?: string }; text?: string }>;
          };
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          const delta =
            parsed.delta ??
            parsed.choices?.[0]?.delta?.content ??
            parsed.choices?.[0]?.text ??
            '';
          if (delta) {
            fullText += delta;
            onDelta(delta);
          }
        } catch (err) {
          if (err instanceof SyntaxError) {
            continue;
          }
          throw err;
        }
      }
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Ignore reader release errors
    }
  }
  return fullText;
}

export async function streamVoiceReply(params: {
  prompt: string;
  history: ChatTurnMessage[];
  personaId: VoicePersonaId;
  settings: SettingsState;
  language: ResolvedLanguageCode;
  nickname: string;
  themeName: string;
  cameraContext?: string;
  /** Instruksi mode khusus (mis. interview NawakVoice), ditempel ke system prompt suara. */
  extraSystemInstruction?: string;
  signal: AbortSignal;
  onDelta: (fullText: string, delta: string) => void;
  onSentenceChunk: (chunk: string) => void;
}): Promise<{
  fullText: string;
  routeSource: RouteSource;
  routeLabel: string;
  /** Catatan jujur khusus transkrip (tidak dibacakan), mis. fallback BFF. */
  transcriptNote?: string;
}> {
  const persona = getVoicePersonaConfig(params.personaId);
  const stored = loadOmniRouteConfigFromStorage();
  const omniEnabled = params.settings.omniRouteEnabled ?? stored.enabled;
  const baseUrl = (params.settings.omniRouteBaseUrl ?? stored.baseUrl).trim();
  const apiKey = params.settings.omniRouteApiKey ?? stored.apiKey;
  const routingStrategy = params.settings.routingStrategy ?? stored.routingStrategy;

  const decision = classifyWorkflow(params.prompt, {
    routingStrategy,
    language: params.language,
    nickname: params.nickname,
    personalIntelligence: params.settings.personalIntelligence,
  });

  const thinkingHint =
    params.settings.voiceThinkingLevel === 'high'
      ? 'Berpikir mendalam: pahami perintah, timbang pilihan, lalu jawab lisan lebih detail dan terstruktur (kesimpulan dulu, lalu alasan/langkah).'
      : params.settings.voiceThinkingLevel === 'medium'
        ? 'Berikan pertimbangan seimbang sebelum merangkum jawaban lisan.'
        : params.settings.voiceThinkingLevel === 'low'
          ? 'Berikan penalaran singkat namun informatif.'
          : 'Utamakan respons cepat berlatensi rendah, jawaban lisan singkat 1-2 kalimat.';

  const activeToolsList: string[] = [];
  if (params.settings.voiceToolsFunctionCalling !== false) activeToolsList.push('Function Calling');
  if (params.settings.voiceToolsAutoResponse !== false) activeToolsList.push('Auto Function Response');
  if (params.settings.voiceToolsWebSearch) activeToolsList.push('Web Grounding');

  const customInstructions = (params.settings.voiceSystemInstructions || '').trim();
  const cameraNote = params.cameraContext ? `\n[Konteks Kamera]: ${params.cameraContext}` : '';

  const voiceSystemPrompt = `${decision.systemPrompt}\n\n[Mode Suara · ${persona.label}]\n${persona.systemPromptHint}\nLevel Penalaran: ${thinkingHint}${activeToolsList.length > 0 ? `\nAlat Aktif: ${activeToolsList.join(', ')}.` : ''}${customInstructions ? `\nInstruksi Pengguna: ${customInstructions}` : ''}${params.extraSystemInstruction ? `\n\n${params.extraSystemInstruction}` : ''}${cameraNote}\nAturan NawakVoice: Jangan gunakan tabel Markdown, blok kode panjang, atau format bullet bertele-tele. Jawab alami seperti berbicara langsung.`;

  let sentenceBuffer = '';
  let accumulated = '';
  let emittedChunks = 0;

  const handleDelta = (delta: string) => {
    accumulated += delta;
    params.onDelta(accumulated, delta);
    sentenceBuffer += delta;
    const { chunks, remainder } = extractSpeakableChunks(sentenceBuffer, false, {
      firstChunk: emittedChunks === 0,
    });
    sentenceBuffer = remainder;
    for (const chunk of chunks) {
      emittedChunks += 1;
      params.onSentenceChunk(chunk);
    }
  };

  const flushRemaining = () => {
    const { chunks } = extractSpeakableChunks(sentenceBuffer, true);
    sentenceBuffer = '';
    for (const chunk of chunks) {
      params.onSentenceChunk(chunk);
    }
  };

  // 0. Jalur BFF untuk Mode Berpikir / riset: router yang sama dengan
  // NawakNgobrol, prompt template + verifier server. Prompt ringan
  // tidak menyentuh cabang ini sehingga TTFA suara tidak berubah.
  const voiceRoute = decideVoiceRoute(params.prompt, { engine: params.settings.voiceModelEngine, webSearch: params.settings.voiceToolsWebSearch });
  let bffFallbackNote: string | undefined;
  if (voiceRoute.path !== 'direct_fast' && !params.signal.aborted) {
    const timeoutCtrl = new AbortController();
    const onExternalAbort = () => timeoutCtrl.abort(params.signal.reason);
    params.signal.addEventListener('abort', onExternalAbort, { once: true });
    // Batas suara lebih ketat dari timeout BFF umum: lewat 30 detik,
    // lebih baik jatuh ke jalur langsung daripada membiarkan hening.
    const bffTimer = window.setTimeout(() => timeoutCtrl.abort(new Error('Voice BFF timeout')), 30_000);
    try {
      const spokenInstruction =
        '[NawakVoice] Pengguna berbicara lewat suara. Jawab dengan kesimpulan/inti lebih dulu, ringkas dan alami untuk dibacakan (sekitar 100-140 kata), tanpa tabel dan tanpa membacakan URL; sitasi tetap cantumkan di teks bila riset.\n\n';
      const result = await bffClient.runOrchestrator(
        {
          prompt: spokenInstruction + `[Instruksi suara pengguna]\n${voiceSystemPrompt}\n\n[Permintaan]\n` + params.prompt.trim(),
          mode: voiceRoute.path === 'bff_research' ? 'research' : 'voice',
          executionMode: voiceRoute.executionMode,
          conversationHistory: params.history.slice(-6),
          activeAgents:
            voiceRoute.path === 'bff_research'
              ? ['Intent Analyst', 'Planner', 'Research Agent', 'QA Reviewer']
              : ['Voice Interface Agent', 'Intent Analyst', 'Planner', 'Ngobrol Specialist', 'QA Reviewer'],
          options: {
            useMemory: smartMemoryEnabled(params.settings.personalIntelligence, params.settings.memoryOptIn),
            smartAgent: params.settings.personalIntelligence !== false,
            maxAgentLoops: params.settings.voiceThinkingLevel==='high'?4:params.settings.voiceThinkingLevel==='medium'?3:params.settings.voiceThinkingLevel==='low'?2:1,
            preferLowLatency: true,
          },
        },
        timeoutCtrl.signal
      );
      const fullText = (result.output || '').trim();
      if (fullText) {
        params.onDelta(fullText, fullText);
        const spoken = summarizeForSpeech(fullText);
        const { chunks, remainder } = extractSpeakableChunks(spoken, true);
        for (const chunk of [...chunks, ...(remainder ? [remainder] : [])]) {
          if (params.signal.aborted) throw new DOMException('Aborted', 'AbortError');
          params.onSentenceChunk(chunk);
        }
        return {
          fullText,
          routeSource: 'bff',
          routeLabel: voiceRoute.label,
        };
      }
      bffFallbackNote = `Catatan: jalur ${voiceRoute.label} mengembalikan jawaban kosong, jadi jawaban ini dari jalur suara cepat.`;
    } catch (err) {
      if (params.signal.aborted) throw err;
      bffFallbackNote = `Catatan: jalur ${voiceRoute.label} tidak terjangkau, jadi jawaban ini dari jalur suara cepat.`;
    } finally {
      window.clearTimeout(bffTimer);
      params.signal.removeEventListener('abort', onExternalAbort);
    }
  }

  const endpoints = normalizeOmniRouteEndpoints(baseUrl);
  const keys = parseApiKeys(apiKey);
  const safeHistory = params.history.slice(-6);

  const selectedEngine = params.settings.voiceModelEngine || 'auto';
  const resolvedTier =
    selectedEngine === 'combo-fast'
      ? 'combo-fast'
      : selectedEngine === 'combo-structured'
        ? 'combo-structured'
        : decision.comboTier;

  // 1. Primary: BFF /chat/stream — router server Groq -> Gemini ->
  // OpenRouter -> OpenAI (stream delta nyata), tanpa menunggu OmniRoute.
  if (!params.signal.aborted && selectedEngine !== 'gemini-flash' && selectedEngine !== 'gemini-pro') {
    const timeoutCtrl = new AbortController();
    const onExternalAbort = () => timeoutCtrl.abort(params.signal.reason);
    params.signal.addEventListener('abort', onExternalAbort, { once: true });
    const connectTimer = window.setTimeout(() => {
      if (!accumulated) timeoutCtrl.abort(new Error('BFF voice stream connect timeout'));
    }, 6500);
    try {
      const res = await fetch(`${getBffServerRoot()}/api/bff/v1/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        signal: timeoutCtrl.signal,
        body: JSON.stringify({
          prompt: params.prompt.trim(),
          systemInstruction: voiceSystemPrompt,
          history: safeHistory,
          comboTier: 'combo-fast',
          options: { useMemory: smartMemoryEnabled(params.settings.personalIntelligence, params.settings.memoryOptIn), smartAgent: params.settings.personalIntelligence !== false },
        }),
      });
      window.clearTimeout(connectTimer);
      if (res.ok && res.body) {
        await consumeOpenAISseStream(res, params.signal, handleDelta);
        if (accumulated.trim()) {
          flushRemaining();
          return { fullText: accumulated.trim(), routeSource: 'bff', routeLabel: 'Suara Cepat · BFF Stream', transcriptNote: bffFallbackNote };
        }
      }
    } catch (err) {
      if (params.signal.aborted) throw err;
    } finally {
      window.clearTimeout(connectTimer);
      params.signal.removeEventListener('abort', onExternalAbort);
    }
  }

  // 2. OmniRoute klien (hanya bila diaktifkan pengguna) /v1/chat/completions
  if (omniEnabled && endpoints.valid && selectedEngine !== 'gemini-flash' && selectedEngine !== 'gemini-pro') {
    const maxAttempts = Math.max(1, Math.min(keys.length || 1, 2));
    const model = resolveComboModelName(resolvedTier);
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (params.signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const timeoutCtrl = new AbortController();
      const onExternalAbort = () => timeoutCtrl.abort(params.signal.reason);
      params.signal.addEventListener('abort', onExternalAbort, { once: true });
      const connectTimer = window.setTimeout(() => {
        if (!accumulated) timeoutCtrl.abort(new Error('OmniRoute stream connect timeout'));
      }, 5500);

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        };
        const activeKey = keys[attempt];
        if (activeKey) headers.Authorization = `Bearer ${activeKey}`;

        const res = await fetch(endpoints.chatCompletionsUrl, {
          method: 'POST',
          headers,
          signal: timeoutCtrl.signal,
          body: JSON.stringify({
            model,
            stream: true,
            temperature: persona.id === 'fokus' ? 0.42 : persona.id === 'malam' ? 0.58 : 0.72,
            max_tokens: 380,
            messages: [
              { role: 'system', content: voiceSystemPrompt },
              ...safeHistory.map((h) => ({ role: h.role, content: h.content })),
              { role: 'user', content: params.prompt.trim() },
            ],
          }),
        });

        window.clearTimeout(connectTimer);
        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('text/event-stream') || res.body) {
            await consumeOpenAISseStream(res, params.signal, handleDelta);
          } else {
            const json = (await res.json()) as {
              choices?: Array<{ message?: { content?: string } }>;
            };
            const txt = (json.choices?.[0]?.message?.content ?? '').trim();
            if (txt) handleDelta(txt);
          }
          if (accumulated.trim()) {
            flushRemaining();
            return {
              fullText: accumulated.trim(),
              routeSource: 'omniroute',
              routeLabel: `Suara Cepat · Smart Stream (${decision.comboTier})`,
              transcriptNote: bffFallbackNote,
            };
          }
        }
      } catch (err) {
        if (params.signal.aborted) {
          throw err;
        }
      } finally {
        window.clearTimeout(connectTimer);
        params.signal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  // 3. Secondary: Server-side Gemini SSE stream (/api/gemini/stream)
  if (!params.signal.aborted) {
    const timeoutCtrl = new AbortController();
    const onExternalAbort = () => timeoutCtrl.abort(params.signal.reason);
    params.signal.addEventListener('abort', onExternalAbort, { once: true });
    const connectTimer = window.setTimeout(() => {
      if (!accumulated) timeoutCtrl.abort(new Error('Gemini stream timeout'));
    }, 6500);

    try {
      const res = await fetch(`${getBffServerRoot()}/api/gemini/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        signal: timeoutCtrl.signal,
        body: JSON.stringify({
          prompt: params.prompt.trim(),
          systemInstruction: voiceSystemPrompt,
          history: safeHistory,
          comboTier: resolvedTier,
        }),
      });
      window.clearTimeout(connectTimer);

      if (res.ok && res.body) {
        await consumeOpenAISseStream(res, params.signal, handleDelta);
        if (accumulated.trim()) {
          flushRemaining();
          return {
            fullText: accumulated.trim(),
            routeSource: 'gemini-direct',
            routeLabel: 'Suara Cepat · Gemini Direct Stream',
          transcriptNote: bffFallbackNote,
          };
        }
      }
    } catch (err) {
      if (params.signal.aborted) {
        throw err;
      }
    } finally {
      window.clearTimeout(connectTimer);
      params.signal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (params.signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  // 4. Fast Local Fallback (chunked cleanly for immediate <200ms TTFA)
  const local = generateLocalAssistantPayload({
    prompt: params.prompt,
    personalIntelligence: params.settings.personalIntelligence,
    nickname: params.nickname,
    themeName: params.themeName,
  });

  const cleanLocal = cleanSpeechChunk(local.content);
  const { chunks, remainder } = extractSpeakableChunks(cleanLocal, true);
  const allParts = [...chunks, ...(remainder ? [remainder] : [])];
  for (let i = 0; i < allParts.length; i++) {
    if (params.signal.aborted) throw new DOMException('Aborted', 'AbortError');
    const piece = (i > 0 ? ' ' : '') + allParts[i];
    accumulated += piece;
    params.onDelta(accumulated, piece);
    params.onSentenceChunk(allParts[i]);
  }

  return {
    fullText: accumulated.trim(),
    routeSource: 'local-offline',
    routeLabel: 'Suara Cepat · Mode Lokal',
    transcriptNote: bffFallbackNote,
  };
}

export type VoiceProviderMode = 'undecided' | 'generated' | 'device';

/**
 * Konsistensi suara satu sesi (mis. interview): provider diputuskan sekali.
 * Chunk pertama gagal generate -> seluruh sesi suara perangkat (bukan
 * bergantian cache ElevenLabs / perangkat per kalimat). Sudah terlanjur
 * generated lalu gagal -> pindah perangkat sekali dan diumumkan pemanggil.
 */
export function nextVoiceProviderMode(
  current: VoiceProviderMode,
  generatedOk: boolean
): { mode: VoiceProviderMode; switched: boolean } {
  if (current === 'device') return { mode: 'device', switched: false };
  if (generatedOk) return { mode: 'generated', switched: false };
  return { mode: 'device', switched: current === 'generated' };
}

export function shouldUseGeneratedVoice(mode: VoiceProviderMode): boolean {
  return mode !== 'device';
}

/**
 * Sentence-chunked streaming TTS queue. Speaks sentences sequentially as they arrive
 * from LLM streams, and stops instantaneously on interrupt / barge-in.
 */
export class VoiceSpeechQueue {
  private queue: string[] = [];
  private active = false;
  private abortCtrl: AbortController | null = null;
  private streamDone = false;
  private lang = 'id-ID';
  private rate = 1.02;
  private pitch = 1.02;
  private volume = 1.0;
  private voiceUri?: string;
  private characterVoice: 'nadia' | 'arga' | 'sena' = 'nadia';
  private characterStyle: 'santai' | 'fokus' | 'malam' = 'santai';
  private playbackRate = 1;
  private generatedDisabled = false;
  private sessionLocked = false;
  private providerMode: VoiceProviderMode = 'undecided';
  private onProviderSwitchCb?: (mode: VoiceProviderMode) => void;
  private currentAudio: HTMLAudioElement | null = null;
  private prefetched = new Map<string, Promise<Blob | null>>();
  private onStartCb?: () => void;
  private onChunkStartCb?: (chunk: string) => void;
  private onDrainCb?: () => void;

  configure(opts: {
    lang: string;
    rate: number;
    pitch: number;
    volume: number;
    voiceUri?: string;
    characterVoice?: 'nadia' | 'arga' | 'sena';
    characterStyle?: 'santai' | 'fokus' | 'malam';
    playbackRate?: number;
    onProviderSwitch?: (mode: VoiceProviderMode) => void;
    /** Kunci identitas sesi ini sesudah configure (awal interview). */
    lockSession?: boolean;
    onStart?: () => void;
    onChunkStart?: (chunk: string) => void;
    onDrain?: () => void;
  }) {
    // Sesi terkunci (interview): identitas suara tidak berubah di tengah
    // sesi walau pengaturan diganti; callback tetap diperbarui per giliran.
    if (!this.sessionLocked) {
      this.lang = opts.lang;
      this.rate = opts.rate;
      this.pitch = opts.pitch;
      this.volume = opts.volume;
      this.voiceUri = opts.voiceUri;
      if (opts.characterVoice) this.characterVoice = opts.characterVoice;
      if (opts.characterStyle) this.characterStyle = opts.characterStyle;
      if (opts.playbackRate) this.playbackRate = Math.max(0.8, Math.min(1.4, opts.playbackRate));
    }
    if (opts.onProviderSwitch) this.onProviderSwitchCb = opts.onProviderSwitch;
    if (opts.lockSession && !this.sessionLocked) this.lockVoiceSession();
    this.onStartCb = opts.onStart;
    this.onChunkStartCb = opts.onChunkStart;
    this.onDrainCb = opts.onDrain;
  }

  /** Kunci suara terpilih + provider untuk satu sesi (interview). */
  lockVoiceSession() {
    this.sessionLocked = true;
    this.providerMode = 'undecided';
    this.generatedDisabled = false;
    this.prefetched.clear();
  }

  unlockVoiceSession() {
    this.sessionLocked = false;
    this.providerMode = 'undecided';
    this.generatedDisabled = false;
    this.prefetched.clear();
  }

  reset() {
    this.queue = [];
    this.streamDone = false;
    this.abortCtrl?.abort();
    this.abortCtrl = new AbortController();
    this.active = false;
    // Promise gagal lama tidak boleh membekukan kalimat yang sama jadi
    // suara perangkat selamanya; di luar sesi terkunci provider juga
    // diputuskan ulang per giliran, bukan mati permanen sekali gagal.
    this.prefetched.clear();
    if (!this.sessionLocked) {
      this.generatedDisabled = false;
      this.providerMode = 'undecided';
    }
  }

  enqueue(chunk: string) {
    const cleaned = cleanSpeechChunk(chunk);
    if (!cleaned) return;
    this.queue.push(cleaned);
    // Prefetch paralel sejak chunk masuk antrean (bukan menunggu chunk
    // sebelumnya selesai diputar) agar jeda antar kalimat ~0.
    if (!this.generatedDisabled && shouldUseGeneratedVoice(this.providerMode)) {
      if (!this.abortCtrl || this.abortCtrl.signal.aborted) this.abortCtrl = new AbortController();
      void this.fetchGenerated(cleaned, this.abortCtrl.signal);
    }
    if (!this.active) {
      void this.drain();
    }
  }

  markStreamComplete() {
    this.streamDone = true;
    if (!this.active && this.queue.length === 0) {
      this.onDrainCb?.();
    }
  }

  async stopImmediately() {
    this.queue = [];
    this.streamDone = true;
    this.active = false;
    this.abortCtrl?.abort();
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.removeAttribute('src');
      this.currentAudio = null;
    }
    await stopAssistantSpeech();
  }

  isBusy(): boolean {
    return this.active || this.queue.length > 0;
  }

  /** Ambil audio kalimat: cache perangkat dulu, lalu generate di server. */
  private fetchGenerated(chunk: string, signal: AbortSignal): Promise<Blob | null> {
    const key = voiceAudioCacheKey(chunk, this.characterVoice, this.characterStyle);
    const existing = this.prefetched.get(key);
    if (existing) return existing;
    const promise = (async (): Promise<Blob | null> => {
      const cached = await getCachedVoiceAudio(key);
      if (cached) return cached;
      // Cache kosong + provider server sudah gagal di sesi ini:
      // jangan panggil server lagi, klien jatuh ke suara perangkat.
      if (this.generatedDisabled) return null;
      // Sesi terkunci: coba sekali lagi sebelum menyerah ke perangkat,
      // kegagalan sesaat (cold start/kuota) tidak mengganti suara sesi.
      const attempts = this.sessionLocked ? 2 : 1;
      for (let attempt = 0; attempt < attempts; attempt++) {
        try {
          const { blob } = await bffClient.synthesizeVoice({
            text: chunk,
            voice: this.characterVoice,
            style: this.characterStyle,
            signal,
          });
          void putCachedVoiceAudio(key, blob);
          return blob;
        } catch {
          if (signal.aborted) return null;
        }
      }
      return null;
    })();
    this.prefetched.set(key, promise);
    void promise.then((blob) => {
      if (!blob && this.prefetched.get(key) === promise) this.prefetched.delete(key);
    });
    return promise;
  }

  private playBlob(blob: Blob, signal: AbortSignal): Promise<'done' | 'interrupted'> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, this.volume));
      audio.playbackRate = this.playbackRate;
      const sink = getPreferredAudioSinkId();
      if (sink && 'setSinkId' in audio) void (audio as HTMLAudioElement & {setSinkId:(id:string)=>Promise<void>}).setSinkId(sink).catch(()=>{});
      this.currentAudio = audio;
      const finish = (result: 'done' | 'interrupted') => {
        URL.revokeObjectURL(url);
        if (this.currentAudio === audio) this.currentAudio = null;
        resolve(result);
      };
      audio.onended = () => finish('done');
      audio.onerror = () => finish('done');
      signal.addEventListener('abort', () => { audio.pause(); finish('interrupted'); }, { once: true });
      audio.play().catch(() => finish('done'));
    });
  }

  private async drain() {
    if (this.active) return;
    if (!this.abortCtrl || this.abortCtrl.signal.aborted) {
      this.abortCtrl = new AbortController();
    }
    const signal = this.abortCtrl.signal;
    this.active = true;
    this.onStartCb?.();

    while (this.queue.length > 0 && !signal.aborted) {
      const nextChunk = this.queue.shift();
      if (!nextChunk) continue;
      // Siapkan kalimat berikutnya selagi kalimat ini diputar.
      const upcoming = this.queue[0];
      if (upcoming && !this.generatedDisabled && shouldUseGeneratedVoice(this.providerMode)) {
        void this.fetchGenerated(upcoming, signal);
      }

      let played = false;
      {
        // Cache perangkat selalu dicek dulu, bahkan setelah provider
        // server gagal; suara perangkat hanya untuk kalimat yang
        // belum tersimpan di cache.
        const blob = shouldUseGeneratedVoice(this.providerMode)
          ? await this.fetchGenerated(nextChunk, signal)
          : null;
        if (signal.aborted) { this.active = false; return; }
        {
          const next = nextVoiceProviderMode(this.providerMode, Boolean(blob));
          this.providerMode = next.mode;
          if (next.switched) this.onProviderSwitchCb?.(next.mode);
        }
        if (blob) {
          this.onChunkStartCb?.(nextChunk);
          const result = await this.playBlob(blob, signal);
          if (result === 'interrupted' || signal.aborted) { this.active = false; return; }
          played = true;
        } else {
          // Cache kosong dan ElevenLabs+Azure gagal/belum terkonfigurasi:
          // suara perangkat untuk kalimat ini, server tidak dicoba
          // berulang dalam sesi (cache tetap dipakai untuk kalimat lain).
          this.generatedDisabled = true;
        }
      }
      if (!played) {
        this.onChunkStartCb?.(nextChunk);
        const result = await speakSentenceChunk(nextChunk, this.lang, {
          rate: this.rate,
          pitch: this.pitch,
          volume: this.volume,
          voiceUri: this.voiceUri,
          signal,
        });
        if (result === 'interrupted' || signal.aborted) {
          this.active = false;
          return;
        }
      }
    }

    this.active = false;
    if (this.streamDone && !signal.aborted) {
      this.onDrainCb?.();
    }
  }
}

/**
 * Local Web Audio API VAD monitor for natural Barge-In during assistant SPEAKING.
 * Guarded strictly with !isNativeApp() so native Android SpeechRecognizer keeps exclusive mic ownership.
 */
export class VoiceBargeInMonitor {
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private running = false;

  async start(onBargeIn: () => void): Promise<boolean> {
    if (isNativeApp()) return false;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      this.running
    ) {
      return false;
    }

    this.running = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (!this.running) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      this.stream = stream;
      this.audioCtx = ctx;
      this.analyser = analyser;

      const timeData = new Float32Array(analyser.fftSize);
      const startedAt = performance.now();
      let voiceStartedAt: number | null = null;
      let lastAboveAt = 0;
      let baselineRms = 0.015;
      let calibrationSamples = 0;

      const tick = (now: number) => {
        if (!this.running || !this.analyser) return;
        this.analyser.getFloatTimeDomainData(timeData);
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const s = timeData[i];
          sumSq += s * s;
        }
        const rms = Math.sqrt(sumSq / timeData.length);

        // Warm-up noise floor calibration for first 250ms (also skips initial TTS pop)
        if (now - startedAt < 260) {
          calibrationSamples += 1;
          baselineRms =
            (baselineRms * (calibrationSamples - 1) + Math.min(rms, 0.05)) /
            calibrationSamples;
          this.rafId = requestAnimationFrame(tick);
          return;
        }

        let vadSetting = 0.35;
        try {
          const rawVad = Number(localStorage.getItem('nawakai_voice_vad_threshold_v1'));
          if (Number.isFinite(rawVad) && rawVad >= 0.1 && rawVad <= 0.9) {
            vadSetting = rawVad;
          }
        } catch {
          // Ignore storage error
        }
        const threshold = Math.max(
          0.045,
          Math.min(0.16, baselineRms * (2.1 + vadSetting * 2.0) + vadSetting * 0.055)
        );
        if (rms >= threshold) {
          lastAboveAt = now;
          if (voiceStartedAt === null) {
            voiceStartedAt = now;
          } else if (now - voiceStartedAt >= 170) {
            // Sustained speech for ~170ms -> natural barge-in!
            this.stop();
            onBargeIn();
            return;
          }
        } else if (voiceStartedAt !== null && now - lastAboveAt > 45) {
          voiceStartedAt = null;
        }

        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((tr) => tr.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
  }
}
