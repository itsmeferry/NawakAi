// Usulan aksi Hub fase 3a: satu aksi allowlist create_event.
// Ekstraksi deterministik dari pesan user terakhir; master tidak
// mengeksekusi apa pun. Aplikasi pemanggil menampilkan preview,
// meminta persetujuan pengguna, lalu mengeksekusi lokal dengan
// JWT + RLS miliknya. Tanggal/jam ambigu tidak dikarang: tanpa
// usulan, jawaban meminta klarifikasi.

import crypto from 'node:crypto';

export const HUB_ACTION_TYPES = ['create_event'] as const;
export type HubActionType = (typeof HUB_ACTION_TYPES)[number];
export const HUB_ACTION_EXPIRES_SEC = 15 * 60;

export interface HubProposedAction {
  version: 1;
  action_id: string;
  type: HubActionType;
  summary: string;
  params: {
    title: string;
    event_date: string;
    event_time: string;
    location: string;
    description: string;
  };
  risk: 'low';
  requires_approval: true;
  expires_at: string;
}

export interface HubActionExtraction {
  actions: HubProposedAction[];
  /** Diisi bila niat agenda eksplisit tetapi detailnya ambigu. */
  clarification?: string;
}

/** Hanya tipe allowlist yang dikenal; tipe lain dibuang diam-diam. */
export function sanitizeAllowedActions(raw: unknown): HubActionType[] {
  if (!Array.isArray(raw)) return [];
  const out: HubActionType[] = [];
  for (const item of raw.slice(0, 10)) {
    if (item === 'create_event' && !out.includes(item)) out.push(item);
  }
  return out;
}

const MONTHS: Record<string, number> = {
  januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6,
  juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12,
};
const MONTH_NAMES = [
  '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
  'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
// 0=Minggu .. 6=Sabtu (konvensi Date UTC).
const WEEKDAYS: Record<string, number> = {
  minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6,
};

interface Ymd { y: number; m: number; d: number }

function jakartaYmd(nowMs: number): Ymd {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(nowMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get('year'), m: get('month'), d: get('day') };
}

function addDays(base: Ymd, days: number): Ymd {
  const dt = new Date(Date.UTC(base.y, base.m - 1, base.d + days));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

function weekdayOf(ymd: Ymd): number {
  return new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d)).getUTCDay();
}

function isValidYmd(ymd: Ymd): boolean {
  const dt = new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d));
  return dt.getUTCFullYear() === ymd.y && dt.getUTCMonth() + 1 === ymd.m && dt.getUTCDate() === ymd.d;
}

function fmtYmd(ymd: Ymd): string {
  return `${ymd.y}-${String(ymd.m).padStart(2, '0')}-${String(ymd.d).padStart(2, '0')}`;
}

function fmtLong(ymd: Ymd): string {
  return `${ymd.d} ${MONTH_NAMES[ymd.m]} ${ymd.y}`;
}

const INTENT_RE =
  /\b(jadwalkan|jadwalin|buat(?:kan)?|tambah(?:kan)?|catat(?:kan)?|masuk(?:kan)?|simpan(?:kan)?)\b[^.\n]{0,40}\b(agenda|acara|kegiatan|jadwal)\b|\b(agenda|acara|kegiatan)\s+baru\b|\bjadwalkan\b/i;

interface ParsedDate { ymd: Ymd; matched: string }
interface ParsedTime { hh: number; mm: number; matched: string }

function parseDate(text: string, today: Ymd): ParsedDate | null {
  const lower = text.toLowerCase();
  // Eksplisit: 5 Januari 2027 / 5 Januari (tahun berjalan, atau
  // tahun depan bila sudah lewat jauh? Tidak: tanpa tahun hanya
  // diterima bila masih di masa depan tahun ini).
  let m = /\b(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)(?:\s+(\d{4}))?\b/.exec(lower);
  if (m) {
    const ymd = { y: m[3] ? Number(m[3]) : today.y, m: MONTHS[m[2]], d: Number(m[1]) };
    return isValidYmd(ymd) ? { ymd, matched: m[0] } : null;
  }
  m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(lower);
  if (m) {
    const ymd = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
    return isValidYmd(ymd) ? { ymd, matched: m[0] } : null;
  }
  m = /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/.exec(lower);
  if (m) {
    const ymd = { y: Number(m[3]), m: Number(m[2]), d: Number(m[1]) };
    return isValidYmd(ymd) ? { ymd, matched: m[0] } : null;
  }
  m = /\b(hari ini|besok|lusa)\b/.exec(lower);
  if (m) {
    const offset = m[1] === 'hari ini' ? 0 : m[1] === 'besok' ? 1 : 2;
    return { ymd: addDays(today, offset), matched: m[0] };
  }
  // Hari bernama: "Senin depan", "hari Minggu depan", "Jumat ini",
  // "Minggu depan" (hari Minggu berikutnya; bila hari ini Minggu,
  // minggu depannya).
  m = /\b(?:hari\s+)?(senin|selasa|rabu|kamis|jumat|sabtu|minggu)\s+(depan|ini)\b/.exec(lower);
  if (m) {
    const target = WEEKDAYS[m[1]];
    let delta = (target - weekdayOf(today) + 7) % 7;
    if (m[2] === 'depan' && delta === 0) delta = 7;
    return { ymd: addDays(today, delta), matched: m[0] };
  }
  return null;
}

function parseTime(text: string): ParsedTime | null {
  const lower = text.toLowerCase();
  let m = /\b(?:jam|pukul)\s*(\d{1,2})[.:](\d{2})\b/.exec(lower);
  if (m) {
    const hh = Number(m[1]); const mm = Number(m[2]);
    return hh <= 23 && mm <= 59 ? { hh, mm, matched: m[0] } : null;
  }
  m = /\b(?:jam|pukul)\s*(\d{1,2})(?:\s*(pagi|siang|sore|malam))?\b/.exec(lower);
  if (m) {
    let hh = Number(m[1]);
    const period = m[2];
    if (!period && hh < 12) return null; // "jam 7" ambigu pagi/malam
    if (period === 'siang' && hh < 12) hh += 12;
    if (period === 'sore' && hh < 12) hh += 12;
    if (period === 'malam' && hh < 12) hh += 12;
    if (period === 'pagi' && hh === 12) hh = 0;
    return hh <= 23 ? { hh, mm: 0, matched: m[0] } : null;
  }
  return null;
}

function cleanTitle(text: string, removals: string[]): string {
  let title = ` ${text} `;
  for (const r of removals) {
    if (r) title = title.replace(new RegExp(r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  }
  title = title
    .replace(/\b(jadwalkan|jadwalin|buat(?:kan)?|tambah(?:kan)?|catat(?:kan)?|masuk(?:kan)?|simpan(?:kan)?)\b/gi, ' ')
    .replace(/\b(agenda|acara|kegiatan|jadwal)(\s+baru)?\b/gi, ' ')
    .replace(/\b(tanggal|pada|untuk|di|ke|wib|wita|wit)\b\s*$/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '')
    .trim();
  if (title.length > 120) title = title.slice(0, 120).trim();
  return title ? title[0].toUpperCase() + title.slice(1) : '';
}

/**
 * Ekstrak usulan create_event dari pesan user. Tanpa allowed_actions
 * create_event hasilnya selalu kosong (perilaku lama). Tipe aksi
 * lain (approve massal, hapus warga, dsb.) tidak pernah dihasilkan,
 * apa pun isi prompt-nya.
 */
export function extractHubProposedActions(params: {
  prompt: string;
  allowedActions: HubActionType[];
  nowMs: number;
}): HubActionExtraction {
  if (!params.allowedActions.includes('create_event')) return { actions: [] };
  const prompt = String(params.prompt ?? '').trim();
  if (!INTENT_RE.test(prompt)) return { actions: [] };

  const today = jakartaYmd(params.nowMs);
  const date = parseDate(prompt, today);
  const time = parseTime(prompt);

  // Lokasi: "di ..." di ekor kalimat, setelah tanggal/jam dibuang.
  let working = prompt;
  if (date) working = working.replace(new RegExp(date.matched.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  if (time) working = working.replace(new RegExp(time.matched.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  let location = '';
  const locMatch = /\bdi\s+([^.,;\n]{2,80})$/i.exec(working.trim());
  if (locMatch) {
    location = locMatch[1].replace(/\s+(wib|wita|wit)$/i, '').trim();
    working = working.slice(0, locMatch.index);
  }
  const title = cleanTitle(working, []);

  const missing: string[] = [];
  if (!title) missing.push('judul agenda');
  if (!date) missing.push('tanggal yang jelas (mis. "5 Januari 2027" atau "Minggu depan")');
  if (!time) missing.push('jam yang jelas (mis. "jam 07.00" atau "jam 7 malam")');
  if (missing.length > 0 || !date || !time) {
    return {
      actions: [],
      clarification: `Usulan agenda belum dibuat karena ${missing.join(' dan ')} belum jelas. Sebutkan ${missing.join(' dan ')} agar agenda bisa diusulkan untuk persetujuan.`,
    };
  }

  // Tanggal lampau / terlalu jauh tidak diusulkan.
  const eventMs = Date.UTC(date.ymd.y, date.ymd.m - 1, date.ymd.d, time.hh - 7, time.mm);
  if (eventMs < params.nowMs - 60_000) {
    return {
      actions: [],
      clarification: `Usulan agenda belum dibuat karena tanggal ${fmtLong(date.ymd)} pukul ${String(time.hh).padStart(2, '0')}.${String(time.mm).padStart(2, '0')} WIB sudah lewat. Sebutkan tanggal dan jam yang akan datang.`,
    };
  }
  if (eventMs > params.nowMs + 2 * 365 * 24 * 60 * 60 * 1000) {
    return {
      actions: [],
      clarification: `Usulan agenda belum dibuat karena tanggal ${fmtLong(date.ymd)} terlalu jauh (lebih dari 2 tahun). Periksa kembali tanggalnya.`,
    };
  }

  const eventTime = `${String(time.hh).padStart(2, '0')}:${String(time.mm).padStart(2, '0')}`;
  const summary = `${title} — ${fmtLong(date.ymd)} pukul ${eventTime.replace(':', '.')} WIB${location ? ` di ${location}` : ''}`;
  return {
    actions: [
      {
        version: 1,
        action_id: crypto.randomUUID(),
        type: 'create_event',
        summary,
        params: {
          title,
          event_date: fmtYmd(date.ymd),
          event_time: eventTime,
          location,
          description: '',
        },
        risk: 'low',
        requires_approval: true,
        expires_at: new Date(params.nowMs + HUB_ACTION_EXPIRES_SEC * 1000).toISOString(),
      },
    ],
  };
}
