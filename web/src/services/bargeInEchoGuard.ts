/**
 * Echo guard barge-in NawakVoice (0.13 tahap 5).
 *
 * Saat Nawak bicara lewat speaker, mikrofon ikut mendengar suara TTS
 * sendiri. Ambang statis dari noise floor awal saja tidak cukup:
 * gema TTS menaikkan RMS di atas ambang dan memicu interupsi palsu.
 * Guard ini melacak "lantai gema" (echo floor) secara adaptif dari
 * frame yang masih di bawah ambang, lalu menaikkan ambang efektif
 * di atas lantai gema itu. Suara user yang nyata tetap lolos karena
 * lebih keras dari gema dan bertahan (sustained) di monitor.
 */

export function clampVadSetting(raw: number): number {
  if (!Number.isFinite(raw) || raw < 0.1 || raw > 0.9) return 0.35;
  return raw;
}

/** Ambang RMS efektif: gabungan noise floor kalibrasi + lantai gema TTS. */
export function computeBargeInThreshold(
  baselineRms: number,
  vadSetting: number,
  echoFloorRms: number
): number {
  const vad = clampVadSetting(vadSetting);
  const fromBaseline = baselineRms * (2.1 + vad * 2.0) + vad * 0.055;
  // Gema TTS sendiri harus tetap di bawah ambang: beri margin 65% + lantai kecil.
  const fromEcho = echoFloorRms * 1.65 + 0.018;
  return Math.max(0.045, Math.min(0.22, Math.max(fromBaseline, fromEcho)));
}

/**
 * Perbarui lantai gema hanya dari frame di bawah ambang (bukan suara
 * user yang sedang memicu barge-in), dengan EMA lambat dan cap agar
 * ruangan bising tidak menaikkan ambang tanpa batas.
 */
export function updateEchoFloor(
  echoFloorRms: number,
  frameRms: number,
  threshold: number
): number {
  if (!Number.isFinite(frameRms) || frameRms < 0) return echoFloorRms;
  if (frameRms >= threshold) return echoFloorRms;
  const next = echoFloorRms * 0.92 + Math.min(frameRms, 0.09) * 0.08;
  return Math.max(0, Math.min(0.09, next));
}
