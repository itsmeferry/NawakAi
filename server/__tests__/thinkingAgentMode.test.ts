import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { detectModeLocally, hasThinkingCues } from '../orchestrator.ts';

describe('NawakAi Mode Berpikir (thinking_agent) di server', () => {
  it('keeps light chat on fast_agent', () => {
    assert.deepEqual(detectModeLocally('Halo nawak, apa kabar hari ini?'), {
      mode: 'fast_agent',
      intent: 'ngobrol',
    });
  });

  it('routes comparison and decision prompts to thinking_agent', () => {
    const detected = detectModeLocally(
      'Bandingkan kelebihan dan kekurangan sewa atau beli rumah, mana yang lebih baik?'
    );
    assert.equal(detected.mode, 'thinking_agent');
    assert.equal(detected.intent, 'ngobrol');
  });

  it('routes explicit @Berpikir mention to thinking_agent', () => {
    assert.equal(
      detectModeLocally('@Berpikir apakah membuka kedai kedua layak tahun ini?').mode,
      'thinking_agent'
    );
    assert.equal(hasThinkingCues('@thinking pertimbangkan opsi ini'), true);
  });

  it('keeps live research and studio work on agentic_full', () => {
    assert.equal(
      detectModeLocally('Riset mendalam dan bandingkan berita baterai EV terbaru').mode,
      'agentic_full'
    );
    assert.equal(
      detectModeLocally('Buatkan aplikasi kasir Android untuk toko saya').mode,
      'agentic_full'
    );
  });
});
