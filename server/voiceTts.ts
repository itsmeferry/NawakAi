import crypto from 'node:crypto';
import { getEnv, serverConfig } from './config.ts';

/**
 * Suara hasil generate NawakVoice + cache per kalimat.
 * Urutan: cache (memori/Supabase) -> ElevenLabs -> Azure Speech.
 * Suara perangkat di klien hanya bila cache kosong dan kedua provider
 * gagal/belum terkonfigurasi.
 *
 * Karakter mengikuti Panduan Karakter Suara NawakAi: 3 suara
 * (Nadia/Arga/Sena) x 3 gaya (Nawak Santai/Fokus/Malam) = 9 kombinasi
 * tempo/pitch/volume + sapaan contoh. Pitch panduan tidak punya padanan
 * langsung di ElevenLabs, jadi diterjemahkan ke stability/style; tempo
 * menjadi `speed`, volume diterapkan di pemutar klien.
 *
 * Cache: hash teks ternormalisasi + voice + model + pengaturan.
 * Lapis 1 memori proses (LRU), lapis 2 Supabase Storage bucket yang
 * sudah ada (prefix voice-cache/) bila terkonfigurasi, sehingga kalimat
 * yang sama tidak pernah di-generate dua kali dan kuota awet.
 * Tanpa Supabase, cache hanya hidup selama proses server berjalan.
 */

export type VoiceCharacterId = 'nadia' | 'arga' | 'sena';
export type VoiceStyleId = 'santai' | 'fokus' | 'malam';

export interface VoiceCombo {
  rate: number;
  pitch: number;
  volume: number;
  stability: number;
  style: number;
  greeting: string;
}

export const VOICE_COMBOS: Record<VoiceCharacterId, Record<VoiceStyleId, VoiceCombo>> = {
  nadia: {
    santai: { rate: 0.98, pitch: 1.02, volume: 0.95, stability: 0.32, style: 0.5, greeting: 'Eh hai... gimana harimu sejauh ini? Ada hal yang lagi pengin kamu beresin atau cerita dulu aja?' },
    fokus: { rate: 1.02, pitch: 1.0, volume: 0.98, stability: 0.5, style: 0.28, greeting: 'Sip, aku siap. Mau fokus beresin apa dulu nih?' },
    malam: { rate: 0.88, pitch: 0.98, volume: 0.82, stability: 0.58, style: 0.22, greeting: 'Halo... masih belum tidur ya? Nggak apa-apa, pelan-pelan aja malam ini.' },
  },
  arga: {
    santai: { rate: 0.97, pitch: 0.96, volume: 0.94, stability: 0.45, style: 0.35, greeting: 'Santai aja, lagi luang nih? Mau bahas apa kita sekarang?' },
    fokus: { rate: 1.0, pitch: 0.95, volume: 0.98, stability: 0.58, style: 0.18, greeting: 'Siap. Sebutkan saja target utamanya, kita susun cepat.' },
    malam: { rate: 0.86, pitch: 0.93, volume: 0.8, stability: 0.62, style: 0.15, greeting: 'Malam... rileks sebentar. Kamu nggak harus terus mikir keras di jam segini.' },
  },
  sena: {
    santai: { rate: 0.94, pitch: 0.99, volume: 0.9, stability: 0.5, style: 0.3, greeting: 'Hai... senang dengar suaramu. Ada yang lagi kepikiran hari ini?' },
    fokus: { rate: 0.98, pitch: 0.98, volume: 0.94, stability: 0.7, style: 0.1, greeting: 'Kita mulai pelan tapi pasti ya... fokus ke satu hal dulu.' },
    malam: { rate: 0.82, pitch: 0.97, volume: 0.78, stability: 0.65, style: 0.12, greeting: 'Sudah malam... nggak perlu terburu-buru. Aku di sini kalau kamu mau cerita pelan-pelan.' },
  },
};

/**
 * Voice ID bawaan: suara premade ElevenLabs paling natural untuk percakapan
 * (Matilda/Charlie/River) + model eleven_multilingual_v2 (paling lifelike;
 * Flash lebih cepat tapi terdengar kaku/AI). Env ELEVENLABS_VOICE_* dan
 * ELEVENLABS_MODEL menimpa bawaan ini bila terisi di Render. Untuk suara native Indonesia dari Voice Library
 * (mis. Putri Maharani, Andi, Bian), isi env ELEVENLABS_VOICE_NADIA /
 * _ARGA / _SENA dengan voice ID pilihan dari akun ElevenLabs.
 */
const DEFAULT_VOICE_IDS: Record<VoiceCharacterId, string> = {
  nadia: 'XrExE9yKIg1WjnnlVkGX', // Matilda — hangat, friendly
  arga: 'IKne3meq5aSn9XLyUdCD', // Charlie — natural conversational
  sena: 'SAz9YHcvj6GT2YYXdXww', // River — relaxed, neutral
};

export function resolveVoiceId(voice: VoiceCharacterId): string {
  return getEnv(`ELEVENLABS_VOICE_${voice.toUpperCase()}`, DEFAULT_VOICE_IDS[voice]);
}

export function elevenLabsModel(): string {
  return getEnv('ELEVENLABS_MODEL', 'eleven_multilingual_v2');
}

export function hasElevenLabsConfig(): boolean {
  return Boolean(getEnv('ELEVENLABS_API_KEY'));
}

export function hasAzureSpeechConfig(): boolean {
  return Boolean(getEnv('AZURE_SPEECH_KEY') && getEnv('AZURE_SPEECH_REGION'));
}

export type TtsProvider = 'elevenlabs' | 'azure';

/** Suara neural Indonesia Azure: Gadis (Nadia/Sena), Ardi (Arga). */
export function azureVoiceName(voice: VoiceCharacterId): string {
  return voice === 'arga' ? 'id-ID-ArdiNeural' : 'id-ID-GadisNeural';
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/** SSML Azure dari matriks panduan: rate %, pitch semitone, volume 0-100. */
export function buildAzureSsml(text: string, voice: VoiceCharacterId, combo: VoiceCombo): string {
  const ratePct = Math.round((combo.rate - 1) * 100);
  const pitchSt = 12 * Math.log2(combo.pitch);
  const pitch = `${pitchSt >= 0 ? '+' : ''}${pitchSt.toFixed(2)}st`;
  const volume = Math.round(combo.volume * 100);
  // Sena memakai Gadis yang dilembutkan: pitch sedikit lebih rendah.
  const body = escapeXml(text).replace(/\.\.\./g, '<break time="400ms"/>');
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="id-ID">` +
    `<voice name="${azureVoiceName(voice)}">` +
    `<prosody rate="${ratePct >= 0 ? '+' : ''}${ratePct}%" pitch="${pitch}" volume="${volume}">${body}</prosody>` +
    `</voice></speak>`;
}

/** Aturan anti-AI panduan: jangan bacakan format visual / basa-basi robot. */
export function cleanSpokenText(raw: string): string {
  let text = raw
    .replace(/```[\s\S]*?```/g, ' kode disiapkan di layar. ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+•]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/[*_`#>~]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\bpoin (pertama|kedua|ketiga|keempat)\s*:/gi, '$1,')
    .replace(/^\s*(tentu saja|tentu|baiklah)[,.]?\s+(saya dapat membantu|aku bisa bantu)[^.]*\.\s*/i, '')
    .replace(/\bsebagai (asisten )?AI[,.]?\s*/gi, '')
    .replace(/\s*apakah ada hal lain yang bisa saya bantu[^?]*\?\s*$/i, '')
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
  if (text && !/[.!?…]$/.test(text)) text += '.';
  return text.slice(0, 900);
}

export function normalizeForCache(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function ttsCacheKey(params: {
  text: string;
  voice: VoiceCharacterId;
  style: VoiceStyleId;
  voiceId: string;
  model: string;
  combo: VoiceCombo;
}): string {
  const material = [
    normalizeForCache(params.text),
    params.voice,
    params.style,
    params.voiceId,
    params.model,
    params.combo.rate.toFixed(2),
    params.combo.stability.toFixed(2),
    params.combo.style.toFixed(2),
  ].join('|');
  return crypto.createHash('sha256').update(material).digest('hex');
}

// --- Cache lapis 1: memori proses (LRU terbatas) ---
const MAX_MEMORY_CACHE = 240;
const memoryCache = new Map<string, { audio: Buffer; provider: TtsProvider | 'cache' }>();

function memoryGet(key: string): { audio: Buffer; provider: TtsProvider | 'cache' } | null {
  const hit = memoryCache.get(key);
  if (!hit) return null;
  memoryCache.delete(key);
  memoryCache.set(key, hit);
  return hit;
}

function memorySet(key: string, buf: Buffer, provider: TtsProvider | 'cache' = 'cache'): void {
  if (memoryCache.has(key)) memoryCache.delete(key);
  while (memoryCache.size >= MAX_MEMORY_CACHE) {
    const oldest = memoryCache.keys().next().value;
    if (!oldest) break;
    memoryCache.delete(oldest);
  }
  memoryCache.set(key, { audio: buf, provider });
}

// --- Cache lapis 2: Supabase Storage (bucket yang sudah dipakai lampiran) ---
function supabaseObjectUrl(key: string): string {
  const bucket = encodeURIComponent(serverConfig.supabaseStorageBucket);
  return `${serverConfig.supabaseUrl}/storage/v1/object/${bucket}/voice-cache/${key}.mp3`;
}

async function supabaseCacheGet(key: string): Promise<Buffer | null> {
  if (!serverConfig.supabaseEnabled) return null;
  try {
    const res = await fetch(supabaseObjectUrl(key), {
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
      },
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 0 ? buf : null;
  } catch {
    return null;
  }
}

async function supabaseCacheProvider(key: string): Promise<TtsProvider | 'cache'> {
  if (!serverConfig.supabaseEnabled) return 'cache';
  try {
    const res = await fetch(`${supabaseObjectUrl(key)}.json`, {
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
      },
    });
    if (!res.ok) return 'cache';
    const meta = (await res.json()) as { provider?: string };
    return meta.provider === 'azure' || meta.provider === 'elevenlabs' ? meta.provider : 'cache';
  } catch { return 'cache'; }
}

async function supabaseCachePut(key: string, buf: Buffer, provider: TtsProvider): Promise<void> {
  if (!serverConfig.supabaseEnabled) return;
  try {
    await fetch(supabaseObjectUrl(key), {
      method: 'POST',
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'audio/mpeg',
        'x-upsert': 'true',
      },
      body: new Uint8Array(buf),
    });
    await fetch(`${supabaseObjectUrl(key)}.json`, {
      method: 'POST',
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true',
      },
      body: JSON.stringify({ provider, cachedAt: new Date().toISOString() }),
    });
  } catch {
    // Cache persisten gagal tidak boleh menggagalkan suara.
  }
}

export class VoiceTtsError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 502) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export interface SynthesizeResult {
  audio: Buffer;
  cache: 'memory' | 'supabase' | 'generated';
  provider: TtsProvider | 'cache';
  combo: VoiceCombo;
  spokenText: string;
}

export async function synthesizeVoice(params: {
  text: string;
  voice?: string;
  style?: string;
  fetchImpl?: typeof fetch;
}): Promise<SynthesizeResult> {
  const voice: VoiceCharacterId =
    params.voice === 'arga' || params.voice === 'sena' ? params.voice : 'nadia';
  const style: VoiceStyleId =
    params.style === 'fokus' || params.style === 'malam' ? params.style : 'santai';
  const combo = VOICE_COMBOS[voice][style];
  const spokenText = cleanSpokenText(params.text);
  if (!spokenText) {
    throw new VoiceTtsError('TTS_EMPTY_TEXT', 'Teks suara kosong setelah dibersihkan.', 400);
  }
  const voiceId = resolveVoiceId(voice);
  const model = elevenLabsModel();
  const key = ttsCacheKey({ text: spokenText, voice, style, voiceId, model, combo });

  // 1) Cache selalu dicek pertama, sebelum provider mana pun.
  const mem = memoryGet(key);
  if (mem) return { audio: mem.audio, cache: 'memory', provider: mem.provider, combo, spokenText };

  const stored = await supabaseCacheGet(key);
  if (stored) {
    const provider = await supabaseCacheProvider(key);
    memorySet(key, stored, provider);
    return { audio: stored, cache: 'supabase', provider, combo, spokenText };
  }

  const doFetch = params.fetchImpl ?? fetch;
  const failures: string[] = [];

  // 2) ElevenLabs (utama).
  const elevenKey = getEnv('ELEVENLABS_API_KEY');
  if (elevenKey) {
    try {
      const audio = await generateElevenLabs(doFetch, elevenKey, voiceId, model, spokenText, combo);
      memorySet(key, audio, 'elevenlabs');
      void supabaseCachePut(key, audio, 'elevenlabs');
      return { audio, cache: 'generated', provider: 'elevenlabs', combo, spokenText };
    } catch (err) {
      failures.push(err instanceof Error ? err.message : 'ElevenLabs gagal.');
    }
  }

  // 3) Azure Speech (cadangan saat kuota ElevenLabs habis/gagal).
  if (hasAzureSpeechConfig()) {
    try {
      const audio = await generateAzure(doFetch, spokenText, voice, combo);
      memorySet(key, audio, 'azure');
      void supabaseCachePut(key, audio, 'azure');
      return { audio, cache: 'generated', provider: 'azure', combo, spokenText };
    } catch (err) {
      failures.push(err instanceof Error ? err.message : 'Azure Speech gagal.');
    }
  }

  if (!elevenKey && !hasAzureSpeechConfig()) {
    throw new VoiceTtsError(
      'TTS_NOT_CONFIGURED',
      'Suara hasil generate belum dikonfigurasi di server (ELEVENLABS_API_KEY / AZURE_SPEECH_KEY+AZURE_SPEECH_REGION).',
      503
    );
  }
  throw new VoiceTtsError(
    'TTS_ALL_PROVIDERS_FAILED',
    `Semua provider suara gagal dan kalimat belum ada di cache. ${failures.join(' ')}`.slice(0, 400),
    502
  );
}

async function generateElevenLabs(
  doFetch: typeof fetch, apiKey: string, voiceId: string, model: string,
  spokenText: string, combo: VoiceCombo
): Promise<Buffer> {
  const res = await doFetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128&optimize_streaming_latency=1`,
    {
      method: 'POST',
      headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({
        text: spokenText,
        model_id: model,
        ...(model.includes('flash') || model.includes('turbo') ? { language_code: 'id' } : {}),
        voice_settings: {
          stability: combo.stability,
          similarity_boost: 0.75,
          style: combo.style,
          use_speaker_boost: false,
          speed: Math.max(0.7, Math.min(1.2, combo.rate)),
        },
      }),
    }
  ).catch((err: Error) => {
    throw new VoiceTtsError('TTS_PROVIDER_UNREACHABLE', `ElevenLabs tidak terjangkau: ${err.message}`);
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new VoiceTtsError(
      res.status === 429 ? 'TTS_PROVIDER_QUOTA' : 'TTS_PROVIDER_ERROR',
      `ElevenLabs menolak generate (HTTP ${res.status}). ${detail.slice(0, 140)}`,
      res.status === 429 ? 429 : 502
    );
  }
  const audio = Buffer.from(await res.arrayBuffer());
  if (audio.length === 0) throw new VoiceTtsError('TTS_PROVIDER_EMPTY', 'ElevenLabs mengembalikan audio kosong.');
  return audio;
}

async function generateAzure(
  doFetch: typeof fetch, spokenText: string, voice: VoiceCharacterId, combo: VoiceCombo
): Promise<Buffer> {
  const region = getEnv('AZURE_SPEECH_REGION');
  const res = await doFetch(
    `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': getEnv('AZURE_SPEECH_KEY'),
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'NawakAi',
      },
      body: buildAzureSsml(spokenText, voice, combo),
    }
  ).catch((err: Error) => {
    throw new VoiceTtsError('TTS_AZURE_UNREACHABLE', `Azure Speech tidak terjangkau: ${err.message}`);
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new VoiceTtsError(
      res.status === 429 ? 'TTS_AZURE_QUOTA' : 'TTS_AZURE_ERROR',
      `Azure Speech menolak generate (HTTP ${res.status}). ${detail.slice(0, 140)}`,
      res.status === 429 ? 429 : 502
    );
  }
  const audio = Buffer.from(await res.arrayBuffer());
  if (audio.length === 0) throw new VoiceTtsError('TTS_AZURE_EMPTY', 'Azure Speech mengembalikan audio kosong.');
  return audio;
}

/**
 * 0.13 tahap 2: muat sapaan 9 kombinasi dari cache SAJA (memori /
 * Supabase) ke memori proses. Tidak pernah generate, jadi warmup
 * cold start tidak membakar kuota TTS. Sapaan yang belum ada di
 * cache dilewati jujur dan akan di-generate saat pertama dipakai.
 */
export async function loadCachedVoiceGreetings(): Promise<{ checked: number; loaded: number }> {
  let checked = 0;
  let loaded = 0;
  const model = elevenLabsModel();
  for (const voice of Object.keys(VOICE_COMBOS) as VoiceCharacterId[]) {
    for (const style of Object.keys(VOICE_COMBOS[voice]) as VoiceStyleId[]) {
      checked += 1;
      const combo = VOICE_COMBOS[voice][style];
      const spokenText = cleanSpokenText(combo.greeting);
      const key = ttsCacheKey({
        text: spokenText,
        voice,
        style,
        voiceId: resolveVoiceId(voice),
        model,
        combo,
      });
      if (memoryGet(key)) {
        loaded += 1;
        continue;
      }
      const stored = await supabaseCacheGet(key);
      if (stored) {
        memorySet(key, stored, await supabaseCacheProvider(key));
        loaded += 1;
      }
    }
  }
  return { checked, loaded };
}

let prewarmStarted = false;
/** Generate sapaan 9 kombinasi sekali per proses agar sapaan pertama instan dari cache. */
export function prewarmVoiceGreetings(): void {
  if (prewarmStarted || (!hasElevenLabsConfig() && !hasAzureSpeechConfig())) return;
  prewarmStarted = true;
  void (async () => {
    for (const voice of Object.keys(VOICE_COMBOS) as VoiceCharacterId[]) {
      for (const style of Object.keys(VOICE_COMBOS[voice]) as VoiceStyleId[]) {
        try {
          await synthesizeVoice({ text: VOICE_COMBOS[voice][style].greeting, voice, style });
        } catch {
          // Prewarm gagal (kuota/auth) tidak boleh mengganggu request utama.
          return;
        }
      }
    }
  })();
}
