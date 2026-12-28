import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildVoiceInterviewInstruction,
  detectVoiceInterviewSignal,
} from '../services/voiceInterview.ts';
import { getSkillById } from '../data/skillRegistry.ts';
import { NAWAK_MENTION_SKILLS } from '../components/SkillMentionPopover.tsx';

test('interview NawakVoice: perintah mulai terdeteksi', () => {
  assert.equal(detectVoiceInterviewSignal('Mulai latihan wawancara untuk posisi kasir'), 'start');
  assert.equal(detectVoiceInterviewSignal('latihan interview dong'), 'start');
  assert.equal(detectVoiceInterviewSignal('@Wawancara posisi admin'), 'start');
  assert.equal(detectVoiceInterviewSignal('simulasi wawancara kerja'), 'start');
});

test('interview NawakVoice: perintah selesai terdeteksi, chat biasa tidak', () => {
  assert.equal(detectVoiceInterviewSignal('selesai wawancara'), 'end');
  assert.equal(detectVoiceInterviewSignal('akhiri interview ya'), 'end');
  assert.equal(detectVoiceInterviewSignal('Halo apa kabar'), null);
  assert.equal(detectVoiceInterviewSignal('buatkan gambar kucing'), null);
  assert.equal(detectVoiceInterviewSignal(''), null);
});

test('interview NawakVoice: instruksi satu pertanyaan + skor, penutup ringkasan', () => {
  const opening = buildVoiceInterviewInstruction({ questionNumber: 1 });
  assert.match(opening, /SATU pertanyaan/);
  assert.match(opening, /pertanyaan wawancara pertama/);
  const next = buildVoiceInterviewInstruction({ questionNumber: 3 });
  assert.match(next, /umpan balik/);
  assert.match(next, /skor 1-10/);
  assert.match(next, /pertanyaan wawancara nomor 3/);
  const ending = buildVoiceInterviewInstruction({ questionNumber: 5, ending: true });
  assert.match(ending, /ringkasan akhir/);
  assert.match(ending, /Jangan ajukan pertanyaan wawancara baru/);
});

test('skill ke-16 Karier & Wawancara: registry voice + @Wawancara', () => {
  const entry = getSkillById('skill-karier-wawancara');
  assert.ok(entry);
  assert.equal(entry.targetSurface, 'voice');
  assert.equal(entry.reasoningIntent, 'learning');
  assert.equal(entry.templateSlug, 'nawak-karier-wawancara');
  assert.ok(NAWAK_MENTION_SKILLS.some((s) => s.tag === 'Wawancara' && !s.toolMode));
});

import {
  nextVoiceProviderMode,
  shouldUseGeneratedVoice,
} from '../services/voiceStreamEngine.ts';

test('suara interview konsisten: provider diputuskan sekali per sesi', () => {
  // Chunk pertama gagal generate -> giliran ini perangkat dan WAJIB
  // diumumkan (switched), giliran berikut dicoba lagi dari undecided.
  assert.deepEqual(nextVoiceProviderMode('undecided', false), {
    mode: 'device',
    switched: true,
  });
  assert.equal(shouldUseGeneratedVoice('device'), false);
  // Generated jalan -> tetap generated.
  assert.deepEqual(nextVoiceProviderMode('undecided', true), {
    mode: 'generated',
    switched: false,
  });
  assert.deepEqual(nextVoiceProviderMode('generated', true), {
    mode: 'generated',
    switched: false,
  });
  // Sudah generated lalu gagal -> pindah sekali dan ditandai switched
  // agar pemanggil mengumumkan, bukan diam-diam bergantian per kalimat.
  assert.deepEqual(nextVoiceProviderMode('generated', false), {
    mode: 'device',
    switched: true,
  });
  assert.deepEqual(nextVoiceProviderMode('device', true), {
    mode: 'device',
    switched: false,
  });
});
