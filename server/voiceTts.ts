import crypto from 'node:crypto';
import { getEnv, serverConfig } from './config.ts';

/**
 * Suara hasil generate NawakVoice (ElevenLabs) + cache per kalimat.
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
    santai: { rate: 0.98, pitch: 1.02, volume: 0.95, stability: 0.45, style: 0.35, greeting: 'Eh hai... gimana harimu sejauh ini? Ada hal yang lagi pengin kamu beresin atau cerita dulu aja?' },
    fokus: { rate: 1.02, pitch: 1.0, volume: 0.98, stability: 0.6, style: 0.2, greeting: 'Sip, aku siap. Mau fokus beresin apa dulu nih?' },
    malam: { rate: 0.88, pitch: 0.98, volume: 0.82, stability: 0.7, style: 0.15, greeting: 'Halo... masih belum tidur ya? Nggak apa-apa, pelan-pelan aja malam ini.' },
  },
  arga: {
    santai: { rate: 0.97, pitch: 0.96, volume: 0.94, stability: 0.55, style: 0.25, greeting: 'Santai aja, lagi luang nih? Mau bahas apa kita sekarang?' },
    fokus: { rate: 1.0, pitch: 0.95, volume: 0.98, stability: 0.7, style: 0.1, greeting: 'Siap. Sebutkan saja target utamanya, kita susun cepat.' },
    malam: { rate: 0.86, pitch: 0.93, volume: 0.8, stability: 0.75, style: 0.1, greeting: 'Malam... rileks sebentar. Kamu nggak harus terus mikir keras di jam segini.' },
  },
  sena: {
    santai: { rate: 0.94, pitch: 0.99, volume: 0.9, stability: 0.6, style: 0.2, greeting: 'Hai... senang dengar suaramu. Ada yang lagi kepikiran hari ini?' },
    fokus: { rate: 0.98, pitch: 0.98, volume: 0.94, stability: 0.7, style: 0.1, greeting: 'Kita mulai pelan tapi pasti ya... fokus ke satu hal dulu.' },
    malam: { rate: 0.82, pitch: 0.97, volume: 0.78, stability: 0.8, style: 0.05, greeting: 'Sudah malam... nggak perlu terburu-buru. Aku di sini kalau kamu mau cerita pelan-pelan.' },
  },
};

/**
 * Voice ID bawaan: suara premade ElevenLabs (perempuan hangat / laki-laki
 * bulat / perempuan muda lembut) yang membaca Bahasa Indonesia lewat model
 * multilingual/flash. Untuk suara native Indonesia dari Voice Library
 * (mis. Putri Maharani, Andi, Bian), isi env ELEVENLABS_VOICE_NADIA /
 * _ARGA / _SENA dengan voice ID pilihan dari akun ElevenLabs.
 */
const DEFAULT_VOICE_IDS: Record<VoiceCharacterId, string> = {
  nadia: '21m00Tcm4TlvDq8ikWAM',
  arga: 'ErXwobaYiN019PkySvjV',
  sena: 'MF3mGyEYCl7XYWbV9V6O',
};

export function resolveVoiceId(voice: VoiceCharacterId): string {
  return getEnv(`ELEVENLABS_VOICE_${voice.toUpperCase()}`, DEFAULT_VOICE_IDS[voice]);
}

export function elevenLabsModel(): string {
  return getEnv('ELEVENLABS_MODEL', 'eleven_flash_v2_5');
}

export function hasElevenLabsConfig(): boolean {
  return Boolean(getEnv('ELEVENLABS_API_KEY'));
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
const memoryCache = new Map<string, Buffer>();

function memoryGet(key: string): Buffer | null {
  const hit = memoryCache.get(key);
  if (!hit) return null;
  memoryCache.delete(key);
  memoryCache.set(key, hit);
  return hit;
}

function memorySet(key: string, buf: Buffer): void {
  if (memoryCache.has(key)) memoryCache.delete(key);
  while (memoryCache.size >= MAX_MEMORY_CACHE) {
    const oldest = memoryCache.keys().next().value;
    if (!oldest) break;
    memoryCache.delete(oldest);
  }
  memoryCache.set(key, buf);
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

async function supabaseCachePut(key: string, buf: Buffer): Promise<void> {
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

  const mem = memoryGet(key);
  if (mem) return { audio: mem, cache: 'memory', combo, spokenText };

  const stored = await supabaseCacheGet(key);
  if (stored) {
    memorySet(key, stored);
    return { audio: stored, cache: 'supabase', combo, spokenText };
  }

  const apiKey = getEnv('ELEVENLABS_API_KEY');
  if (!apiKey) {
    throw new VoiceTtsError(
      'TTS_NOT_CONFIGURED',
      'Suara hasil generate belum dikonfigurasi di server (ELEVENLABS_API_KEY).',
      503
    );
  }

  const doFetch = params.fetchImpl ?? fetch;
  const res = await doFetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: spokenText,
        model_id: model,
        language_code: 'id',
        voice_settings: {
          stability: combo.stability,
          similarity_boost: 0.75,
          style: combo.style,
          use_speaker_boost: true,
          speed: Math.max(0.7, Math.min(1.2, combo.rate)),
        },
      }),
    }
  ).catch((err: Error) => {
    throw new VoiceTtsError('TTS_PROVIDER_UNREACHABLE', `Provider suara tidak terjangkau: ${err.message}`);
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new VoiceTtsError(
      res.status === 401 ? 'TTS_PROVIDER_AUTH' : res.status === 429 ? 'TTS_PROVIDER_QUOTA' : 'TTS_PROVIDER_ERROR',
      `Provider suara menolak generate (HTTP ${res.status}). ${detail.slice(0, 180)}`,
      res.status === 429 ? 429 : 502
    );
  }

  const audio = Buffer.from(await res.arrayBuffer());
  if (audio.length === 0) {
    throw new VoiceTtsError('TTS_PROVIDER_EMPTY', 'Provider suara mengembalikan audio kosong.');
  }
  memorySet(key, audio);
  void supabaseCachePut(key, audio);
  return { audio, cache: 'generated', combo, spokenText };
}

let prewarmStarted = false;
/** Generate sapaan 9 kombinasi sekali per proses agar sapaan pertama instan dari cache. */
export function prewarmVoiceGreetings(): void {
  if (prewarmStarted || !hasElevenLabsConfig()) return;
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
