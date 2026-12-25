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

test("signInWithGoogleFirebase menolak instan di Capacitor native Android tanpa menggantung", async () => {
  const prev = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    Capacitor: { isNativePlatform: () => true },
  };
  try {
    const mod = await import("../services/firebaseAuth");
    const res = await mod.signInWithGoogleFirebase(
      {} as never,
      {} as never
    );
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.match(res.error, /google-services\.json/i);
    }
  } finally {
    if (prev === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prev;
  }
});
