import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildVideoSubmitRequest,
  extractVideoResult,
  resolveVideoProviderKind,
} from '../videoPipeline.ts';

const base = {
  baseUrl: '',
  apiKey: 'kunci-uji',
  model: 'model-uji',
  prompt: 'kucing berlari',
  durationSec: 5,
  aspectRatio: '9:16' as const,
};

test('jenis provider tidak dikenal jatuh ke generic', () => {
  assert.equal(resolveVideoProviderKind('FAL'), 'fal');
  assert.equal(resolveVideoProviderKind('replicate'), 'replicate');
  assert.equal(resolveVideoProviderKind('lainnya'), 'generic');
});

test('request fal memakai queue + header Key', () => {
  const req = buildVideoSubmitRequest({ ...base, kind: 'fal', model: 'fal-ai/wan/v2.2-a14b/text-to-video' });
  assert.equal(req.url, 'https://queue.fal.run/fal-ai/wan/v2.2-a14b/text-to-video');
  assert.equal(req.headers.Authorization, 'Key kunci-uji');
  assert.equal(req.body.aspect_ratio, '9:16');
});

test('request replicate membungkus input', () => {
  const req = buildVideoSubmitRequest({ ...base, kind: 'replicate', model: 'wan-video/wan-2.7-t2v' });
  assert.equal(req.url, 'https://api.replicate.com/v1/models/wan-video/wan-2.7-t2v/predictions');
  assert.equal(req.headers.Authorization, 'Bearer kunci-uji');
  assert.deepEqual((req.body.input as Record<string, unknown>).prompt, 'kucing berlari');
});

test('request generic tetap kompatibel lama', () => {
  const req = buildVideoSubmitRequest({ ...base, kind: 'generic', baseUrl: 'https://contoh.test/v1' });
  assert.equal(req.url, 'https://contoh.test/v1/videos/generations');
  assert.equal(req.body.model, 'model-uji');
});

test('ekstraksi hasil fal/replicate/generic', () => {
  assert.equal(extractVideoResult({ video: { url: 'https://a.test/v.mp4' } }).url, 'https://a.test/v.mp4');
  assert.equal(extractVideoResult({ output: ['https://b.test/v.mp4'] }).url, 'https://b.test/v.mp4');
  const fal = extractVideoResult({ request_id: 'r1', status_url: 'https://q.test/s', response_url: 'https://q.test/r' });
  assert.equal(fal.jobId, 'r1');
  assert.equal(fal.responseUrl, 'https://q.test/r');
  const rep = extractVideoResult({ id: 'p1', status: 'processing', urls: { get: 'https://api.test/p1' } });
  assert.equal(rep.statusUrl, 'https://api.test/p1');
  assert.equal(rep.state, 'processing');
});
