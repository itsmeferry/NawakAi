import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCustomSkillPrompt, personalSkillToSkillItem, resolveCustomSkill, validatePersonalSkillInput } from '../services/customSkill';
import type { SkillItem } from '../types/nawakai';

const custom: SkillItem = {
  id: 'custom-skill-123',
  name: 'Penerjemah Walikan',
  shortDescription: 'Balik kata Malang',
  fullDescription: 'Terjemahkan ke bahasa walikan.',
  category: 'Research & Learning',
  availability: 'Built-in',
  targetSurface: 'ngobrol',
  samplePrompt: 'Terjemahkan ke bahasa walikan.',
  iconName: 'Shapes',
  handle: 'walikan',
  promptInstruction: 'Terjemahkan setiap kata ke bahasa walikan Malang, lalu beri arti aslinya.',
};

test('@skill kustom: mention @handle menyelesaikan instruksi nyata', () => {
  const resolved = resolveCustomSkill([custom], { prompt: '@walikan halo kawan' });
  assert.equal(resolved?.id, 'custom-skill-123');
  assert.match(resolved?.promptInstruction ?? '', /walikan Malang/);
  const finalPrompt = buildCustomSkillPrompt(resolved!, '@walikan halo kawan');
  assert.match(finalPrompt, /\[SKILL KUSTOM @walikan/);
  assert.match(finalPrompt, /Terjemahkan setiap kata/);
  assert.match(finalPrompt, /halo kawan/);
});

test('@skill kustom: id aktif menang, handle lain tidak ikut', () => {
  assert.equal(
    resolveCustomSkill([custom], { activeSkillId: 'custom-skill-123', prompt: 'halo' })?.id,
    'custom-skill-123'
  );
  assert.equal(resolveCustomSkill([custom], { prompt: '@berpikir halo' }), null);
  assert.equal(resolveCustomSkill([], { prompt: '@walikan halo' }), null);
  // Bukan mention di awal kata: email tidak memicu skill.
  assert.equal(resolveCustomSkill([custom], { prompt: 'kirim ke a@walikan.id' }), null);
});

test('wiring: Ngobrol meneruskan skill kustom, Voice Studio membuat proyek', () => {
  const app = readFileSync(new URL('../state/AppContext.tsx', import.meta.url), 'utf8');
  const omni = readFileSync(new URL('../services/omnirouteService.ts', import.meta.url), 'utf8');
  const voice = readFileSync(new URL('../components/VoiceView.tsx', import.meta.url), 'utf8');
  assert.ok(app.includes('personalSkillsEnabled'));
  assert.ok(app.includes('resolveCustomSkill(persisted.customSkills'));
  assert.ok(app.includes('customSkill: customSkill ?? undefined'));
  assert.ok(omni.includes('buildCustomSkillPrompt(params.customSkill'));
  assert.ok(voice.includes("voiceTask.kind === 'studio'"));
  assert.ok(voice.includes('createStudioProject({'));
  assert.ok(voice.includes('openWorkspace: false'));
});

test('P3: skill pribadi server terpetakan, nonaktif tidak terpanggil, sensitif ditolak', () => {
  const item = personalSkillToSkillItem({
    id: 'personal-skill-1', handle: 'ringkas-rapat', name: 'Ringkas Rapat',
    description: 'Rapi', category: 'Productivity', instruction: 'Ringkas keputusan.',
    enabled: true, createdAt: '2027-01-01T00:00:00Z', updatedAt: '2027-01-01T00:00:00Z',
  });
  assert.equal(item.personal, true);
  assert.equal(resolveCustomSkill([item], { prompt: '@ringkas-rapat catatan' })?.id, item.id);
  assert.equal(resolveCustomSkill([{ ...item, enabled: false }], { prompt: '@ringkas-rapat catatan' }), null);
  assert.ok(validatePersonalSkillInput({ handle: 'aman', name: 'X', instruction: 'password saya' }));
  assert.equal(validatePersonalSkillInput({ handle: 'aman', name: 'X', instruction: 'Ringkas rapi.' }), null);
  const skillsView = readFileSync(new URL('../components/SkillsView.tsx', import.meta.url), 'utf8');
  assert.ok(skillsView.includes('NawakSkill Pribadi'));
  assert.ok(skillsView.includes('deleteCustomSkill'));
  assert.ok(skillsView.includes('updateCustomSkill'));
});
