import type { VoicePersonaId, VoicePresetId } from '../types/nawakai';

/**
 * Karakter suara NawakVoice mengikuti Panduan Karakter Suara:
 * 3 suara (Nadia/Arga/Sena) x 3 gaya (Nawak Santai/Fokus/Malam).
 * Nilai tempo/pitch/volume + sapaan sama dengan matriks panduan;
 * server memakai nilai yang sama untuk generate suara.
 */
export interface VoiceComboClient {
  rate: number;
  pitch: number;
  volume: number;
  greeting: string;
}

export const VOICE_COMBOS_CLIENT: Record<VoicePresetId, Record<VoicePersonaId, VoiceComboClient>> = {
  nadia: {
    santai: { rate: 0.98, pitch: 1.02, volume: 0.95, greeting: 'Eh hai... gimana harimu sejauh ini? Ada hal yang lagi pengin kamu beresin atau cerita dulu aja?' },
    fokus: { rate: 1.02, pitch: 1.0, volume: 0.98, greeting: 'Sip, aku siap. Mau fokus beresin apa dulu nih?' },
    malam: { rate: 0.88, pitch: 0.98, volume: 0.82, greeting: 'Halo... masih belum tidur ya? Nggak apa-apa, pelan-pelan aja malam ini.' },
  },
  arga: {
    santai: { rate: 0.97, pitch: 0.96, volume: 0.94, greeting: 'Santai aja, lagi luang nih? Mau bahas apa kita sekarang?' },
    fokus: { rate: 1.0, pitch: 0.95, volume: 0.98, greeting: 'Siap. Sebutkan saja target utamanya, kita susun cepat.' },
    malam: { rate: 0.86, pitch: 0.93, volume: 0.8, greeting: 'Malam... rileks sebentar. Kamu nggak harus terus mikir keras di jam segini.' },
  },
  sena: {
    santai: { rate: 0.94, pitch: 0.99, volume: 0.9, greeting: 'Hai... senang dengar suaramu. Ada yang lagi kepikiran hari ini?' },
    fokus: { rate: 0.98, pitch: 0.98, volume: 0.94, greeting: 'Kita mulai pelan tapi pasti ya... fokus ke satu hal dulu.' },
    malam: { rate: 0.82, pitch: 0.97, volume: 0.78, greeting: 'Sudah malam... nggak perlu terburu-buru. Aku di sini kalau kamu mau cerita pelan-pelan.' },
  },
};

export function voiceCombo(voice?: VoicePresetId, style?: VoicePersonaId): VoiceComboClient {
  return VOICE_COMBOS_CLIENT[voice ?? 'nadia']?.[style ?? 'santai'] ?? VOICE_COMBOS_CLIENT.nadia.santai;
}

/** Kunci cache audio di perangkat: teks ternormalisasi + suara + gaya. */
export function voiceAudioCacheKey(text: string, voice: string, style: string): string {
  const normalized = text.toLowerCase().replace(/\s+/g, ' ').trim();
  let hash = 5381;
  const material = `${normalized}|${voice}|${style}`;
  for (let i = 0; i < material.length; i += 1) {
    hash = ((hash << 5) + hash + material.charCodeAt(i)) >>> 0;
  }
  return `tts-${hash.toString(16)}-${normalized.length}`;
}

const DB_NAME = 'nawakai-voice-cache';
const STORE = 'audio';
const MAX_ENTRIES = 160;

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedVoiceAudio(key: string): Promise<Blob | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function putCachedVoiceAudio(key: string, blob: Blob): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    store.put(blob, key);
    const countReq = store.count();
    countReq.onsuccess = () => {
      if (countReq.result > MAX_ENTRIES) {
        const keysReq = store.getAllKeys();
        keysReq.onsuccess = () => {
          const excess = keysReq.result.slice(0, keysReq.result.length - MAX_ENTRIES);
          excess.forEach((k) => store.delete(k));
        };
      }
    };
  } catch {
    // Cache perangkat gagal tidak boleh menggagalkan suara.
  }
}
