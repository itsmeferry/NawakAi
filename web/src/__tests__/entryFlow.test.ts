import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveEntryDestination, type EntryState } from '../state/entryFlow';

const base: EntryState = {
  splashDone: true,
  isAuthResolved: true,
  isAuthenticated: true,
  onboardingCompleted: true,
  isReplayOnboarding: false,
};

describe('entry flow gate (Splash -> Login -> Onboarding -> Beranda)', () => {
  it('menahan di splash selama animasi belum selesai', () => {
    assert.equal(resolveEntryDestination({ ...base, splashDone: false }), 'splash');
  });

  it('menahan di splash selama auth belum resolved (zero-flicker)', () => {
    assert.equal(
      resolveEntryDestination({ ...base, isAuthResolved: false, isAuthenticated: false }),
      'splash'
    );
  });

  it('belum login -> login', () => {
    assert.equal(
      resolveEntryDestination({ ...base, isAuthenticated: false, onboardingCompleted: false }),
      'login'
    );
  });

  it('sudah login, onboarding belum selesai -> onboarding', () => {
    assert.equal(resolveEntryDestination({ ...base, onboardingCompleted: false }), 'onboarding');
  });

  it('sudah login & onboarding selesai -> beranda', () => {
    assert.equal(resolveEntryDestination(base), 'beranda');
  });

  it('replay onboarding -> onboarding walau sudah selesai', () => {
    assert.equal(resolveEntryDestination({ ...base, isReplayOnboarding: true }), 'onboarding');
  });

  it('login tapi email belum terverifikasi -> tetap login', () => {
    assert.equal(resolveEntryDestination({ ...base, emailVerified: false }), 'login');
  });

  it('emailVerified undefined (interim lokal) tidak ditahan', () => {
    assert.equal(resolveEntryDestination(base), 'beranda');
  });

  it('replay tanpa login tetap login dulu', () => {
    assert.equal(
      resolveEntryDestination({ ...base, isAuthenticated: false, isReplayOnboarding: true }),
      'login'
    );
  });
});
