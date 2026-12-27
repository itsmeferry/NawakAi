import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  startFirebaseEntryAuthCheck,
  type EntryAuthUpdate,
  type FirebaseAuthLike,
} from '../services/authSession.ts';

function fakeAuth() {
  let listener: ((user: { uid: string; emailVerified: boolean; email: string | null } | null) => void) | null = null;
  let unsubscribed = false;
  const auth: FirebaseAuthLike = {
    onAuthStateChanged: (callback) => {
      listener = callback;
      return () => { unsubscribed = true; };
    },
  };
  return {
    auth,
    emit: (user: { uid: string; emailVerified: boolean; email: string | null } | null) => listener?.(user),
    wasUnsubscribed: () => unsubscribed,
  };
}

test('Firebase belum dikonfigurasi -> interim lokal, tidak mengunci pengguna', () => {
  const updates: EntryAuthUpdate[] = [];
  startFirebaseEntryAuthCheck({ auth: null, onUpdate: (u) => updates.push(u) });
  assert.equal(updates.length, 1);
  assert.equal(updates[0].isAuthenticated, true);
  assert.equal(updates[0].authConfigured, false);
  assert.equal(updates[0].emailVerified, true);
  assert.equal(updates[0].reason, 'not-configured');
});

test('callback pertama: belum login -> gerbang ke Login', () => {
  const fake = fakeAuth();
  const updates: EntryAuthUpdate[] = [];
  startFirebaseEntryAuthCheck({ auth: fake.auth, onUpdate: (u) => updates.push(u) });
  fake.emit(null);
  assert.equal(updates[updates.length - 1].isAuthenticated, false);
  assert.equal(updates[updates.length - 1].userId, null);
  assert.equal(updates[updates.length - 1].reason, 'initial-session');
});

test('login lalu logout: update auth-change, berhenti setelah unsubscribe', () => {
  const fake = fakeAuth();
  const updates: EntryAuthUpdate[] = [];
  const stop = startFirebaseEntryAuthCheck({ auth: fake.auth, onUpdate: (u) => updates.push(u) });
  fake.emit({ uid: 'user-1', emailVerified: true, email: 'a@b.id' });
  assert.equal(updates[updates.length - 1].isAuthenticated, true);
  assert.equal(updates[updates.length - 1].userId, 'user-1');
  fake.emit(null);
  assert.equal(updates[updates.length - 1].isAuthenticated, false);
  assert.equal(updates[updates.length - 1].reason, 'auth-change');
  stop();
  assert.equal(fake.wasUnsubscribed(), true);
  const count = updates.length;
  fake.emit({ uid: 'user-2', emailVerified: true, email: null });
  assert.equal(updates.length, count);
});

test('akun belum verifikasi email: emailVerified false diteruskan ke gerbang', () => {
  const fake = fakeAuth();
  const updates: EntryAuthUpdate[] = [];
  startFirebaseEntryAuthCheck({ auth: fake.auth, onUpdate: (u) => updates.push(u) });
  fake.emit({ uid: 'user-unverified', emailVerified: false, email: 'baru@b.id' });
  assert.equal(updates[updates.length - 1].isAuthenticated, true);
  assert.equal(updates[updates.length - 1].emailVerified, false);
});
