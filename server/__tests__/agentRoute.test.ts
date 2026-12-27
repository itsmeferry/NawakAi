import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeAgentRoute } from '../agentRoute.ts';

test('branch/endpoint milik endpoint nyata, bukan klaim klien', () => {
  const route = sanitizeAgentRoute(
    { surface: 'Voice', tier: 'agentic_full', branch: 'video', via: 'direct', endpoint: 'https://evil.example' },
    { surface: 'Ngobrol', tier: 'fast_agent', branch: 'chat' }
  );
  assert.equal(route.via, 'bff');
  assert.equal(route.branch, 'chat');
  assert.equal(route.endpoint, '/chat/completions');
  assert.match(route.label, /NawakAgent · Tier 3 Agentik · Ngobrol · BFF/);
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
  });
});
