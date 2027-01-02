import assert from 'node:assert/strict';
import test from 'node:test';
import { executeTool, getTool, listTools, validateToolInput } from '../toolRegistry.ts';

test('registry lengkap, id unik, status jujur', () => {
  const tools = listTools();
  assert.deepEqual(
    tools.map((t) => [t.id, t.status]),
    [
      ['riset-web', 'aktif'],
      ['hub-create-event', 'terdaftar'],
      ['hub-record-cash-tx', 'terdaftar'],
      ['buat-gambar', 'terdaftar'],
      ['buat-dokumen', 'terdaftar'],
      ['suara-tts', 'terdaftar'],
      ['skill-mention', 'terdaftar'],
      ['buat-video', 'blueprint'],
      ['studio-list-files', 'aktif'],
      ['studio-read-file', 'aktif'],
      ['studio-search-files', 'aktif'],
      ['studio-apply-patch', 'aktif'],
      ['studio-preview-patch', 'aktif'],
      ['studio-build', 'aktif'],
      ['studio-job-status', 'aktif'],
    ]
  );
  assert.equal(new Set(tools.map((t) => t.id)).size, tools.length);
  for (const tool of tools) {
    assert.ok(tool.label.length > 0);
    assert.ok(tool.description.length > 0);
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.ok(tool.scopes.length > 0);
  }
  // Metadata publik tidak membawa executor.
  assert.equal('executor' in tools[0], false);
  assert.equal(getTool('tidak-ada'), null);
});

test('flag baca-saja, approval, dan kuota per tool', () => {
  const riset = getTool('riset-web')!;
  assert.equal(riset.readOnly, true);
  assert.equal(riset.requiresApproval, false);
  assert.equal(riset.quotaKind, 'research');
  assert.equal(riset.quotaCost, 1);

  const gambar = getTool('buat-gambar')!;
  assert.equal(gambar.readOnly, false);
  // Approval otomatis 0.13 tahap 4: tanpa UI Setujui/Tolak.
  assert.equal(gambar.requiresApproval, false);
  assert.equal(gambar.quotaKind, 'image');

  const video = getTool('buat-video')!;
  assert.equal(video.status, 'blueprint');
  assert.equal(video.requiresApproval, true);
});

test('validasi skema riset: valid dan invalid tanpa menggemakan nilai', () => {
  const riset = getTool('riset-web')!;
  assert.equal(validateToolInput(riset, { query: 'harga beras hari ini' }).ok, true);

  const kosong = validateToolInput(riset, {});
  assert.equal(kosong.ok, false);
  if (!kosong.ok) assert.match(kosong.issues.join(' '), /query wajib/);

  const pendek = validateToolInput(riset, { query: 'ab' });
  assert.equal(pendek.ok, false);

  const asing = validateToolInput(riset, { query: 'pertanyaan valid', rahasia: 'nilai-sensitif' });
  assert.equal(asing.ok, false);
  if (!asing.ok) {
    assert.match(asing.issues.join(' '), /rahasia tidak dikenal/);
    assert.doesNotMatch(asing.issues.join(' '), /nilai-sensitif/);
  }

  const salahTipe = validateToolInput(riset, { query: 123 });
  assert.equal(salahTipe.ok, false);
});

test('execute riset memakai executor yang ada dan pagar kuota', async () => {
  const guardCalls: unknown[] = [];
  const result = await executeTool(
    'riset-web',
    { query: 'jadwal kereta Jakarta Bandung' },
    { req: { auth: { sub: 'user-1' }, ip: '127.0.0.1' }, userId: 'user-1' },
    {
      guard: async (req, opts) => {
        guardCalls.push([req.auth?.sub, opts]);
        return { ok: true };
      },
      researchExecutor: async ({ userId, query }) => ({
        query,
        summary: `Ringkasan untuk ${userId}`,
        citations: [
          { title: 'Sumber', url: 'https://example.com/a', domain: 'example.com', snippet: 'isi', verified: true },
        ],
        routeSource: 'bing-rss',
      }),
    }
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    const payload = result.result as { summary: string; citations: unknown[]; routeSource: string };
    assert.equal(payload.summary, 'Ringkasan untuk user-1');
    assert.equal(payload.citations.length, 1);
    assert.equal(payload.routeSource, 'bing-rss');
  }
  assert.deepEqual(guardCalls, [
    ['user-1', { scope: 'tool-riset-web', quotaKind: 'research', consumeQuota: true }],
  ]);
});

test('execute riset berhenti saat pagar kuota menolak', async () => {
  let executorCalled = false;
  const result = await executeTool(
    'riset-web',
    { query: 'pertanyaan valid' },
    { req: { auth: { sub: 'user-1' } } },
    {
      guard: async () => ({
        ok: false,
        status: 429,
        body: { error: 'QUOTA_EXCEEDED', message: 'Kuota harian riset tercapai.' },
      }),
      researchExecutor: async ({ query }) => {
        executorCalled = true;
        return { query, summary: '', citations: [], routeSource: 'local-safe' };
      },
    }
  );
  assert.equal(executorCalled, false);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, 'QUOTA_EXCEEDED');
    assert.equal(result.error.status, 429);
  }
});

test('tool terdaftar/blueprint tidak bisa dieksekusi diam-diam', async () => {
  const gambar = await executeTool('buat-gambar', { prompt: 'kucing burgundy' }, { approved: true });
  assert.equal(gambar.ok, false);
  if (!gambar.ok) {
    assert.equal(gambar.error.code, 'TOOL_NOT_CONNECTED');
    assert.equal(gambar.error.status, 501);
  }

  const video = await executeTool('buat-video', { prompt: 'video kucing' }, { approved: true });
  assert.equal(video.ok, false);
  if (!video.ok) assert.equal(video.error.code, 'TOOL_BLUEPRINT');

  const asing = await executeTool('tool-asing', {}, {});
  assert.equal(asing.ok, false);
  if (!asing.ok) assert.equal(asing.error.status, 404);
});

test('error executor tidak membocorkan detail internal', async () => {
  const result = await executeTool(
    'riset-web',
    { query: 'pertanyaan valid' },
    {},
    {
      researchExecutor: async () => {
        throw new Error('kunci-rahasia-12345');
      },
    }
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, 'TOOL_EXECUTION_FAILED');
    assert.doesNotMatch(result.error.message, /kunci-rahasia/);
  }
});
