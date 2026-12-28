import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampVadSetting,
  computeBargeInThreshold,
  updateEchoFloor,
} from '../services/bargeInEchoGuard';

test('echo guard: ambang naik di atas lantai gema TTS', () => {
  const quiet = computeBargeInThreshold(0.015, 0.35, 0.015);
  const echoey = computeBargeInThreshold(0.015, 0.35, 0.06);
  assert.ok(echoey > quiet);
  // Gema pada level lantai gema tidak boleh melewati ambang.
  assert.ok(0.06 < echoey);
});

test('echo guard: suara user nyata tetap di atas ambang gema', () => {
  const threshold = computeBargeInThreshold(0.015, 0.35, 0.05);
  assert.ok(0.16 > threshold);
});

test('echo guard: lantai gema hanya belajar dari frame di bawah ambang', () => {
  const threshold = computeBargeInThreshold(0.015, 0.35, 0.02);
  const learned = updateEchoFloor(0.02, 0.04, threshold);
  assert.ok(learned > 0.02);
  // Frame keras (suara user) tidak menaikkan lantai gema.
  assert.equal(updateEchoFloor(0.02, 0.3, threshold), 0.02);
});

test('echo guard: lantai gema dan ambang dibatasi', () => {
  let floor = 0.02;
  for (let i = 0; i < 500; i++) floor = updateEchoFloor(floor, 0.085, 0.2);
  assert.ok(floor <= 0.09);
  assert.ok(computeBargeInThreshold(0.5, 0.9, 0.09) <= 0.22);
  assert.equal(clampVadSetting(5), 0.35);
  assert.equal(clampVadSetting(0.5), 0.5);
});
