import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isAllowedCorsOrigin, parseAllowedOrigins } from '../cors.ts';
import {
  optionalAuth,
  requireNonGuestAuth,
  signAccessToken,
  type AuthedRequest,
} from '../auth.ts';
import { finalizeChatOutput } from '../verifier.ts';

function fakeRes() {
  const state: { status: number; body: unknown } = { status: 200, body: null };
  const res = {
    status(code: number) {
      state.status = code;
      return res;
    },
    json(body: unknown) {
      state.body = body;
      return res;
    },
  };
  return { res: res as never, state };
}

function fakeReq(token?: string): AuthedRequest {
  return {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  } as AuthedRequest;
}

function tokenFor(role: 'member' | 'guest') {
  return signAccessToken({
    id: `user-${role}`,
    role,
    is_guest: role === 'guest',
    display_name: role,
    email: role === 'member' ? 'member@nawakai.id' : null,
  } as never).token;
}

test('CORS: hanya origin NawakAi sendiri yang diizinkan', () => {
  assert.equal(isAllowedCorsOrigin('capacitor://localhost'), true);
  assert.equal(isAllowedCorsOrigin('http://localhost:5173'), true);
  assert.equal(isAllowedCorsOrigin('https://127.0.0.1:3000'), true);
  assert.equal(
    isAllowedCorsOrigin('https://nawakai.example', { appUrl: 'https://nawakai.example' }),
    true
  );
  assert.equal(
    isAllowedCorsOrigin('https://partner.example', {
      extraOrigins: parseAllowedOrigins('https://partner.example/, https://lain.example'),
    }),
    true
  );
  assert.equal(isAllowedCorsOrigin('https://jahat.example'), false);
  assert.equal(isAllowedCorsOrigin('https://localhost.jahat.example'), false);
  assert.equal(isAllowedCorsOrigin('bukan-url'), false);
});

test('optionalAuth: tanpa token anonim, token rusak/kedaluwarsa 401 bukan anonim', () => {
  let nexted = 0;
  const anon = fakeRes();
  optionalAuth(fakeReq(), anon.res, () => nexted++);
  assert.equal(nexted, 1);

  const bad = fakeRes();
  optionalAuth(fakeReq('token.rusak.sekali'), bad.res, () => nexted++);
  assert.equal(nexted, 1);
  assert.equal(bad.state.status, 401);

  const good = fakeRes();
  const req = fakeReq(tokenFor('member'));
  optionalAuth(req, good.res, () => nexted++);
  assert.equal(nexted, 2);
  assert.equal(req.auth?.sub, 'user-member');
});

test('requireNonGuestAuth: anonim 401, tamu 403, member lolos', () => {
  let nexted = 0;
  const anon = fakeRes();
  requireNonGuestAuth(fakeReq(), anon.res, () => nexted++);
  assert.equal(anon.state.status, 401);

  const guest = fakeRes();
  requireNonGuestAuth(fakeReq(tokenFor('guest')), guest.res, () => nexted++);
  assert.equal(guest.state.status, 403);

  const member = fakeRes();
  requireNonGuestAuth(fakeReq(tokenFor('member')), member.res, () => nexted++);
  assert.equal(nexted, 1);
});

test('diagnostics + security audit terpasang requireNonGuestAuth', () => {
  const bff = readFileSync(
    fileURLToPath(new URL('../bffRouter.ts', import.meta.url)),
    'utf8'
  );
  assert.match(bff, /router\.get\('\/diagnostics\/llm', requireNonGuestAuth/);
  assert.match(bff, /router\.get\('\/security\/audit', requireNonGuestAuth/);
});

test('QA label: approved tidak membawa catatan isu yang difilter', () => {
  const short = finalizeChatOutput({ output: 'Siap!', intent: 'chat' });
  assert.equal(short.qaStatus, 'approved');
  assert.equal(
    short.qaNotes.some((note) => /terlalu pendek/i.test(note)),
    false
  );
});

test('notifikasi tugas akhir lewat channel alert sistem IMPORTANCE_DEFAULT', () => {
  const kt = readFileSync(
    fileURLToPath(
      new URL(
        '../../app/src/main/java/com/nawakai/fsw/NawakSystemPlugin.kt',
        import.meta.url
      )
    ),
    'utf8'
  );
  assert.match(kt, /CHANNEL_TASK_ALERTS = "nawak_task_alerts"/);
  assert.match(kt, /channelId = if \(done\) CHANNEL_TASK_ALERTS else CHANNEL_LIVE_UPDATES/);
  const alertBlock = kt.slice(kt.indexOf('val taskAlertsChannel'));
  assert.match(alertBlock.slice(0, 400), /IMPORTANCE_DEFAULT/);
});
