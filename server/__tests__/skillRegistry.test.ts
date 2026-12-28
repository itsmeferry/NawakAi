import assert from 'node:assert/strict';
import test from 'node:test';
import { CURATED_SEED_TEMPLATES } from '../promptEngine.ts';
import {
  buildSkillMetadataBlock,
  evaluateSkillPermission,
  getSkill,
  listHubSkills,
  listSkills,
  listSkillsWithPermission,
  registerCustomSkill,
  resolveSelectedSkill,
} from '../skillRegistry.ts';

test('16 skill katalog terdaftar unik dengan template nyata', () => {
  const skills = listSkills();
  assert.equal(skills.length, 16);
  assert.equal(new Set(skills.map((s) => s.id)).size, 16);
  for (const skill of skills) {
    assert.ok(skill.label && skill.description, skill.id);
    assert.equal(skill.quotaKind, 'chat');
    assert.equal(skill.quotaCost, 1);
    assert.ok(
      CURATED_SEED_TEMPLATES.some((t) => t.slug === skill.templateSlug),
      `${skill.id} template ${skill.templateSlug}`
    );
  }
});

test('metadata terlihat tanpa instruksi lengkap skill mana pun', () => {
  const block = buildSkillMetadataBlock();
  for (const skill of listSkills()) assert.ok(block.includes(skill.id));
  for (const template of CURATED_SEED_TEMPLATES) {
    assert.ok(!block.includes(template.prompt_body.slice(0, 60)), template.slug);
  }
  assert.equal(resolveSelectedSkill({ prompt: 'halo, apa kabar?' }), null);
});

test('@mention memuat instruksi skill itu saja', () => {
  const selected = resolveSelectedSkill({ prompt: '@BuatPrompt untuk guru membuat kuis' });
  assert.equal(selected?.entry.id, 'skill-buat-prompt');
  assert.equal(selected?.selectedBy, 'mention');
  assert.ok(selected?.instruction.includes('HANYA menulis prompt'));
  const wawancara = resolveSelectedSkill({ prompt: '@Wawancara posisi kasir' });
  assert.equal(wawancara?.entry.id, 'skill-karier-wawancara');
  assert.ok(wawancara?.instruction.includes('SATU pertanyaan'));
  const active = resolveSelectedSkill({ prompt: 'mulai', activeSkillId: 'skill-research' });
  assert.equal(active?.selectedBy, 'active');
});

test('skill kustom tidak menimpa bawaan dan tidak membuka tool berdampak', () => {
  const ok = registerCustomSkill({
    name: 'Pencatat Harian',
    handle: 'CatatHarian',
    promptInstruction: 'Catat ringkasan harian pengguna dengan rapi.',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.entry.custom, true);
    assert.deepEqual(ok.entry.scopes, ['chat']);
    assert.equal(ok.entry.hubAllowed, false);
    assert.equal(evaluateSkillPermission(ok.entry, {}).effect, 'ask');
    assert.equal(evaluateSkillPermission(ok.entry, { role: 'member' }).effect, 'allow');
    assert.equal(evaluateSkillPermission(ok.entry, { role: 'guest' }).effect, 'deny');
    assert.equal(evaluateSkillPermission(ok.entry, { role: 'member', tier: 'fast_agent' }).effect, 'deny');
    assert.equal(evaluateSkillPermission(ok.entry, { surface: 'hub' }).effect, 'deny');
  }
  assert.equal(
    registerCustomSkill({ name: 'Bajakan', handle: 'BuatPrompt', promptInstruction: 'x' }).ok,
    false
  );
  assert.equal(
    registerCustomSkill({ id: 'skill-research', name: 'Bajakan', promptInstruction: 'x' }).ok,
    false
  );
});

test('hub hanya subset skill yang diizinkan scope, diagnostics permission efektif', () => {
  assert.deepEqual(listHubSkills(['chat']).map((s) => s.id), [
    'skill-doc-writer',
    'skill-pdf-summary',
    'skill-data-matrix',
  ]);
  assert.deepEqual(listHubSkills(['research']).map((s) => s.id), ['skill-research']);
  assert.deepEqual(listHubSkills([]), []);
  const withPermission = listSkillsWithPermission();
  assert.equal(withPermission.length, 16);
  assert.ok(withPermission.every((s) => s.permission.effect === 'ask'));
  const member = listSkillsWithPermission({ role: 'member' });
  assert.ok(member.every((s) => s.permission.effect === 'allow'));
  assert.equal(
    listSkillsWithPermission({ surface: 'hub', tenantId: 'RT17' }).find(
      (s) => s.id === 'skill-doc-writer'
    )?.permission.effect,
    'ask'
  );
  const hub = listSkillsWithPermission({ surface: 'hub', tenantId: 'RT17' });
  assert.equal(hub.find((s) => s.id === 'skill-nawak-clone')?.permission.effect, 'deny');
  assert.equal(getSkill('tidak-ada'), null);
});
