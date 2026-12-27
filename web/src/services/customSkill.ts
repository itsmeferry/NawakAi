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
  const custom = (skills ?? []).filter(isCustomSkill);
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
