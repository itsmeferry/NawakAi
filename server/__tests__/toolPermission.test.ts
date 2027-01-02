import assert from 'node:assert/strict';
import test from 'node:test';
import { executeTool, getTool, listToolsWithPermission } from '../toolRegistry.ts';
import { evaluateToolPermission, isToolOfferable } from '../toolPermission.ts';
import { researchFunctionTool } from '../toolLoop.ts';

test('tanpa konteks terdaftar: baca-saja allow, berdampak ask, blueprint deny', () => {
  const efek = Object.fromEntries(listToolsWithPermission().map((t) => [t.id, t.permission.effect]));
  assert.deepEqual(efek, {
    'riset-web': 'allow',
    'hub-create-event': 'ask',
    'hub-record-cash-tx': 'ask',
    'buat-gambar': 'ask',
    'buat-dokumen': 'ask',
    'suara-tts': 'ask',
    'skill-mention': 'ask',
    'buat-video': 'deny',
    'studio-list-files': 'allow',
    'studio-read-file': 'allow',
    'studio-search-files': 'allow',
    'studio-apply-patch': 'ask',
    'studio-preview-patch': 'allow',
    'studio-build': 'ask',
    'studio-job-status': 'allow',
  });
});

test('aturan terakhir yang cocok menang', () => {
  const gambar = getTool('buat-gambar')!;
  const rules = [
    { action: '*', effect: 'deny' as const, reason: 'semua ditolak' },
    { action: 'buat-gambar', resource: { role: 'developer' }, effect: 'allow' as const, reason: 'developer boleh' },
  ];
  assert.equal(evaluateToolPermission(gambar, { role: 'developer' }, rules).effect, 'allow');
  assert.equal(evaluateToolPermission(gambar, { role: 'user' }, rules).effect, 'deny');
  // Blueprint tidak bisa dibuka aturan mana pun.
  const video = getTool('buat-video')!;
  assert.equal(
    evaluateToolPermission(video, { role: 'developer' }, [
      { action: '*', effect: 'allow', reason: 'buka semua' },
    ]).effect,
    'deny'
  );
});

test('konteks role/tenant/surface/tier berbeda hasil berbeda', () => {
  const gambar = getTool('buat-gambar')!;
  const riset = getTool('riset-web')!;
  assert.equal(evaluateToolPermission(gambar, { role: 'user', tier: 'agentic_full' }).effect, 'allow');
  assert.equal(evaluateToolPermission(gambar, { role: 'member' }).effect, 'allow');
  assert.equal(evaluateToolPermission(getTool('buat-dokumen')!, { role: 'member', surface: 'Voice' }).effect, 'allow');
  assert.equal(evaluateToolPermission(getTool('suara-tts')!, { role: 'member' }).effect, 'allow');
  assert.equal(evaluateToolPermission(getTool('skill-mention')!, { role: 'developer' }).effect, 'allow');
  // Batasan lama tetap menang atas approval otomatis.
  assert.equal(evaluateToolPermission(gambar, { role: 'member', tier: 'fast_agent' }).effect, 'deny');
  assert.equal(evaluateToolPermission(gambar, { role: 'member', surface: 'hub', tenantId: 'rt17' }).effect, 'deny');
  assert.equal(evaluateToolPermission(getTool('buat-video')!, { role: 'member' }).effect, 'deny');
  assert.equal(evaluateToolPermission(gambar, { role: 'guest' }).effect, 'deny');
  assert.equal(evaluateToolPermission(gambar, { tier: 'fast_agent' }).effect, 'deny');
  assert.equal(evaluateToolPermission(gambar, { surface: 'hub', tenantId: 'rt17' }).effect, 'deny');
  assert.equal(evaluateToolPermission(riset, { surface: 'hub', tenantId: 'rt15' }).effect, 'allow');
  assert.equal(evaluateToolPermission(riset, { role: 'guest' }).effect, 'allow');
});

test('deny berhenti tanpa executor dan tanpa pagar kuota', async () => {
  let guardCalled = false;
  const result = await executeTool(
    'riset-web',
    { query: 'pertanyaan valid' },
    { req: { auth: { sub: 'user-1' } }, permission: { tier: 'agentic_full' } },
    {
      permissionRules: [{ action: 'riset-web', effect: 'deny', reason: 'riset dimatikan' }],
      guard: async () => {
        guardCalled = true;
        return { ok: true };
      },
      researchExecutor: async () => {
        throw new Error('executor tidak boleh jalan');
      },
    }
  );
  assert.equal(guardCalled, false);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, 'TOOL_PERMISSION_DENIED');
    assert.equal(result.error.status, 403);
    assert.equal(result.permission?.effect, 'deny');
  }
});

test('ask berhenti approval-required terstruktur; persetujuan yang sudah ada dihormati', async () => {
  const minta = await executeTool('buat-gambar', { prompt: 'kucing burgundy rahasia' }, {});
  assert.equal(minta.ok, false);
  if (!minta.ok) {
    assert.equal(minta.error.code, 'TOOL_APPROVAL_REQUIRED');
    assert.equal(minta.permission?.effect, 'ask');
    assert.equal(minta.approvalRequired?.toolId, 'buat-gambar');
    assert.equal(minta.approvalRequired?.quotaKind, 'image');
    // Ringkasan dampak tidak menggemakan isi input pengguna.
    assert.doesNotMatch(minta.approvalRequired?.impact ?? '', /rahasia/);
  }
  // User terdaftar: otomatis allow tanpa UI approval, lanjut ke
  // status jujur executor registry belum disambungkan.
  const otomatis = await executeTool(
    'buat-gambar',
    { prompt: 'kucing burgundy' },
    { permission: { role: 'member', surface: 'Ngobrol' } }
  );
  assert.equal(otomatis.ok, false);
  if (!otomatis.ok) {
    // Bukan TOOL_APPROVAL_REQUIRED: gerbang approval terlewati otomatis.
    assert.equal(otomatis.error.code, 'TOOL_NOT_CONNECTED');
  }
  const disetujui = await executeTool('buat-gambar', { prompt: 'kucing burgundy' }, { approved: true });
  assert.equal(disetujui.ok, false);
  if (!disetujui.ok) assert.equal(disetujui.error.code, 'TOOL_NOT_CONNECTED');
});

test('allow riset tetap jalan seperti tahap 2', async () => {
  const result = await executeTool(
    'riset-web',
    { query: 'jadwal kereta hari ini' },
    { permission: { tier: 'agentic_full', surface: 'Ngobrol' } },
    {
      researchExecutor: async ({ query }) => ({
        query,
        summary: 'ringkasan',
        citations: [],
        routeSource: 'bing-rss',
      }),
    }
  );
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.permission.effect, 'allow');
});

test('tool deny tidak ditawarkan ke model', () => {
  assert.equal(isToolOfferable(getTool('buat-video')!, { tier: 'agentic_full' }), false);
  assert.ok(researchFunctionTool({ tier: 'agentic_full' }));
  // Konteks yang menolak riset: loop tidak menawarkan tool apa pun.
  assert.equal(isToolOfferable(getTool('riset-web')!, { surface: 'hub' }), true);
});
