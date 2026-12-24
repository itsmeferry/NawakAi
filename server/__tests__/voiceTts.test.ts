import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VOICE_COMBOS,
  cleanSpokenText,
  elevenLabsModel,
  resolveVoiceId,
  synthesizeVoice,
  ttsCacheKey,
} from '../voiceTts.ts';

test('matriks 9 kombinasi sesuai panduan karakter suara', () => {
  assert.equal(VOICE_COMBOS.nadia.santai.rate, 0.98);
  assert.equal(VOICE_COMBOS.nadia.fokus.pitch, 1.0);
  assert.equal(VOICE_COMBOS.arga.malam.volume, 0.8);
  assert.equal(VOICE_COMBOS.sena.malam.rate, 0.82);
  assert.match(VOICE_COMBOS.sena.malam.greeting, /Sudah malam/);
  assert.equal(Object.keys(VOICE_COMBOS).length, 3);
});

test('teks lisan anti-AI: format visual dan basa-basi robot dibuang', () => {
  const cleaned = cleanSpokenText(
    '**Tentu saja**, saya dapat membantu Anda dengan hal tersebut. Sebagai AI, lihat https://contoh.id/x #penting 😀 Apakah ada hal lain yang bisa saya bantu hari ini?'
  );
  assert.ok(!cleaned.includes('*'));
  assert.ok(!cleaned.includes('https://'));
  assert.ok(!/sebagai AI/i.test(cleaned));
  assert.ok(!/hal lain yang bisa saya bantu/i.test(cleaned));
});

test('kunci cache stabil untuk teks sama, beda untuk suara/gaya', () => {
  const base = {
    text: 'Halo... apa kabar?',
    voice: 'nadia' as const,
    style: 'santai' as const,
    voiceId: 'v1',
    model: 'eleven_flash_v2_5',
    combo: VOICE_COMBOS.nadia.santai,
  };
  assert.equal(ttsCacheKey(base), ttsCacheKey({ ...base, text: '  halo...   apa kabar? ' }));
  assert.notEqual(ttsCacheKey(base), ttsCacheKey({ ...base, voice: 'arga' }));
  assert.notEqual(
    ttsCacheKey(base),
    ttsCacheKey({ ...base, style: 'malam', combo: VOICE_COMBOS.nadia.malam })
  );
});

test('generate sekali lalu cache memori untuk kalimat yang sama', async () => {
  process.env.ELEVENLABS_API_KEY = 'test-key';
  let calls = 0;
  const fetchImpl = (async () => {
    calls += 1;
    return new Response(new Uint8Array([0xff, 0xfb, 1, 2, 3]), { status: 200 });
  }) as typeof fetch;
  const first = await synthesizeVoice({ text: 'Kalimat uji cache suara.', voice: 'nadia', style: 'santai', fetchImpl });
  const second = await synthesizeVoice({ text: 'kalimat uji cache suara.', voice: 'nadia', style: 'santai', fetchImpl });
  assert.equal(first.cache, 'generated');
  assert.equal(second.cache, 'memory');
  assert.equal(calls, 1);
  delete process.env.ELEVENLABS_API_KEY;
});

import { azureVoiceName, buildAzureSsml, hasAzureSpeechConfig } from '../voiceTts.ts';

test('SSML Azure: Gadis untuk Nadia/Sena, Ardi untuk Arga, prosody panduan', () => {
  assert.equal(azureVoiceName('nadia'), 'id-ID-GadisNeural');
  assert.equal(azureVoiceName('sena'), 'id-ID-GadisNeural');
  assert.equal(azureVoiceName('arga'), 'id-ID-ArdiNeural');
  const ssml = buildAzureSsml('Sudah malam... pelan-pelan ya & tenang.', 'sena', VOICE_COMBOS.sena.malam);
  assert.match(ssml, /id-ID-GadisNeural/);
  assert.match(ssml, /rate="-18%"/);
  assert.match(ssml, /pitch="-0\.53st"/);
  assert.match(ssml, /volume="78"/);
  assert.match(ssml, /<break time="400ms"\/>/);
  assert.match(ssml, /&amp;/);
});

test('ElevenLabs kuota habis -> Azure generate lalu masuk cache yang sama', async () => {
  process.env.ELEVENLABS_API_KEY = 'test-key';
  process.env.AZURE_SPEECH_KEY = 'azure-key';
  process.env.AZURE_SPEECH_REGION = 'southeastasia';
  assert.equal(hasAzureSpeechConfig(), true);
  const urls: string[] = [];
  const fetchImpl = (async (url: string) => {
    urls.push(String(url));
    if (String(url).includes('elevenlabs')) return new Response('quota', { status: 429 });
    return new Response(new Uint8Array([0xff, 0xfb, 9, 9]), { status: 200 });
  }) as typeof fetch;
  const first = await synthesizeVoice({ text: 'Kalimat cadangan Azure.', voice: 'arga', style: 'malam', fetchImpl });
  assert.equal(first.provider, 'azure');
  assert.equal(first.cache, 'generated');
  const second = await synthesizeVoice({ text: 'Kalimat cadangan Azure.', voice: 'arga', style: 'malam', fetchImpl });
  assert.equal(second.cache, 'memory');
  assert.equal(second.provider, 'azure');
  assert.equal(urls.length, 2); // cache dicek pertama: tidak ada generate ulang
  assert.match(urls[1], /southeastasia\.tts\.speech\.microsoft\.com/);
  delete process.env.ELEVENLABS_API_KEY;
  delete process.env.AZURE_SPEECH_KEY;
  delete process.env.AZURE_SPEECH_REGION;
});

test('kedua provider gagal + cache kosong -> error jujur untuk fallback perangkat', async () => {
  process.env.ELEVENLABS_API_KEY = 'test-key';
  process.env.AZURE_SPEECH_KEY = 'azure-key';
  process.env.AZURE_SPEECH_REGION = 'southeastasia';
  const fetchImpl = (async () => new Response('habis', { status: 429 })) as typeof fetch;
  await assert.rejects(
    synthesizeVoice({ text: 'Kalimat tanpa provider sama sekali.', voice: 'nadia', style: 'fokus', fetchImpl }),
    /Semua provider suara gagal/
  );
  delete process.env.ELEVENLABS_API_KEY;
  delete process.env.AZURE_SPEECH_KEY;
  delete process.env.AZURE_SPEECH_REGION;
});

test('bawaan suara natural: multilingual_v2 + Matilda/Charlie/River', () => {
  delete process.env.ELEVENLABS_MODEL;
  delete process.env.ELEVENLABS_VOICE_NADIA;
  assert.equal(elevenLabsModel(), 'eleven_multilingual_v2');
  assert.equal(resolveVoiceId('nadia'), 'XrExE9yKIg1WjnnlVkGX');
  assert.equal(resolveVoiceId('arga'), 'IKne3meq5aSn9XLyUdCD');
  assert.equal(resolveVoiceId('sena'), 'SAz9YHcvj6GT2YYXdXww');
});
