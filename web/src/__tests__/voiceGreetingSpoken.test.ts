import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const voiceView = readFileSync(new URL('../components/VoiceView.tsx', import.meta.url), 'utf8');

test('sapaan idle NawakVoice diucapkan, bukan cuma teks hero', () => {
  const start = voiceView.indexOf('const handleStartLiveCall');
  const end = voiceView.indexOf('const handleEndSession', start);
  const body = voiceView.slice(start, end);
  assert.match(body, /enqueue\(combo\.greeting\)/);
  assert.match(body, /markStreamComplete\(\)/);
  assert.match(body, /onDrain[\s\S]*startListeningSessionRef\.current\(\)/);
  // Speaker mati tetap langsung dengar, tanpa memaksa suara.
  assert.match(body, /if \(!speakerOnRef\.current\)/);
});
