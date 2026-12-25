import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  allocateNextSlotId,
  buildSavedAccountMeta,
  MAX_SAVED_ACCOUNTS,
  readActiveAccountUid,
  readSavedAccounts,
  readTransitionStateForUid,
  readUserPrefsCache,
  removeAccountFromRegistry,
  upsertSavedAccount,
  writeActiveAccountUid,
  writeUserPrefsCache,
} from '../services/multiAccount.ts';
import { cacheKey, readCache, writeCache, type StorageLike } from '../services/onboardingSync.ts';
import { readProfileCache, writeProfileCache, normalizeProfileDoc } from '../services/userProfile.ts';

function memStorage(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => { m.set(k, v); },
    removeItem: (k) => { m.delete(k); },
  };
}

test('multi-akun: tambah, batas 5 akun, tidak menyimpan password/token', () => {
  const s = memStorage();
  for (let i = 1; i <= MAX_SAVED_ACCOUNTS; i++) {
    const slotId = allocateNextSlotId(readSavedAccounts(s));
    assert.ok(slotId);
    const meta = buildSavedAccountMeta({
      uid: `uid-${i}`,
      slotId,
      displayName: `User ${i}`,
      username: `user_${i}`,
      email: `user${i}@example.com`,
      photoURL: null,
      isDeveloperClaim: i === 1,
      providerIds: ['password'],
    });
    const r = upsertSavedAccount(s, meta);
    assert.equal(r.ok, true);
    assert.equal('password' in meta, false);
    assert.equal('refreshToken' in meta, false);
  }
  assert.equal(allocateNextSlotId(readSavedAccounts(s)), null);
  const extra = buildSavedAccountMeta({
    uid: 'uid-6',
    slotId: 'slot-6',
    displayName: 'User 6',
    username: 'user_6',
    email: 'user6@example.com',
    photoURL: null,
    isDeveloperClaim: false,
    providerIds: ['password'],
  });
  const overflow = upsertSavedAccount(s, extra);
  assert.equal(overflow.ok, false);
});

test('beralih A -> B -> A menjaga isolasi profil, onboarding, dan preferensi per UID', () => {
  const s = memStorage();
  writeProfileCache(
    s,
    normalizeProfileDoc('uid-a', { uid: 'uid-a', displayName: 'Ferry', username: 'itsmefsw', onboardingCompleted: true })
  );
  writeCache(s, 'uid-a', { onboardingCompleted: true, onboardingCompletedAt: '2026-12-25T00:00:00Z' });
  writeUserPrefsCache(s, 'uid-a', { language: 'id', colorTheme: 'burgundy_klasik' });

  writeProfileCache(
    s,
    normalizeProfileDoc('uid-b', { uid: 'uid-b', displayName: 'Tamu', username: 'tamu_b', onboardingCompleted: false })
  );
  writeCache(s, 'uid-b', { onboardingCompleted: false, onboardingCompletedAt: null });
  writeUserPrefsCache(s, 'uid-b', { language: 'en', colorTheme: 'sky' });

  writeActiveAccountUid(s, 'uid-a');
  assert.equal(readActiveAccountUid(s), 'uid-a');
  assert.equal(readProfileCache(s, 'uid-a')?.username, 'itsmefsw');
  assert.equal(readCache(s, 'uid-a')?.onboardingCompleted, true);
  assert.equal(readUserPrefsCache(s, 'uid-a')?.colorTheme, 'burgundy_klasik');

  writeActiveAccountUid(s, 'uid-b');
  assert.equal(readActiveAccountUid(s), 'uid-b');
  assert.equal(readProfileCache(s, 'uid-b')?.username, 'tamu_b');
  assert.equal(readCache(s, 'uid-b')?.onboardingCompleted, false);
  assert.equal(readUserPrefsCache(s, 'uid-b')?.colorTheme, 'sky');

  writeActiveAccountUid(s, 'uid-a');
  assert.equal(readProfileCache(s, 'uid-a')?.username, 'itsmefsw');
});

test('logout/hapus akun A berpindah ke B tanpa menghapus cache B; logout biasa menjaga onboarding A', () => {
  const s = memStorage();
  upsertSavedAccount(
    s,
    buildSavedAccountMeta({
      uid: 'uid-a',
      slotId: 'primary',
      displayName: 'Ferry',
      username: 'itsmefsw',
      email: 'fsurya1992@gmail.com',
      photoURL: null,
      isDeveloperClaim: true,
      providerIds: ['google.com'],
    })
  );
  upsertSavedAccount(
    s,
    buildSavedAccountMeta({
      uid: 'uid-b',
      slotId: 'slot-2',
      displayName: 'Tamu',
      username: 'tamu_b',
      email: 'tamu@example.com',
      photoURL: null,
      isDeveloperClaim: false,
      providerIds: ['password'],
    })
  );
  writeActiveAccountUid(s, 'uid-a');
  writeCache(s, 'uid-a', { onboardingCompleted: true, onboardingCompletedAt: '2026-12-25T00:00:00Z' });
  writeCache(s, 'uid-b', { onboardingCompleted: true, onboardingCompletedAt: '2026-12-25T00:00:00Z' });

  // Logout biasa: clearOnboardingCache = false -> beralih ke B, onboarding A tetap utuh
  const afterLogout = removeAccountFromRegistry(s, 'uid-a', false);
  assert.equal(afterLogout.nextActiveUid, 'uid-b');
  assert.equal(readActiveAccountUid(s), 'uid-b');
  assert.equal(s.getItem(cacheKey('uid-a')) !== null, true);
  assert.equal(readProfileCache(s, 'uid-a'), null);

  // Hapus akun B dari perangkat: clearOnboardingCache = true -> tidak ada akun tersisa (ke Login)
  const afterRemoveB = removeAccountFromRegistry(s, 'uid-b', true);
  assert.equal(afterRemoveB.nextActiveUid, null);
  assert.equal(readActiveAccountUid(s), null);
  assert.equal(s.getItem(cacheKey('uid-b')), null);
});


test('transisi antar akun selalu mereset isDeveloperClaim=false dan mengisolasi onboarding per UID', () => {
  const s = memStorage();
  writeCache(s, 'uid-dev', { onboardingCompleted: true, onboardingCompletedAt: '2026-12-25T00:00:00Z' });
  writeProfileCache(
    s,
    normalizeProfileDoc('uid-dev', { uid: 'uid-dev', displayName: 'Ferry', username: 'itsmefsw', role: 'developer', onboardingCompleted: true })
  );
  writeCache(s, 'uid-new', { onboardingCompleted: false, onboardingCompletedAt: null });
  writeProfileCache(
    s,
    normalizeProfileDoc('uid-new', { uid: 'uid-new', displayName: 'User Baru', username: 'user_baru', role: 'user', onboardingCompleted: false })
  );

  const toDev = readTransitionStateForUid(s, 'uid-dev');
  assert.equal(toDev.isDeveloperClaim, false); // Wajib diverifikasi ulang dari ID token!
  assert.equal(toDev.onboardingCompleted, true);
  assert.equal(toDev.profile?.username, 'itsmefsw');

  const toNew = readTransitionStateForUid(s, 'uid-new');
  assert.equal(toNew.isDeveloperClaim, false);
  assert.equal(toNew.onboardingCompleted, false);
  assert.equal(toNew.profile?.username, 'user_baru');

  const toUnknown = readTransitionStateForUid(s, 'uid-belum-ada');
  assert.equal(toUnknown.isDeveloperClaim, false);
  assert.equal(toUnknown.onboardingCompleted, false);
  assert.equal(toUnknown.profile, null);
});
