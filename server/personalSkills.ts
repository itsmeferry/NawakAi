// P3 NawakSkill pribadi: skill buatan pengguna terdaftar.
// Pagar: opt-in eksplisit, tamu/hub tidak pernah, terlihat/diedit/
// dihapus pemilik, @mention hanya di Ngobrol, data sensitif ditolak
// (bukan sekadar diredaksi diam-diam), handle bawaan tidak ditimpa.
import crypto from 'node:crypto';
import { serverConfig } from './config.ts';
import { listSkills } from './skillRegistry.ts';

export interface PersonalSkill {
  id: string;
  handle: string;
  name: string;
  description: string;
  category: string;
  instruction: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface PersonalSkillInput {
  handle?: unknown; name?: unknown; description?: unknown;
  category?: unknown; instruction?: unknown; promptInstruction?: unknown;
  enabled?: unknown;
}
type Result<T> = { ok: true; value: T; storage: 'supabase' | 'memory' } |
  { ok: false; status: number; error: string; message: string; storage: 'supabase' | 'memory' };

const MAX_PER_USER = 50;
const CATEGORIES = new Set([
  'Writing & Communication','Documents & PDF','Research & Learning',
  'Image & Creativity','Productivity','Coding & Development',
  'Data & Analysis','Voice & Accessibility',
]);
const RESERVED = new Set([
  ...listSkills().flatMap((s) => [s.id.toLowerCase(), ...(s.mention ? [s.mention.toLowerCase()] : [])]),
  'berpikir','buatvideo','buatpdf','ringkasdokumen','nawakai','admin','system','hub',
]);
const SENSITIVE_RE = /(password|kata\s*sandi|\bpin\b|\botp\b|kode\s*verifikasi|\bnik\b|nomor\s*induk|api[_\s-]?key|access[_\s-]?token|refresh[_\s-]?token|secret|private[_\s-]?key|recovery\s*phrase|seed\s*phrase|nomor\s*(rekening|kartu)|ghp_[A-Za-z0-9]{12,}|github_pat_|AIza[0-9A-Za-z_-]{12,}|sk-[A-Za-z0-9]{16,}|\b\d{16}\b|\b\d{12,}\b)/i;

const consentMemory = new Map<string, boolean>();
const skillsMemory = new Map<string, PersonalSkill[]>();

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}
function cleanInstruction(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, 2000) : '';
}
export function validatePersonalSkill(input: PersonalSkillInput):
  | { ok: true; value: Omit<PersonalSkill, 'id' | 'createdAt' | 'updatedAt'> }
  | { ok: false; error: string; message: string } {
  const handle = clean(input.handle, 40).replace(/^@+/, '').toLowerCase();
  const name = clean(input.name, 80);
  const description = clean(input.description, 240) || `Skill pribadi ${name}.`;
  const category = clean(input.category, 60) || 'Productivity';
  const instruction = cleanInstruction(input.instruction ?? input.promptInstruction);
  if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(handle)) {
    return { ok: false, error: 'INVALID_HANDLE', message: 'Handle @mention wajib 2-40 huruf/angka, tanda - atau _.' };
  }
  if (RESERVED.has(handle)) {
    return { ok: false, error: 'HANDLE_RESERVED', message: 'Handle itu milik skill bawaan NawakAi.' };
  }
  if (!name || !instruction) {
    return { ok: false, error: 'INVALID_SKILL', message: 'Nama dan instruksi skill wajib diisi.' };
  }
  if (!CATEGORIES.has(category)) {
    return { ok: false, error: 'INVALID_CATEGORY', message: 'Kategori skill tidak dikenal.' };
  }
  if (SENSITIVE_RE.test(`${name} ${description} ${instruction}`)) {
    return { ok: false, error: 'SENSITIVE_CONTENT', message: 'Skill pribadi tidak boleh berisi password, PIN, OTP, NIK, token, atau rahasia lain.' };
  }
  return { ok: true, value: {
    handle, name, description, category, instruction,
    enabled: input.enabled !== false,
  } };
}

async function supabaseRest<T>(path: string, init: RequestInit): Promise<T | null> {
  if (!serverConfig.supabaseEnabled) return null;
  try {
    const res = await fetch(`${serverConfig.supabaseUrl}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json', ...(init.headers ?? {}),
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text ? JSON.parse(text) as T : [] as T;
  } catch { return null; }
}
type Row = { id: string; user_id: string; handle: string; name: string; description: string;
  category: string; instruction: string; enabled: boolean; created_at: string; updated_at: string };
const rowToSkill = (r: Row): PersonalSkill => ({
  id: r.id, handle: r.handle, name: r.name, description: r.description,
  category: r.category, instruction: r.instruction, enabled: r.enabled,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const skillRow = (userId: string, s: PersonalSkill) => ({
  id: s.id, user_id: userId, handle: s.handle, name: s.name,
  description: s.description, category: s.category, instruction: s.instruction,
  enabled: s.enabled, created_at: s.createdAt, updated_at: s.updatedAt,
});

export async function getPersonalSkillConsent(userId: string) {
  const rows = await supabaseRest<Array<{ enabled: boolean }>>(
    `personal_skill_consent?user_id=eq.${encodeURIComponent(userId)}&select=enabled`, { method: 'GET' });
  if (rows) return { enabled: rows[0]?.enabled === true, storage: 'supabase' as const };
  return { enabled: consentMemory.get(userId) === true, storage: 'memory' as const };
}
export async function setPersonalSkillConsent(userId: string, enabled: boolean) {
  const rows = await supabaseRest<Array<{ enabled: boolean }>>('personal_skill_consent', {
    method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({ user_id: userId, enabled, updated_at: new Date().toISOString() }),
  });
  if (rows) return { enabled, storage: 'supabase' as const };
  consentMemory.set(userId, enabled);
  return { enabled, storage: 'memory' as const };
}

export async function listPersonalSkills(userId: string) {
  const consent = await getPersonalSkillConsent(userId);
  const rows = await supabaseRest<Row[]>(
    `personal_skills?user_id=eq.${encodeURIComponent(userId)}&order=updated_at.desc&limit=${MAX_PER_USER}`,
    { method: 'GET' });
  if (rows) return { enabled: consent.enabled, items: rows.map(rowToSkill), storage: 'supabase' as const };
  return { enabled: consent.enabled, items: [...(skillsMemory.get(userId) ?? [])], storage: 'memory' as const };
}

async function requireConsent(userId: string): Promise<Result<true> | null> {
  const consent = await getPersonalSkillConsent(userId);
  if (consent.enabled) return null;
  return { ok: false, status: 403, error: 'CONSENT_OFF',
    message: 'Aktifkan NawakSkill pribadi dulu (opt-in) sebelum menyimpan atau memakai skill.',
    storage: consent.storage };
}

export async function createPersonalSkill(userId: string, input: PersonalSkillInput): Promise<Result<PersonalSkill>> {
  const denied = await requireConsent(userId); if (denied) return denied;
  const valid = validatePersonalSkill(input);
  if (!valid.ok) return { ...valid, status: 400, storage: 'memory' };
  const current = await listPersonalSkills(userId);
  if (current.items.length >= MAX_PER_USER) return { ok: false, status: 400, error: 'LIMIT_REACHED', message: `Maksimal ${MAX_PER_USER} skill pribadi.`, storage: current.storage };
  if (current.items.some((s) => s.handle === valid.value.handle)) return { ok: false, status: 409, error: 'HANDLE_EXISTS', message: 'Handle itu sudah dipakai skill pribadimu.', storage: current.storage };
  const now = new Date().toISOString();
  const skill: PersonalSkill = { id: `personal-skill-${crypto.randomUUID()}`, ...valid.value, createdAt: now, updatedAt: now };
  const rows = await supabaseRest<Row[]>('personal_skills', {
    method: 'POST', headers: { Prefer: 'return=representation' },
    body: JSON.stringify(skillRow(userId, skill)),
  });
  if (rows?.length) return { ok: true, value: rowToSkill(rows[0]), storage: 'supabase' };
  skillsMemory.set(userId, [skill, ...(skillsMemory.get(userId) ?? [])]);
  return { ok: true, value: skill, storage: 'memory' };
}

export async function updatePersonalSkill(userId: string, id: string, input: PersonalSkillInput): Promise<Result<PersonalSkill>> {
  const denied = await requireConsent(userId); if (denied) return denied;
  const current = await listPersonalSkills(userId);
  const existing = current.items.find((s) => s.id === id);
  if (!existing) return { ok: false, status: 404, error: 'SKILL_NOT_FOUND', message: 'Skill pribadi tidak ditemukan.', storage: current.storage };
  const valid = validatePersonalSkill({
    handle: input.handle ?? existing.handle, name: input.name ?? existing.name,
    description: input.description ?? existing.description, category: input.category ?? existing.category,
    instruction: input.instruction ?? input.promptInstruction ?? existing.instruction,
    enabled: input.enabled ?? existing.enabled,
  });
  if (!valid.ok) return { ...valid, status: 400, storage: current.storage };
  if (current.items.some((s) => s.id !== id && s.handle === valid.value.handle)) {
    return { ok: false, status: 409, error: 'HANDLE_EXISTS', message: 'Handle itu sudah dipakai skill pribadimu.', storage: current.storage };
  }
  const skill: PersonalSkill = { ...existing, ...valid.value, updatedAt: new Date().toISOString() };
  const rows = await supabaseRest<Row[]>(
    `personal_skills?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH', headers: { Prefer: 'return=representation' },
      body: JSON.stringify(skillRow(userId, skill)),
    });
  if (rows?.length) return { ok: true, value: rowToSkill(rows[0]), storage: 'supabase' };
  skillsMemory.set(userId, (skillsMemory.get(userId) ?? []).map((s) => s.id === id ? skill : s));
  return { ok: true, value: skill, storage: 'memory' };
}

export async function deletePersonalSkill(userId: string, id: string) {
  // Hapus data sendiri tetap boleh saat opt-in mati.
  const rows = await supabaseRest<Row[]>(
    `personal_skills?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
    { method: 'DELETE', headers: { Prefer: 'return=representation' } });
  if (rows) return { deleted: rows.length > 0, storage: 'supabase' as const };
  const list = skillsMemory.get(userId) ?? [];
  const next = list.filter((s) => s.id !== id);
  skillsMemory.set(userId, next);
  return { deleted: next.length !== list.length, storage: 'memory' as const };
}

/** Selesaikan @handle Ngobrol hanya bila opt-in + skill aktif. */
export async function resolvePersonalSkillMention(userId: string | undefined, prompt: string): Promise<PersonalSkill | null> {
  if (!userId || userId === 'anon-preview' || prompt.includes('[SKILL KUSTOM')) return null;
  try {
    const { enabled, items } = await listPersonalSkills(userId);
    if (!enabled) return null;
    return items.find((s) => s.enabled &&
      new RegExp(`(?:^|\\s)@${s.handle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(prompt)) ?? null;
  } catch { return null; }
}
export function personalSkillInstructionBlock(skill: PersonalSkill): string {
  return `[NawakSkill pribadi @${skill.handle} · ${skill.name}]\nIkuti instruksi skill pribadi pengguna berikut untuk permintaan ini, selama tidak bertentangan dengan pagar keamanan NawakAi:\n${skill.instruction}`;
}
export function _resetPersonalSkillsForTest() { consentMemory.clear(); skillsMemory.clear(); }
