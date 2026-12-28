import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import type { Server } from 'node:http';
import { createBffRouter } from '../bffRouter.ts';
import { chatBody, signedHeaders, startHubTestServer } from './hubTestUtils.ts';

test('chat hub sukses: bentuk respons, proposed_actions kosong, charge 1', async () => {
  const srv = await startHubTestServer();
  try {
    const body = chatBody({ skill: 'ringkasan', context: { kind: 'aggregate', data: { total_kk: 120 } } });
    const res = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'chat-1' }),
      body,
    });
    assert.equal(res.status, 200);
    const payload = await res.json();
    assert.equal(payload.message, 'Halo nawak, siap membantu.');
    assert.equal(payload.session_id, 'sesi-1');
    assert.equal(payload.skill, 'ringkasan');
    assert.deepEqual(payload.proposed_actions, []);
    assert.deepEqual(payload.citations, []);
    assert.equal(payload.route.tier, 1);
    assert.equal(payload.usage.charged, 1);
    assert.equal(payload.usage.quota.app_day_remaining, 399);
    assert.equal(payload.usage.quota.tenant_day_remaining, 199);
  } finally {
    await srv.close();
  }
});

test('chat hub Tier 3 charge 3', async () => {
  const srv = await startHubTestServer({
    runner: async () => ({
      message: 'Rencana agentik selesai.',
      tier: 3 as const,
      tierLabel: 'Tier 3 Agentik',
      rerouted: false,
      citations: [],
    }),
  });
  try {
    const body = chatBody({ route: { tier: 3 } });
    const res = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'chat-tier3' }),
      body,
    });
    assert.equal(res.status, 200);
    const payload = await res.json();
    assert.equal(payload.usage.charged, 3);
    assert.equal(payload.usage.quota.user_day_remaining, 47);
  } finally {
    await srv.close();
  }
});

test('stream hub: urutan event meta token citations proposed_actions done', async () => {
  const srv = await startHubTestServer();
  try {
    const body = chatBody();
    const res = await fetch(`${srv.base}/chat/stream`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'stream-1' }),
      body,
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /text\/event-stream/);
    const text = await res.text();
    const events = [...text.matchAll(/^event: (.+)$/gm)].map((m) => m[1]);
    assert.deepEqual(events, ['meta', 'token', 'citations', 'proposed_actions', 'done']);
    assert.match(text, /Halo nawak/);
  } finally {
    await srv.close();
  }
});

test('konteks terlalu luas dan skill asing ditolak 422', async () => {
  const srv = await startHubTestServer();
  try {
    const broad = chatBody({
      context: {
        kind: 'selected_records',
        data: [{ nama: 'Warga', nik: '1234567890123456' }],
      },
    });
    const broadRes = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(broad, { idempotencyKey: 'broad-1' }),
      body: broad,
    });
    assert.equal(broadRes.status, 422);
    assert.equal((await broadRes.json()).error.code, 'CONTEXT_TOO_BROAD');

    const many = chatBody({
      context: { kind: 'selected_records', data: Array.from({ length: 51 }, () => ({})) },
    });
    const manyRes = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(many, { idempotencyKey: 'broad-2' }),
      body: many,
    });
    assert.equal(manyRes.status, 422);
    assert.equal((await manyRes.json()).error.code, 'CONTEXT_TOO_BROAD');

    const unknown = chatBody({ skill: 'studio-builder' });
    const unknownRes = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(unknown, { idempotencyKey: 'skill-1' }),
      body: unknown,
    });
    assert.equal(unknownRes.status, 422);
    assert.equal((await unknownRes.json()).error.code, 'VALIDATION_ERROR');
  } finally {
    await srv.close();
  }
});

test('capabilities dan usage menunjukkan scope, skill, sisa kuota', async () => {
  const srv = await startHubTestServer();
  try {
    const cap = await fetch(`${srv.base}/capabilities?user_id=user-1`, {
      headers: signedHeaders(''),
    });
    assert.equal(cap.status, 200);
    const capBody = await cap.json();
    assert.equal(capBody.app_id, 'wargakita');
    assert.deepEqual(capBody.scopes, ['chat', 'chat:stream', 'research']);
    assert.ok(capBody.skills.some((s: { id: string }) => s.id === 'draf-surat-dokumen'));
    assert.ok(!capBody.skills.some((s: { id: string }) => /studio|clone/i.test(s.id)));
    assert.equal(capBody.quota.user_day_remaining, 50);
    assert.equal(capBody.limits.chat_app_day, 400);
    assert.equal(capBody.limits.research_charge, 5);
    assert.equal(capBody.limits.research_quota_pool, 'shared');
    assert.ok(capBody.skills.some((s: { id: string }) => s.id === 'riset-web'));
    assert.ok(
      capBody.surfaces.some(
        (s: { id: string; enabled: boolean; granted: boolean }) =>
          s.id === 'research' && s.enabled && s.granted
      )
    );

    const usage = await fetch(`${srv.base}/usage?user_id=user-1`, {
      headers: signedHeaders(''),
    });
    assert.equal(usage.status, 200);
    const usageBody = await usage.json();
    assert.equal(usageBody.used.app, 0);
    assert.equal(usageBody.quota.tenant_day_remaining, 200);
  } finally {
    await srv.close();
  }
});

test('regresi BFF lama: health BFF tetap menjawab', async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/bff/v1', createBffRouter());
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    const res = await fetch(`http://127.0.0.1:${port}/api/bff/v1/health`);
    assert.equal(res.status, 200);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
