import assert from 'node:assert/strict';
import test from 'node:test';
import {
  _resetPersonalSkillsForTest, createPersonalSkill, deletePersonalSkill,
  listPersonalSkills, resolvePersonalSkillMention, setPersonalSkillConsent,
  updatePersonalSkill, validatePersonalSkill,
} from '../personalSkills.ts';

test('P3: opt-in wajib, CRUD pemilik, @mention hanya saat aktif', async () => {
  _resetPersonalSkillsForTest();
  const denied = await createPersonalSkill('user-1', {
    handle: 'ringkas-rapat', name: 'Ringkas Rapat', instruction: 'Ringkas jadi keputusan dan PIC.',
  });
  assert.equal(denied.ok, false);
  if (!denied.ok) assert.equal(denied.error, 'CONSENT_OFF');

  await setPersonalSkillConsent('user-1', true);
  const created = await createPersonalSkill('user-1', {
    handle: '@Ringkas-Rapat', name: 'Ringkas Rapat', description: 'Catatan rapat rapi',
    category: 'Productivity', instruction: 'Ringkas jadi keputusan, PIC, dan tenggat.',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal(created.value.handle, 'ringkas-rapat');
  assert.equal((await listPersonalSkills('user-1')).items.length, 1);
  assert.equal((await listPersonalSkills('user-2')).items.length, 0);
  assert.equal((await resolvePersonalSkillMention('user-1', '@ringkas-rapat catatan ini'))?.id, created.value.id);
  assert.equal(await resolvePersonalSkillMention('user-2', '@ringkas-rapat catatan ini'), null);
  assert.equal(await resolvePersonalSkillMention('user-1', 'kirim ke a@ringkas-rapat.id'), null);

  const updated = await updatePersonalSkill('user-1', created.value.id, {
    instruction: 'Ringkas jadi keputusan saja.', enabled: false,
  });
  assert.equal(updated.ok, true);
  assert.equal(await resolvePersonalSkillMention('user-1', '@ringkas-rapat catatan'), null);

  await setPersonalSkillConsent('user-1', false);
  assert.equal((await deletePersonalSkill('user-1', created.value.id)).deleted, true);
  assert.equal((await listPersonalSkills('user-1')).items.length, 0);
});

test('P3: handle bawaan, duplikat, dan data sensitif ditolak', async () => {
  _resetPersonalSkillsForTest();
  assert.equal(validatePersonalSkill({ handle: 'BuatPrompt', name: 'X', instruction: 'Y' }).ok, false);
  assert.equal(validatePersonalSkill({ handle: 'aman', name: 'X', instruction: 'Simpan password saya abc' }).ok, false);
  assert.equal(validatePersonalSkill({ handle: 'aman', name: 'X', instruction: 'NIK 1234567890123456' }).ok, false);
  assert.equal(validatePersonalSkill({ handle: 'aman', name: 'X', instruction: 'OTP 123456' }).ok, false);
  await setPersonalSkillConsent('user-1', true);
  assert.equal((await createPersonalSkill('user-1', { handle: 'satu', name: 'Satu', instruction: 'Lakukan satu.' })).ok, true);
  const dup = await createPersonalSkill('user-1', { handle: 'satu', name: 'Lagi', instruction: 'Lakukan lagi.' });
  assert.equal(dup.ok, false);
  if (!dup.ok) assert.equal(dup.error, 'HANDLE_EXISTS');
});
