import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeAgentRoute, tierFromExecutionMode } from '../agentRoute.ts';

test('branch/endpoint milik endpoint nyata, bukan klaim klien', () => {
  const route = sanitizeAgentRoute(
    { surface: 'Voice', tier: 'agentic_full', branch: 'video', via: 'direct', endpoint: 'https://evil.example' },
    { surface: 'Ngobrol', tier: 'fast_agent', branch: 'chat' }
  );
  assert.equal(route.via, 'bff');
  assert.equal(route.branch, 'chat');
  assert.equal(route.endpoint, '/chat/completions');
  // surface Voice + branch chat: label NawakVoice, bukan Ngobrol
  assert.match(route.label, /NawakAgent · Tier 3 Agentik · NawakVoice · BFF/);
});

test('route tak dikenal jatuh ke fallback endpoint', () => {
  const route = sanitizeAgentRoute(
    { surface: 'Mars', tier: 'turbo', branch: 'teleport' },
    { surface: 'Studio', tier: 'agentic_full', branch: 'studio' }
  );
  assert.deepEqual(route, {
    surface: 'Studio',
    tier: 'agentic_full',
    branch: 'studio',
    via: 'bff',
    endpoint: '/orchestrator/stream',
    label: 'NawakAgent · Tier 3 Agentik · Studio · BFF',
    requestedRoute: {
      surface: 'Studio',
      tier: 'agentic_full',
      branch: 'studio',
      endpoint: null,
    },
    rerouted: false,
  });
});

test('forceTier: tier aktual orchestrator menang, clone = Tier 3, surface asal dipertahankan', () => {
  assert.equal(tierFromExecutionMode('nawak_clone_11_stage'), 'agentic_full');
  const route = sanitizeAgentRoute(
    { surface: 'Voice', tier: 'thinking_agent', branch: 'chat' },
    { surface: 'Ngobrol', tier: tierFromExecutionMode('nawak_clone_11_stage'), branch: 'chat' },
    { forceTier: true, endpoint: '/orchestrator/run' }
  );
  assert.equal(route.surface, 'Voice');
  assert.equal(route.tier, 'agentic_full');
  assert.equal(route.endpoint, '/orchestrator/run');
  assert.match(route.label, /Tier 3 Agentik · NawakVoice · BFF/);
});

test('riset echo endpoint nyata dan tier dipaksa Tier 3', () => {
  const route = sanitizeAgentRoute(
    { surface: 'Voice', tier: 'fast_agent', branch: 'research' },
    { surface: 'Ngobrol', tier: 'agentic_full', branch: 'research' },
    { forceTier: true, endpoint: '/research/search' }
  );
  assert.deepEqual(route, {
    surface: 'Voice',
    tier: 'agentic_full',
    branch: 'research',
    via: 'bff',
    endpoint: '/research/search',
    label: 'NawakAgent · Tier 3 Agentik · Riset · BFF',
    requestedRoute: {
      surface: 'Voice',
      tier: 'fast_agent',
      branch: 'research',
      endpoint: null,
    },
    rerouted: true,
    rerouteReason: 'tier:fast_agent→agentic_full',
  });
});
