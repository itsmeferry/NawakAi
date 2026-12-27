import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  normalizeExecutionMode,
  resolveActualAgentRoute,
  resolveAgentRoute,
} from '../services/agentRoute';

test('route media selalu lewat BFF dengan label tier jelas', () => {
  const image = resolveAgentRoute({ surface: 'Ngobrol', tier: 'fast_agent', toolMode: 'image' });
  assert.equal(image.branch, 'image');
  assert.equal(image.via, 'bff');
  assert.equal(image.endpoint, '/images/generate');
  assert.match(image.label, /NawakAgent · Tier 1 Cepat · NawakImage · BFF/);

  const video = resolveAgentRoute({ surface: 'Voice', tier: 'agentic_full', toolMode: 'video' });
  assert.equal(video.branch, 'video');
  assert.equal(video.endpoint, '/videos/generate');
  assert.match(video.label, /Tier 3 Agentik · NawakVideo/);
});

test('permukaan menentukan branch bawaan', () => {
  assert.equal(resolveAgentRoute({ surface: 'Studio', tier: 'agentic_full' }).branch, 'studio');
  assert.equal(resolveAgentRoute({ surface: 'Voice', tier: 'fast_agent' }).branch, 'voice');
  assert.equal(resolveAgentRoute({ surface: 'Ngobrol', tier: 'thinking_agent' }).branch, 'chat');
});

test('tidak ada bypass eksekusi langsung di Studio/Voice', () => {
  const studio = readFileSync(
    fileURLToPath(new URL('../components/StudioWorkspaceView.tsx', import.meta.url)),
    'utf8'
  );
  const voice = readFileSync(
    fileURLToPath(new URL('../services/voiceStreamEngine.ts', import.meta.url)),
    'utf8'
  );
  assert.equal(studio.includes('requestOmniRouteChatCompletions'), false);
  assert.equal(studio.includes('/api/gemini/stream'), false);
  assert.equal(voice.includes('endpoints.chatCompletionsUrl'), false);
  assert.equal(voice.includes('/api/gemini/stream'), false);
});


test('stream Studio/Voice memakai helper BFF ber-auth dan executionMode terisi', () => {
  const studio = readFileSync(fileURLToPath(new URL('../components/StudioWorkspaceView.tsx', import.meta.url)), 'utf8');
  const voice = readFileSync(fileURLToPath(new URL('../services/voiceStreamEngine.ts', import.meta.url)), 'utf8');
  const omni = readFileSync(fileURLToPath(new URL('../services/omnirouteService.ts', import.meta.url)), 'utf8');
  assert.ok(studio.includes('fetchBffStream'));
  assert.ok(studio.includes('isApprovalBlocked'));
  assert.ok(voice.includes("fetchBffStream('/chat/stream'"));
  assert.ok(voice.includes('executionMode: voiceRoute.executionMode'));
  assert.ok(omni.includes("destination: 'STUDIO'"));
  assert.equal(omni.includes('executionMode?:'), false);
});

test('tier aktual orchestrator menang atas tebakan klien, clone = Tier 3', () => {
  assert.equal(normalizeExecutionMode('nawak_clone_11_stage'), 'agentic_full');
  assert.equal(normalizeExecutionMode('agentic_full', 'thinking_agent'), 'agentic_full');
  assert.equal(normalizeExecutionMode('aneh', 'thinking_agent'), 'thinking_agent');
  const actual = resolveActualAgentRoute({
    route: resolveAgentRoute({ surface: 'Ngobrol', tier: 'thinking_agent', branch: 'chat' }),
    executionMode: 'nawak_clone_11_stage',
    surface: 'Voice',
    branch: 'chat',
    endpoint: '/orchestrator/run',
    fallbackTier: 'thinking_agent',
  });
  assert.equal(actual.tier, 'agentic_full');
  assert.equal(actual.surface, 'Voice');
  assert.match(actual.label, /Tier 3 Agentik · NawakVoice · BFF/);
});

test('surface Voice eksplisit di tugas suara, riset, Studio, dan Settings jujur', () => {
  const read = (rel: string) =>
    readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
  const voiceView = read('../components/VoiceView.tsx');
  const omni = read('../services/omnirouteService.ts');
  const voice = read('../services/voiceStreamEngine.ts');
  const studio = read('../components/StudioWorkspaceView.tsx');
  const bff = read('../services/bffClient.ts');
  const settings = read('../components/SettingsViews.tsx');
  assert.ok(voiceView.includes("originSurface: 'Voice'"));
  assert.ok(omni.includes('surface: originSurface'));
  assert.ok(omni.includes('normalizeExecutionMode('));
  assert.ok(omni.includes("endpoint: '/research/search'"));
  assert.equal(omni.includes("surface: 'Ngobrol'"), false);
  assert.ok(voice.includes("surface: 'Voice'"));
  assert.ok(voice.includes('normalizeExecutionMode(result.executionMode'));
  assert.ok(studio.includes('executionMode: actualExecutionMode'));
  assert.ok(studio.includes('executionMode: finalExecutionMode'));
  assert.ok(bff.includes('surface?: AgentSurface'));
  assert.ok(bff.includes('route?: AgentRouteMeta'));
  // Toggle label-only dicabut: tidak ada klaim fallback/lokal dari toggle.
  assert.equal(settings.includes('omniRouteEnabled'), false);
  assert.equal(settings.includes('Smart Routing OmniRoute'), false);
  assert.equal(settings.includes('MCP Tools'), false);
  assert.equal(settings.includes('Fallback Mode'), false);
  assert.equal(settings.includes('cadangan lokal'), false);
});
