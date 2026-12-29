import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const voiceView = readFileSync(new URL('../components/VoiceView.tsx', import.meta.url), 'utf8');
const voiceCss = readFileSync(new URL('../styles/nawakvoice-v14.css', import.meta.url), 'utf8');
const speechEngine = readFileSync(new URL('../services/voiceStreamEngine.ts', import.meta.url), 'utf8');
const mediaViewer = readFileSync(new URL('../components/MediaLightboxViewer.tsx', import.meta.url), 'utf8');

test('sapaan NawakVoice diucapkan saat masuk dan saat mulai sesi', () => {
  const greeting = voiceView.slice(
    voiceView.indexOf('const speakVoiceGreeting'),
    voiceView.indexOf('const handleEndSession')
  );
  assert.match(greeting, /enqueue\(combo\.greeting\)/);
  assert.match(greeting, /markStreamComplete\(\)/);
  assert.match(greeting, /speakVoiceGreeting\(false\)/);
  assert.match(greeting, /speakVoiceGreeting\(true\)/);
  assert.match(greeting, /entryGreetingStartedRef\.current = true/);
  assert.match(greeting, /onDrain[\s\S]*startListeningSessionRef\.current\(\)/);
  // Speaker mati tetap langsung dengar saat sesi dimulai manual.
  assert.match(greeting, /if \(!speakerOnRef\.current\)/);
});

test('audio generated gagal diputar jatuh ke suara perangkat, bukan senyap', () => {
  assert.match(speechEngine, /finish\(started \? 'done' : 'failed'\)/);
  assert.match(speechEngine, /result === 'failed'[\s\S]*providerMode = 'device'/);
  assert.match(speechEngine, /onProviderSwitchCb\?\.\('device', 'unavailable'\)/);
});

test('dock mic transparan dan kartu gambar utuh bisa dibuka', () => {
  assert.match(voiceView, /className="nv14-footer/);
  assert.match(voiceCss, /\.nv14-footer \{[\s\S]*background: transparent/);
  assert.match(voiceCss, /\.nv14-stage-scroll \{[\s\S]*scroll-padding-bottom/);
  assert.match(voiceCss, /\.nv14-action-image \{[\s\S]*max-height: min\(36dvh, 340px\);[\s\S]*object-fit: contain/);
  assert.match(voiceView, /setLightboxMedia\(\{[\s\S]*type: 'image'/);
  assert.match(voiceView, /<MediaLightboxViewer media=\{lightboxMedia\}/);
  assert.doesNotMatch(voiceView, /max-w-\[260px\] rounded-xl object-cover/);
});

test('viewer gambar mendukung pinch, double-tap, wheel, drag, dan tombol zoom', () => {
  assert.match(mediaViewer, /pointersRef\.current\.size === 2/);
  assert.match(mediaViewer, /pinchRef\.current\.scale \* \(distance \/ pinchRef\.current\.distance\)/);
  assert.match(mediaViewer, /onDoubleClick/);
  assert.match(mediaViewer, /onWheel/);
  assert.match(mediaViewer, /aria-label="Perbesar gambar"/);
  assert.match(mediaViewer, /aria-label="Perkecil gambar"/);
  assert.match(mediaViewer, /Math\.max\(1, Math\.min\(4, value\)\)/);
  assert.match(mediaViewer, /translate3d\(\$\{zoomOffset\.x\}px/);
});
