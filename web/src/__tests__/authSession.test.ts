import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  isSessionExpired,
  readSupabaseClientConfig,
  startEntryAuthCheck,
  type AuthChangeEvent,
  type AuthClientLike,
  type EntryAuthUpdate,
} from '../services/authSession.ts';

const NOW = 1_800_000_000;

function fakeClient(options: {
  session: { user: { id: string }; expires_at?: number } | null;
  error?: unknown;
}) {
  let listener:
    | ((event: AuthChangeEvent, session: typeof options.session) => void)
    | null = null;
  let unsubscribed = false;
  const client: AuthClientLike = {
    auth: {
      getSession: async () => ({
        data: { session: options.session },
        error: options.error ?? null,
      }),
      onAuthStateChange: (callback) => {
        listener = callback;
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                unsubscribed = true;
              },
            },
          },
        };
      },
    },
  };
  return {
    client,
    emit: (event: AuthChangeEvent, session: typeof options.session) =>
      listener?.(event, session),
    wasUnsubscribed: () => unsubscribed,
  };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

test('config kosong -> null; terisi -> url tanpa slash akhir', () => {
  assert.equal(readSupabaseClientConfig({}), null);
  assert.equal(readSupabaseClientConfig({ VITE_SUPABASE_URL: 'https://x.supabase.co' }), null);
  assert.deepEqual(
    readSupabaseClientConfig({
      VITE_SUPABASE_URL: 'https://x.supabase.co/',
      VITE_SUPABASE_ANON_KEY: ' anon ',
    }),
    { url: 'https://x.supabase.co', anonKey: 'anon' }
  );
});

test('kedaluwarsa hanya bila expires_at lewat', () => {
  assert.equal(isSessionExpired(null, NOW), true);
  assert.equal(isSessionExpired({ userId: 'u', expiresAt: NOW - 1 }, NOW), true);
  assert.equal(isSessionExpired({ userId: 'u', expiresAt: NOW + 60 }, NOW), false);
  assert.equal(isSessionExpired({ userId: 'u', expiresAt: null }, NOW), false);
});

test('belum dikonfigurasi -> interim item 1, tidak mengunci pengguna', () => {
  const updates: EntryAuthUpdate[] = [];
  startEntryAuthCheck({ client: null, onUpdate: (u) => updates.push(u) });
  assert.equal(updates.length, 1);
  assert.equal(updates[0].isAuthenticated, true);
  assert.equal(updates[0].authConfigured, false);
  assert.equal(updates[0].reason, 'not-configured');
});

test('sesi lokal valid saat splash -> authenticated + userId', async () => {
  const fake = fakeClient({ session: { user: { id: 'user-1' }, expires_at: NOW + 3600 } });
  const updates: EntryAuthUpdate[] = [];
  startEntryAuthCheck({
    client: fake.client,
    onUpdate: (u) => updates.push(u),
    nowSeconds: () => NOW,
  });
  await tick();
  const last = updates[updates.length - 1];
  assert.equal(last.isAuthenticated, true);
  assert.equal(last.userId, 'user-1');
  assert.equal(last.reason, 'initial-session');
});

test('tidak ada sesi -> belum login (gerbang ke Login)', async () => {
  const fake = fakeClient({ session: null });
  const updates: EntryAuthUpdate[] = [];
  startEntryAuthCheck({
    client: fake.client,
    onUpdate: (u) => updates.push(u),
    nowSeconds: () => NOW,
  });
  await tick();
  assert.equal(updates[updates.length - 1].isAuthenticated, false);
  assert.equal(updates[updates.length - 1].userId, null);
});

test('sesi kedaluwarsa -> belum login, reason session-expired', async () => {
  const fake = fakeClient({ session: { user: { id: 'user-1' }, expires_at: NOW - 10 } });
  const updates: EntryAuthUpdate[] = [];
  startEntryAuthCheck({
    client: fake.client,
    onUpdate: (u) => updates.push(u),
    nowSeconds: () => NOW,
  });
  await tick();
  const last = updates[updates.length - 1];
  assert.equal(last.isAuthenticated, false);
  assert.equal(last.reason, 'session-expired');
});

test('SIGNED_OUT di tengah jalan -> belum login; SIGNED_IN -> login lagi', async () => {
  const fake = fakeClient({ session: { user: { id: 'user-1' }, expires_at: NOW + 3600 } });
  const updates: EntryAuthUpdate[] = [];
  const stop = startEntryAuthCheck({
    client: fake.client,
    onUpdate: (u) => updates.push(u),
    nowSeconds: () => NOW,
  });
  await tick();
  fake.emit('SIGNED_OUT', null);
  assert.equal(updates[updates.length - 1].isAuthenticated, false);
  fake.emit('SIGNED_IN', { user: { id: 'user-2' }, expires_at: NOW + 3600 });
  assert.equal(updates[updates.length - 1].isAuthenticated, true);
  assert.equal(updates[updates.length - 1].userId, 'user-2');
  stop();
  assert.equal(fake.wasUnsubscribed(), true);
  const count = updates.length;
  fake.emit('SIGNED_OUT', null);
  assert.equal(updates.length, count);
});

test('cek sesi gagal -> resolve belum login, splash tidak terkunci', async () => {
  const fake = fakeClient({ session: null, error: new Error('storage rusak') });
  const updates: EntryAuthUpdate[] = [];
  startEntryAuthCheck({
    client: fake.client,
    onUpdate: (u) => updates.push(u),
    nowSeconds: () => NOW,
  });
  await tick();
  const last = updates[updates.length - 1];
  assert.equal(last.isAuthResolved, true);
  assert.equal(last.isAuthenticated, false);
  assert.equal(last.reason, 'check-failed');
});
