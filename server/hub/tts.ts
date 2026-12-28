// Fase 4: sapaan suara hub (greetings dinamis WargaKITA).
// Endpoint sengaja KHUSUS greeting terstruktur, bukan TTS teks bebas:
// master menyusun teks sapaan deterministik dari jam/nama/tenant/konteks
// sehingga teks dan audio selalu cocok, permukaan penyalahgunaan kecil,
// dan cache teks+suara existing (voiceTts) membuat sapaan yang sama
// tidak pernah di-generate dua kali. Nama/isi sapaan tidak disimpan
// master selain hash cache audio yang sudah ada di pipeline TTS.

import crypto from 'node:crypto';
import { HubError } from './schemas.ts';
import {
  cleanSpokenText,
  getCachedVoice,
  synthesizeVoice,
  VoiceTtsError,
  type VoiceCharacterId,
  type VoiceStyleId,
} from '../voiceTts.ts';

export const HUB_TTS_VOICES = ['nadia', 'arga', 'sena'] as const;
export const HUB_GREETING_CONTEXTS = ['umum', 'agenda', 'kas', 'warga'] as const;
export const HUB_GREETING_PERIODS = ['pagi', 'siang', 'sore', 'malam'] as const;
export const HUB_GREETING_MAX_TEXT = 240;

export type HubGreetingContext = (typeof HUB_GREETING_CONTEXTS)[number];
export type HubGreetingPeriod = (typeof HUB_GREETING_PERIODS)[number];

export interface HubTtsRequest {
  app_id: string;
  tenant_id: string;
  user: { id: string; role?: string };
  voice: VoiceCharacterId;
  greeting: {
    period?: HubGreetingPeriod;
    display_name?: string;
    tenant_label?: string;
    context: HubGreetingContext;
  };
}

export interface HubTtsResult {
  audio: Buffer;
  cache: 'memory' | 'supabase' | 'generated';
  provider: string;
  spokenText: string;
  voice: VoiceCharacterId;
  style: VoiceStyleId;
  textHash: string;
}

export type HubTtsRunner = (params: {
  request: HubTtsRequest;
  text: string;
  style: VoiceStyleId;
  userHash: string;
}) => Promise<HubTtsResult>;

function fail(message: string): never {
  throw new HubError(422, 'VALIDATION_ERROR', message);
}

function shortLabel(raw: unknown, field: string, max: number): string | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw !== 'string') fail(`${field} harus teks pendek.`);
  const value = raw.replace(/\s+/g, ' ').trim();
  if (!value) return undefined;
  if (value.length > max) fail(`${field} maksimal ${max} karakter.`);
  // Nama/label tenant saja: huruf, angka pendek (RT 17), spasi, titik,
  // apostrof, hubung. URL, nomor panjang, dan simbol lain ditolak agar
  // greeting tidak jadi saluran teks bebas.
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .'-]*$/u.test(value)) {
    fail(`${field} hanya boleh huruf, angka, spasi, titik, apostrof, atau tanda hubung.`);
  }
  if (/\d{5,}/.test(value)) fail(`${field} tidak boleh memuat nomor panjang.`);
  return value;
}

export function parseHubTtsRequest(parsed: unknown): HubTtsRequest {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    fail('Body harus objek JSON.');
  }
  const body = parsed as Record<string, unknown>;
  const appId = typeof body.app_id === 'string' ? body.app_id.trim() : '';
  const tenantId = typeof body.tenant_id === 'string' ? body.tenant_id.trim() : '';
  if (!appId || !tenantId) fail('app_id dan tenant_id wajib ada.');
  const user = (body.user ?? {}) as Record<string, unknown>;
  const userId = typeof user.id === 'string' ? user.id.trim() : '';
  if (!userId || userId.length > 128) fail('user.id wajib ada (maksimal 128 karakter).');
  if (body.text !== undefined) {
    fail('TTS hub fase 4 khusus greeting terstruktur; field text bebas belum dibuka.');
  }
  const voice = body.voice;
  if (voice !== 'nadia' && voice !== 'arga' && voice !== 'sena') {
    fail('voice wajib salah satu: nadia, arga, sena.');
  }
  const greeting = (body.greeting ?? {}) as Record<string, unknown>;
  if (!greeting || typeof greeting !== 'object' || Array.isArray(greeting)) {
    fail('greeting wajib objek.');
  }
  const period = greeting.period;
  if (
    period !== undefined &&
    period !== 'pagi' &&
    period !== 'siang' &&
    period !== 'sore' &&
    period !== 'malam'
  ) {
    fail('greeting.period wajib salah satu: pagi, siang, sore, malam.');
  }
  const context = greeting.context ?? 'umum';
  if (
    context !== 'umum' &&
    context !== 'agenda' &&
    context !== 'kas' &&
    context !== 'warga'
  ) {
    fail('greeting.context wajib salah satu: umum, agenda, kas, warga.');
  }
  return {
    app_id: appId,
    tenant_id: tenantId,
    user: {
      id: userId,
      ...(typeof user.role === 'string' && user.role.trim()
        ? { role: user.role.trim().slice(0, 40) }
        : {}),
    },
    voice,
    greeting: {
      ...(period ? { period } : {}),
      display_name: shortLabel(greeting.display_name, 'greeting.display_name', 40),
      tenant_label: shortLabel(greeting.tenant_label, 'greeting.tenant_label', 30),
      context,
    },
  };
}

export function greetingPeriodAt(nowMs: number, timezone = 'Asia/Jakarta'): HubGreetingPeriod {
  let hour: number;
  try {
    hour = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: timezone,
        hour: '2-digit',
        hourCycle: 'h23',
      }).format(new Date(nowMs))
    );
  } catch {
    hour = new Date(nowMs).getUTCHours();
  }
  if (hour >= 4 && hour < 11) return 'pagi';
  if (hour >= 11 && hour < 15) return 'siang';
  if (hour >= 15 && hour < 19) return 'sore';
  return 'malam';
}

const CONTEXT_LINES: Record<HubGreetingContext, string> = {
  umum: 'Ada yang bisa kubantu hari ini?',
  agenda: 'Mau cek agenda warga atau buat agenda baru?',
  kas: 'Mau cek kas atau catat transaksi baru?',
  warga: 'Mau cari data warga atau kelola keluarga baru?',
};

export function buildHubGreetingText(
  request: HubTtsRequest,
  nowMs: number,
  timezone = 'Asia/Jakarta'
): { text: string; period: HubGreetingPeriod; style: VoiceStyleId } {
  const period = request.greeting.period ?? greetingPeriodAt(nowMs, timezone);
  const name = request.greeting.display_name;
  const tenant = request.greeting.tenant_label;
  const parts = [
    `Selamat ${period}${name ? `, ${name}` : ''}.`,
    tenant ? `Selamat datang di WargaKITA ${tenant}.` : 'Selamat datang di WargaKITA.',
    CONTEXT_LINES[request.greeting.context],
  ];
  const text = cleanSpokenText(parts.join(' '));
  if (!text || text.length > HUB_GREETING_MAX_TEXT) {
    fail('Teks sapaan hasil susunan tidak valid.');
  }
  // Gaya mengikuti jam: malam lebih pelan, selain itu santai. Satu
  // suara penuh per greeting; rotasi Nadia/Arga/Sena diingat klien.
  return { text, period, style: period === 'malam' ? 'malam' : 'santai' };
}

export function hubGreetingTextHash(text: string, voice: string, style: string): string {
  return crypto
    .createHash('sha256')
    .update(`${voice}|${style}|${text.toLowerCase().replace(/\s+/g, ' ').trim()}`)
    .digest('hex')
    .slice(0, 32);
}

/** Runner produksi: cache existing dulu, ElevenLabs hanya saat miss. */
export const runHubTts: HubTtsRunner = async ({ request, text, style }) => {
  try {
    const result = await synthesizeVoice({ text, voice: request.voice, style });
    return {
      audio: result.audio,
      cache: result.cache,
      provider: result.provider,
      spokenText: result.spokenText,
      voice: request.voice,
      style,
      textHash: hubGreetingTextHash(result.spokenText, request.voice, style),
    };
  } catch (err) {
    if (err instanceof VoiceTtsError) {
      throw new HubError(
        err.status === 503 ? 501 : 502,
        err.status === 503 ? 'FEATURE_NOT_ENABLED' : 'PROVIDER_UNAVAILABLE',
        'Suara sapaan belum bisa dibuat; pakai sapaan statis di aplikasi.'
      );
    }
    throw err;
  }
};

/** Cek cache tanpa generate, agar cache hit bisa charge 0. */
export async function peekHubTtsCache(params: {
  request: HubTtsRequest;
  text: string;
  style: VoiceStyleId;
}): Promise<HubTtsResult | null> {
  const hit = await getCachedVoice({
    text: params.text,
    voice: params.request.voice,
    style: params.style,
  });
  if (!hit) return null;
  return {
    audio: hit.audio,
    cache: hit.cache,
    provider: hit.provider,
    spokenText: hit.spokenText,
    voice: params.request.voice,
    style: params.style,
    textHash: hubGreetingTextHash(hit.spokenText, params.request.voice, params.style),
  };
}
