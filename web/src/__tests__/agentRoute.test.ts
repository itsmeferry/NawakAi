import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolveAgentRoute } from '../services/agentRoute';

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
