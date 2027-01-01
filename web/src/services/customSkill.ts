import type { SkillItem } from '../types/nawakai';

/**
 * Skill kustom buatan pengguna (@handle + instruksi) harus benar-benar
 * sampai ke router/model, bukan hanya label di popover. Modul murni ini
 * menyelesaikan skill dari id aktif atau mention @handle di prompt, lalu
 * menyuntikkan instruksinya ke prompt yang dikirim ke BFF.
 */

export interface CustomSkillRef {
  id: string;
  name: string;
  handle?: string;
  promptInstruction: string;
}

const MAX_INSTRUCTION_CHARS = 2000;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isCustomSkill(skill: SkillItem): boolean {
  return skill.id.startsWith('custom-skill-') || Boolean(skill.promptInstruction);
}

export function resolveCustomSkill(
  skills: SkillItem[] | undefined,
  params: { activeSkillId?: string | null; prompt?: string }
): CustomSkillRef | null {
  const custom = (skills ?? []).filter((s) => isCustomSkill(s) && s.enabled !== false);
  if (custom.length === 0) return null;

  const byId = params.activeSkillId
    ? custom.find((s) => s.id === params.activeSkillId)
    : undefined;
  const prompt = params.prompt ?? '';
  const byMention = byId
    ? undefined
    : custom.find((s) => {
        const handle = (s.handle ?? '').trim();
        if (!handle) return false;
        return new RegExp(`(?:^|\\s)@${escapeRegExp(handle)}\\b`, 'i').test(prompt);
      });

  const skill = byId ?? byMention;
  if (!skill) return null;
  const instruction = (skill.promptInstruction || skill.fullDescription || '').trim();
  if (!instruction) return null;
  return {
    id: skill.id,
    name: skill.name,
    handle: skill.handle,
    promptInstruction: instruction.slice(0, MAX_INSTRUCTION_CHARS),
  };
}

/** Prompt final ke model: instruksi skill kustom + permintaan pengguna. */
export function buildCustomSkillPrompt(skill: CustomSkillRef, prompt: string): string {
  const label = skill.handle ? `@${skill.handle} · ${skill.name}` : skill.name;
  return [
    `[SKILL KUSTOM ${label}]`,
    'Ikuti instruksi skill kustom berikut untuk permintaan di bawahnya:',
    skill.promptInstruction,
    '',
    '[PERMINTAAN PENGGUNA]',
    prompt.trim(),
  ].join('\n');
}

export interface PersonalSkillRecord {
  id: string; handle: string; name: string; description: string;
  category: string; instruction: string; enabled: boolean;
  createdAt: string; updatedAt: string;
}
const SENSITIVE_RE = /(password|kata\s*sandi|\bpin\b|\botp\b|kode\s*verifikasi|\bnik\b|api[_\s-]?key|access[_\s-]?token|secret|private[_\s-]?key|recovery\s*phrase|seed\s*phrase|\b\d{12,}\b)/i;
export function validatePersonalSkillInput(input: { handle: string; name: string; description?: string; instruction: string }): string | null {
  const handle = input.handle.trim().replace(/^@+/, '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(handle)) return 'Handle @mention wajib 2-40 huruf/angka, tanda - atau _.';
  if (!input.name.trim() || !input.instruction.trim()) return 'Nama dan instruksi skill wajib diisi.';
  if (SENSITIVE_RE.test(`${input.name} ${input.description ?? ''} ${input.instruction}`)) {
    return 'Skill pribadi tidak boleh berisi password, PIN, OTP, NIK, token, atau rahasia lain.';
  }
  return null;
}
export function personalSkillToSkillItem(record: PersonalSkillRecord): SkillItem {
  return {
    id: record.id, name: record.name, shortDescription: record.description,
    fullDescription: record.instruction,
    category: record.category as SkillItem['category'],
    availability: 'Built-in', targetSurface: 'ngobrol',
    samplePrompt: `@${record.handle} `, iconName: 'Shapes',
    badge: `@${record.handle}`, handle: record.handle,
    promptInstruction: record.instruction, personal: true, enabled: record.enabled,
  };
}
