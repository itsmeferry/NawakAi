import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatAgeGroupLabel,
  formatSubscriptionLabel,
  isDeveloperClaimValid,
  isVerifiedOwnerAccount,
  mapProfileToViewModel,
  maskEmail,
  maskPhoneNumber,
  normalizeProfileDoc,
  parseAgeGroupOption,
  readProfileCache,
  sanitizePhotoUrl,
  validateProfilePatch,
  sanitizeAvatarPreset,
  writeProfileCache,
} from '../services/userProfile.ts';
import type { StorageLike } from '../services/onboardingSync.ts';

function memStorage(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => { m.set(k, v); },
    removeItem: (k) => { m.delete(k); },
  };
}

test('role Developer HANYA sah dari custom claim + email terverifikasi (bukan field Firestore)', () => {
  assert.equal(isDeveloperClaimValid({ role: 'developer' }, true), true);
  assert.equal(isDeveloperClaimValid({ role: 'developer' }, false), false);
  assert.equal(isDeveloperClaimValid({ role: 'user' }, true), false);
  assert.equal(isDeveloperClaimValid(null, true), false);
  assert.equal(isVerifiedOwnerAccount('fsurya1992@gmail.com', true), true);
  assert.equal(isVerifiedOwnerAccount('fsurya1992@gmail.com', false), false);
  assert.equal(isVerifiedOwnerAccount('fake@gmail.com', true), false);
});

test('pemetaan profil Firestore ke menu Profil akurat untuk Developer dan user biasa', () => {
  const ferryDoc = normalizeProfileDoc('uid-ferry', {
    uid: 'uid-ferry',
    email: 'fsurya1992@gmail.com',
    emailVerified: true,
    displayName: 'Ferry Surya Windy',
    username: 'itsmefsw',
    photoURL: 'https://lh3.googleusercontent.com/photo.jpg',
    phoneNumber: '+6281234561234',
    phoneVerified: true,
    ageGroup: '18_plus',
    subscriptionPlan: 'developer',
    subscriptionSource: 'firebase',
    providerIds: ['google.com'],
    role: 'developer',
    onboardingCompleted: true,
  });

  const vmDev = mapProfileToViewModel({
    profile: ferryDoc,
    isDeveloperClaim: true,
    syncStatus: 'synced',
  });
  assert.equal(vmDev.displayName, 'Ferry Surya Windy');
  assert.equal(vmDev.initials, 'FS');
  assert.equal(vmDev.usernameHandle, '@itsmefsw');
  assert.equal(vmDev.isDeveloperClaim, true);
  assert.equal(vmDev.subscriptionLabel, 'Developer');
  assert.equal(vmDev.phoneMasked, '+62 •••• •••• 1234');
  assert.equal(vmDev.ageLabel, '18 tahun ke atas');

  // Spoofed Firestore role='developer' tanpa custom claim -> TETAP akun biasa!
  const spoofedVm = mapProfileToViewModel({
    profile: ferryDoc,
    isDeveloperClaim: false,
    syncStatus: 'synced',
  });
  assert.equal(spoofedVm.isDeveloperClaim, false);
  assert.equal(spoofedVm.subscriptionPlan, 'free');
  assert.equal(spoofedVm.subscriptionLabel, 'Gratis · Firebase');
});

test('masking email/telepon, usia tanpa tanggal lahir, dan sanitasi photoURL', () => {
  assert.equal(maskEmail('fsurya1992@gmail.com'), 'fs***2@gmail.com');
  assert.equal(maskPhoneNumber('+6281234567890'), '+62 •••• •••• 7890');
  assert.equal(maskPhoneNumber(null), null);
  assert.equal(formatAgeGroupLabel(null), 'Belum diatur');
  assert.equal(formatAgeGroupLabel('under_18'), 'Di bawah 18 tahun');
  assert.equal(parseAgeGroupOption('18 tahun ke atas'), '18_plus');
  assert.equal(parseAgeGroupOption('Di bawah 18 tahun'), 'under_18');
  assert.equal(parseAgeGroupOption('Lainnya'), null);
  assert.equal(formatSubscriptionLabel('free', 'local', false), 'Gratis · Lokal');
  assert.equal(sanitizePhotoUrl('http://insecure.example/a.png'), null);
  assert.equal(sanitizePhotoUrl('javascript:alert(1)'), null);
  assert.equal(sanitizePhotoUrl('https://cdn.example/avatar.webp'), 'https://cdn.example/avatar.webp');
});

test('validateProfilePatch menolak URL non-HTTPS dan ageGroup liar', () => {
  assert.deepEqual(validateProfilePatch({ displayName: '  Nawak  ', ageGroup: '18_plus' }), {
    displayName: 'Nawak',
    ageGroup: '18_plus',
  });
  assert.throws(() => validateProfilePatch({ photoURL: 'http://bad.com/a.jpg' }));
  assert.throws(() => validateProfilePatch({ ageGroup: 'invalid' as '18_plus' }));
});

test('cache profil per uid terisolasi dan tidak tercampur', () => {
  const s = memStorage();
  const a = normalizeProfileDoc('uid-a', { uid: 'uid-a', displayName: 'Alice', username: 'alice_a', onboardingCompleted: true });
  const b = normalizeProfileDoc('uid-b', { uid: 'uid-b', displayName: 'Bob', username: 'bob_b', onboardingCompleted: false });
  writeProfileCache(s, a);
  writeProfileCache(s, b);
  assert.equal(readProfileCache(s, 'uid-a')?.username, 'alice_a');
  assert.equal(readProfileCache(s, 'uid-b')?.username, 'bob_b');
  assert.equal(readProfileCache(s, 'uid-a')?.onboardingCompleted, true);
  assert.equal(readProfileCache(s, 'uid-b')?.onboardingCompleted, false);
});

test('avatarPreset maskot persist: validate/normalize/sanitize', () => {
  assert.equal(sanitizeAvatarPreset('mascot:wink'), 'mascot:wink');
  assert.equal(sanitizeAvatarPreset('initials'), 'initials');
  assert.equal(sanitizeAvatarPreset('mascot:liar'), null);
  assert.deepEqual(validateProfilePatch({ avatarPreset: 'mascot:aha' }), { avatarPreset: 'mascot:aha' });
  assert.throws(() => validateProfilePatch({ avatarPreset: 'x' }));
});
