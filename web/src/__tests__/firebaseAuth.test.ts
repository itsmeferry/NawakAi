import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startFirebaseEntryAuthCheck } from '../services/authSession.ts';
import { mapFirebaseAuthError } from '../services/firebaseAuth.ts';
import { readFirebaseClientConfig, isFirebaseConfigured } from '../services/firebaseClient.ts';
import {
  cleanUsername,
  destinationAfterLogin,
  isUsernameReservedForUser,
  isValidUsername,
  mapAuthError,
  usernameSuggestions,
} from '../services/loginFlow.ts';

test('readFirebaseClientConfig mengembalikan null saat env kosong dan membaca firestoreDatabaseId saat lengkap', () => {
  assert.equal(readFirebaseClientConfig({}), null);
  assert.equal(isFirebaseConfigured({}), false);

  const cfg = readFirebaseClientConfig({
    VITE_FIREBASE_API_KEY: 'key',
    VITE_FIREBASE_AUTH_DOMAIN: 'proj.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'proj',
    VITE_FIREBASE_APP_ID: '1:123:web:abc',
    VITE_FIREBASE_FIRESTORE_DATABASE_ID: 'ai-studio-db',
  });
  assert.ok(cfg);
  assert.equal(cfg.projectId, 'proj');
  assert.equal(cfg.firestoreDatabaseId, 'ai-studio-db');
  assert.equal(isFirebaseConfigured({
    VITE_FIREBASE_API_KEY: 'key',
    VITE_FIREBASE_AUTH_DOMAIN: 'proj.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'proj',
    VITE_FIREBASE_APP_ID: '1:123:web:abc',
  }), true);
});

test('tujuan setelah login mengikuti onboardingCompleted', () => {
  assert.equal(destinationAfterLogin(true), 'beranda');
  assert.equal(destinationAfterLogin(false), 'onboarding');
});

test('validasi & saran username serta proteksi @itsmefsw khusus email pemilik terverifikasi', () => {
  assert.equal(cleanUsername('@ItsMeFsw!'), 'itsmefsw');
  assert.equal(isValidUsername('itsmefsw'), true);
  assert.equal(isValidUsername('ab'), false);
  assert.equal(isValidUsername('1invalid'), false);
  assert.equal(isValidUsername('valid_user.99'), true);

  assert.equal(isUsernameReservedForUser('itsmefsw'), true);
  assert.equal(
    isUsernameReservedForUser('itsmefsw', { email: 'other@gmail.com', emailVerified: true }),
    true
  );
  assert.equal(
    isUsernameReservedForUser('itsmefsw', { email: 'fsurya1992@gmail.com', emailVerified: false }),
    true
  );
  assert.equal(
    isUsernameReservedForUser('itsmefsw', { email: 'fsurya1992@gmail.com', emailVerified: true }),
    false
  );

  const sugg = usernameSuggestions('Ferry', 'ferry@example.com', () => 0.25);
  assert.ok(sugg.length >= 1 && sugg.length <= 3);
  for (const s of sugg) assert.equal(isValidUsername(s), true);
});

test('pemetaan error Firebase ke Bahasa Indonesia ramah dan aman', () => {
  assert.match(mapFirebaseAuthError({ code: 'auth/invalid-credential' }), /belum cocok/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/email-already-in-use' }), /sudah terdaftar/i);
  assert.match(
    mapFirebaseAuthError({ code: 'auth/account-exists-with-different-credential' }),
    /metode masuk lain/i
  );
  assert.match(mapFirebaseAuthError({ code: 'auth/too-many-requests' }), /terlalu banyak/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/network-request-failed' }), /koneksi/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/popup-blocked' }), /webview|popup/i);
  assert.match(mapAuthError({ code: 'auth/invalid-credential' }), /salah/i);
});

test('startFirebaseEntryAuthCheck menangani interim lokal, initial session, dan sign-out', () => {
  const updates: Array<{ isAuthenticated: boolean; userId: string | null; authConfigured: boolean; reason: string }> = [];
  const stopLocal = startFirebaseEntryAuthCheck({
    auth: null,
    onUpdate: (u) => updates.push(u),
  });
  stopLocal();
  assert.equal(updates[0].authConfigured, false);
  assert.equal(updates[0].isAuthenticated, true);
  assert.equal(updates[0].reason, 'not-configured');

  const holder: {
    cb: ((user: { uid: string; emailVerified: boolean; email: string | null } | null) => void) | null;
  } = { cb: null };
  let unsubbed = false;
  const stopReal = startFirebaseEntryAuthCheck({
    auth: {
      onAuthStateChanged: (cb) => {
        holder.cb = cb;
        return () => {
          unsubbed = true;
        };
      },
    },
    onUpdate: (u) => updates.push(u),
  });
  holder.cb?.({ uid: 'uid-ferry', emailVerified: true, email: 'fsurya1992@gmail.com' });
  holder.cb?.(null);
  stopReal();

  assert.equal(unsubbed, true);
  assert.equal(updates[1].isAuthenticated, true);
  assert.equal(updates[1].userId, 'uid-ferry');
  assert.equal(updates[1].reason, 'initial-session');
  assert.equal(updates[2].isAuthenticated, false);
  assert.equal(updates[2].userId, null);
  assert.equal(updates[2].reason, 'auth-change');
});

test("native Google ID token masuk ke signInWithCredential pada auth slot aktif (multi-akun)", async () => {
  const mod = await import("../services/firebaseAuth");
  const slotAuth = { name: "slot-2" } as never;
  let seenAuth: unknown = null;
  const user = { uid: "uid-google", emailVerified: true } as never;
  const res = await mod.completeGoogleIdTokenSignIn(slotAuth, {} as never, {
    getIdToken: async () => ({ idToken: "id-token-123" }),
    signInCredential: async (a) => { seenAuth = a; return { user }; },
    ensureProfile: async () => ({ profile: { onboardingCompleted: true }, isNew: false }) as never,
    readClaim: async () => true,
  });
  assert.equal(seenAuth, slotAuth);
  assert.equal(res.ok, true);
  if (res.ok) { assert.equal(res.uid, "uid-google"); assert.equal(res.isDeveloperClaim, true); assert.equal(res.onboardingCompleted, true); }
});

test("native Google cancel dan account-exists dipetakan Bahasa Indonesia tanpa hang", async () => {
  const mod = await import("../services/firebaseAuth");
  const cancel = await mod.completeGoogleIdTokenSignIn({} as never, {} as never, {
    getIdToken: async () => { throw { code: "USER_CANCELED", message: "dibatalkan" }; },
  });
  assert.equal(cancel.ok, false);
  if (!cancel.ok) assert.match(cancel.error, /dibatalkan/i);
  const exists = await mod.completeGoogleIdTokenSignIn({} as never, {} as never, {
    getIdToken: async () => ({ idToken: "t" }),
    signInCredential: async () => { throw { code: "auth/account-exists-with-different-credential" }; },
  });
  assert.equal(exists.ok, false);
  if (!exists.ok) assert.match(exists.error, /metode masuk lain/i);
});

test('changePassword: akun password langsung, lemah/sama ditolak Bahasa Indonesia', async () => {
  const mod = await import('../services/firebaseAuth');
  const user = { uid: 'u1', email: 'a@b.co', providerData: [{ providerId: 'password' }] } as never;
  let updated = '';
  const deps = { updatePasswordFn: async (_u: unknown, pw: string) => { updated = pw; } };
  const ok = await mod.changePassword({} as never, user, 'Lama123!', 'Baru123!', deps as never);
  assert.equal(ok.ok, true); if (ok.ok) assert.equal(ok.method, 'password');
  assert.equal(updated, 'Baru123!');
  const weak = await mod.changePassword({} as never, user, 'Lama123!', 'baru123', deps as never);
  assert.equal(weak.ok, false); if (!weak.ok) assert.match(weak.error, /5|simbol/i);
  const same = await mod.changePassword({} as never, user, 'Baru123!', 'Baru123!', deps as never);
  assert.equal(same.ok, false); if (!same.ok) assert.match(same.error, /tidak boleh sama/i);
  const noUser = await mod.changePassword({} as never, null, '', 'Baru123!', deps as never);
  assert.equal(noUser.ok, false); if (!noUser.ok) assert.match(noUser.error, /masuk ulang/i);
});

test('changePassword: requires-recent-login -> reauth currentPassword lalu ulangi sekali', async () => {
  const mod = await import('../services/firebaseAuth');
  const user = { uid: 'u1', email: 'a@b.co', providerData: [{ providerId: 'password' }] } as never;
  let calls = 0; let reauthArgs: unknown[] = [];
  const deps = {
    updatePasswordFn: async () => { calls += 1; if (calls === 1) throw { code: 'auth/requires-recent-login' }; },
    reauthenticateFn: async (_u: unknown, email: string, pw: string) => { reauthArgs = [email, pw]; },
  };
  const ok = await mod.changePassword({} as never, user, 'Lama123!', 'Baru123!', deps as never);
  assert.equal(ok.ok, true); assert.equal(calls, 2); assert.deepEqual(reauthArgs, ['a@b.co', 'Lama123!']);
  // Tanpa kata sandi saat ini -> needsReauth, tidak mencoba reauth kosong.
  const need = await mod.changePassword({} as never, user, '', 'Baru123!', {
    updatePasswordFn: async () => { throw { code: 'auth/requires-recent-login' }; },
  } as never);
  assert.equal(need.ok, false); if (!need.ok) { assert.equal(need.needsReauth, true); assert.match(need.error, /kata sandi saat ini/i); }
  // Kata sandi saat ini salah saat reauth.
  const wrong = await mod.changePassword({} as never, user, 'Salah123!', 'Baru123!', {
    updatePasswordFn: async () => { throw { code: 'auth/requires-recent-login' }; },
    reauthenticateFn: async () => { throw { code: 'auth/invalid-credential' }; },
  } as never);
  assert.equal(wrong.ok, false); if (!wrong.ok) assert.match(wrong.error, /saat ini belum cocok/i);
});

test('changePassword: Google-only -> sendPasswordResetEmail, bukan updatePassword', async () => {
  const mod = await import('../services/firebaseAuth');
  const user = { uid: 'g1', email: 'g@gmail.com', providerData: [{ providerId: 'google.com' }] } as never;
  let resetTo = ''; let updateCalled = false;
  const ok = await mod.changePassword({} as never, user, '', 'Baru123!', {
    updatePasswordFn: async () => { updateCalled = true; },
    sendResetFn: async (_a: unknown, email: string) => { resetTo = email; },
  } as never);
  assert.equal(ok.ok, true); if (ok.ok) { assert.equal(ok.method, 'reset-email'); assert.match(ok.message, /Google/i); }
  assert.equal(resetTo, 'g@gmail.com'); assert.equal(updateCalled, false);
  // Campuran password+Google tetap jalur password.
  const mixed = { uid: 'm1', email: 'm@gmail.com', providerData: [{ providerId: 'google.com' }, { providerId: 'password' }] } as never;
  const ok2 = await mod.changePassword({} as never, mixed, 'Lama123!', 'Baru123!', {
    updatePasswordFn: async () => {}, sendResetFn: async () => { throw new Error('tidak boleh'); },
  } as never);
  assert.equal(ok2.ok, true); if (ok2.ok) assert.equal(ok2.method, 'password');
  assert.match(mapFirebaseAuthError({ code: 'auth/password-does-not-meet-requirements' }), /simbol/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/user-token-expired' }), /masuk ulang/i);
});
