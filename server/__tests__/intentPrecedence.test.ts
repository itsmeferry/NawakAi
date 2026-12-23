import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectCanvasLearningIntent,
  heuristicPlan,
} from '../reasoningEngine.ts';
import { detectModeLocally } from '../orchestrator.ts';

describe('presedensi intent canvas/learning', () => {
  it('memproduksi canvas dan learning dari heuristik', () => {
    assert.equal(heuristicPlan({ prompt: 'Tulis draf surat undangan resmi' }).intent, 'canvas');
    assert.equal(heuristicPlan({ prompt: 'Buatkan artikel panjang tentang kopi' }).intent, 'canvas');
    assert.equal(heuristicPlan({ prompt: 'Ajarkan dasar pecahan untuk pemula' }).intent, 'learning');
    assert.equal(heuristicPlan({ prompt: 'Buatkan kuis latihan soal matematika' }).intent, 'learning');
    assert.equal(heuristicPlan({ prompt: 'Jelaskan konsep inflasi dengan contoh' }).intent, 'learning');
  });

  it('media dan riset eksplisit menang atas canvas/learning', () => {
    assert.equal(heuristicPlan({ prompt: 'Buatkan gambar poster surat undangan' }).intent, 'image');
    assert.equal(heuristicPlan({ prompt: 'Ajari saya berita terbaru hari ini, cari di web' }).intent, 'research');
    assert.equal(heuristicPlan({ prompt: 'Buatkan PDF draf surat undangan' }).intent, 'pdf');
    assert.equal(heuristicPlan({ prompt: 'Buat checklist rencana belajar 7 hari' }).intent, 'task_plan');
  });

  it('sapaan dan chat ringan tetap chat', () => {
    assert.equal(heuristicPlan({ prompt: 'Halo nawak, apa kabar?' }).intent, 'chat');
    assert.equal(heuristicPlan({ prompt: 'Ide makan siang sehat apa ya?' }).intent, 'chat');
    assert.equal(detectCanvasLearningIntent('Halo, selamat pagi'), null);
  });

  it('lantai mode: canvas/learning kuat thinking, learning lemah cepat', () => {
    assert.deepEqual(detectModeLocally('Tulis draf proposal usaha kedai kopi'), {
      mode: 'thinking_agent',
      intent: 'canvas',
    });
    assert.deepEqual(detectModeLocally('Ajarkan cara kerja fotosintesis langkah demi langkah'), {
      mode: 'thinking_agent',
      intent: 'learning',
    });
    assert.deepEqual(detectModeLocally('Jelaskan konsep inflasi secara singkat'), {
      mode: 'fast_agent',
      intent: 'learning',
    });
    assert.equal(detectModeLocally('Riset berita terbaru baterai EV').intent, 'research');
  });
});
