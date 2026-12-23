import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampMaxAgentLoops,
  detectModeLocally,
  hasHighImpactCues,
  hasThinkingCues,
  resolveExecutionModeFloor,
  sanitizeActiveAgents,
} from '../orchestrator.ts';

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

  it('keeps trivial comparison/math/choice prompts on fast_agent (S3 guard)', () => {
    for (const prompt of [
      'Hitung 2+2 berapa?',
      'Bandingkan warna biru dan hijau, mana yang lucu?',
      'sebaiknya makan nasi atau mie malam ini?',
    ]) {
      assert.equal(hasThinkingCues(prompt), false, prompt);
      assert.equal(detectModeLocally(prompt).mode, 'fast_agent', prompt);
    }
  });

  it('still routes genuine stakes/complex prompts to thinking_agent (S3 guard)', () => {
    for (const prompt of [
      'Bandingkan KPR bank A dan bank B',
      'Hitung cicilan rumah 500 juta tenor 15 tahun bunga 6 persen',
      'sebaiknya resign atau bertahan di kerjaan sekarang?',
      '@Berpikir nasi atau mie?',
    ]) {
      assert.equal(hasThinkingCues(prompt), true, prompt);
      assert.equal(detectModeLocally(prompt).mode, 'thinking_agent', prompt);
    }
  });

  it('honors client executionMode as a floor (B2)', () => {
    // Klien thinking tidak diturunkan ke fast oleh deteksi lokal ringan.
    assert.deepEqual(
      resolveExecutionModeFloor({
        clientMode: 'thinking_agent',
        localMode: 'fast_agent',
        localIntent: 'ngobrol',
      }),
      { mode: 'thinking_agent', intent: 'ngobrol' }
    );
    // Klien agentic tidak diturunkan ke thinking/fast.
    assert.equal(
      resolveExecutionModeFloor({
        clientMode: 'agentic_full',
        localMode: 'thinking_agent',
        localIntent: 'ngobrol',
      }).mode,
      'agentic_full'
    );
    // Klien fast eksplisit tidak dinaikkan hanya oleh isyarat berpikir.
    assert.equal(
      resolveExecutionModeFloor({
        clientMode: 'fast_agent',
        localMode: 'thinking_agent',
        localIntent: 'ngobrol',
      }).mode,
      'fast_agent'
    );
    // Server boleh menaikkan untuk riset/Studio/aksi berdampak tinggi.
    assert.equal(
      resolveExecutionModeFloor({
        clientMode: 'thinking_agent',
        localMode: 'agentic_full',
        localIntent: 'research',
      }).mode,
      'agentic_full'
    );
    assert.equal(
      resolveExecutionModeFloor({
        clientMode: 'fast_agent',
        localMode: 'fast_agent',
        localIntent: 'ngobrol',
        highImpact: true,
      }).mode,
      'agentic_full'
    );
    assert.equal(
      resolveExecutionModeFloor({
        clientMode: 'nawak_clone_11_stage',
        localMode: 'fast_agent',
        localIntent: 'ngobrol',
      }).mode,
      'nawak_clone_11_stage'
    );
    // Tanpa mode klien, deteksi lokal berlaku (kompatibilitas lama).
    assert.equal(
      resolveExecutionModeFloor({ localMode: 'thinking_agent', localIntent: 'ngobrol' }).mode,
      'thinking_agent'
    );
  });

  it('clamps maxAgentLoops to the mode budget and sanitizes activeAgents (B2)', () => {
    assert.equal(clampMaxAgentLoops('thinking_agent', 5), 3);
    assert.equal(clampMaxAgentLoops('thinking_agent', 2), 2);
    assert.equal(clampMaxAgentLoops('fast_agent', 5), 1);
    assert.equal(clampMaxAgentLoops('agentic_full'), 5);
    assert.deepEqual(sanitizeActiveAgents(['Planner', 'QA Reviewer', 'Agen Palsu', 'Planner']), [
      'Planner',
      'QA Reviewer',
    ]);
    assert.equal(sanitizeActiveAgents('bukan array'), undefined);
    assert.equal(hasHighImpactCues('tolong deploy aplikasi ini ke production'), true);
    assert.equal(hasHighImpactCues('halo nawak apa kabar'), false);
  });
});
