import assert from 'node:assert/strict';
import test from 'node:test';
import { executeTool, getTool } from '../toolRegistry.ts';
import { evaluateToolPermission } from '../toolPermission.ts';
import { createWorkspace, resetStudioWorkspaceForTest } from '../studioWorkspace.ts';
import { resetStudioWorkerForTest } from '../studioWorker.ts';

test('T4 studio-build ask, tamu/tier/hub deny, preview+status allow', () => {
  const build = getTool('studio-build')!;
  assert.equal(build.requiresApproval, true);
  assert.equal(evaluateToolPermission(build, { role: 'member', tier: 'agentic_full' }).effect, 'ask');
  assert.equal(evaluateToolPermission(build, { role: 'guest' }).effect, 'deny');
  assert.equal(evaluateToolPermission(build, { role: 'member', tier: 'fast_agent' }).effect, 'deny');
  assert.equal(evaluateToolPermission(build, { role: 'member', surface: 'hub' }).effect, 'deny');
  assert.equal(evaluateToolPermission(getTool('studio-preview-patch')!, {}).effect, 'allow');
  assert.equal(evaluateToolPermission(getTool('studio-job-status')!, {}).effect, 'allow');
});

test('T4 build tanpa worker jujur waiting_worker tanpa charge, status terbaca', async () => {
  resetStudioWorkspaceForTest(); resetStudioWorkerForTest();
  delete process.env.STUDIO_WORKER_TOKEN;
  const ws = await createWorkspace({ userId: 'user-t4', name: 'Proyek T4', files: [{ path: 'src/a.ts', language: 'typescript', content: 'export const a = 1;' }] });
  assert.equal(ws.ok, true);
  const id = ws.ok ? ws.value.workspace.id : '';
  const belumSetuju = await executeTool('studio-build', { workspaceId: id }, { userId: 'user-t4', permission: { role: 'member', tier: 'agentic_full' } });
  assert.equal(belumSetuju.ok, false);
  if (!belumSetuju.ok) assert.equal(belumSetuju.error.code, 'TOOL_APPROVAL_REQUIRED');
  const out = await executeTool('studio-build', { workspaceId: id }, { userId: 'user-t4', approved: true, permission: { role: 'member', tier: 'agentic_full' } });
  assert.equal(out.ok, true);
  const result = out.ok ? out.result as Record<string, unknown> : {};
  assert.equal(result.status, 'waiting_worker');
  assert.equal(result.charged, false);
  assert.equal(result.workerConfigured, false);
  const status = await executeTool('studio-job-status', { jobId: String(result.jobId) }, { userId: 'user-t4' });
  assert.equal(status.ok, true);
  const st = status.ok ? status.result as Record<string, unknown> : {};
  assert.equal(st.status, 'waiting_worker');
  const preview = await executeTool('studio-preview-patch', { workspaceId: id, patch: { summary: 'Ubah a', files: [{ path: 'src/a.ts', action: 'patch', find: 'a = 1', replace: 'a = 2' }], commands: [], notes: [] } }, { userId: 'user-t4' });
  assert.equal(preview.ok, true);
});
