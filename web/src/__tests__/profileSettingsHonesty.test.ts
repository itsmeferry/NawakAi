import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  accountsCountLabel,
  connectedAccountRows,
  permissionStateLabel,
  shouldPublishTaskAlert,
  thisDeviceLabel,
} from '../services/profileSettingsHonesty';
import type { SavedAccountMeta } from '../services/multiAccount';

const acct = (uid: string, name: string): SavedAccountMeta => ({
  uid, slotId: uid, displayName: name, username: null,
  emailMasked: `${name.toLowerCase()}***@example.com`, photoURL: null,
  isDeveloperClaim: false, providerIds: ['password'], lastActiveAt: '2026-12-27T00:00:00Z',
});

test('label perangkat hanya perangkat ini, tanpa lokasi karangan', () => {
  assert.equal(thisDeviceLabel('Mozilla Android', false), 'Android · Perangkat Ini');
  assert.equal(thisDeviceLabel('Mozilla', true), 'Android · Perangkat Ini');
  assert.equal(thisDeviceLabel('Mozilla Windows', false), 'Web · Perangkat Ini');
});

test('akun terhubung dari registry nyata, bukan akun cadangan karangan', () => {
  const rows = connectedAccountRows([acct('u1', 'Ferry'), acct('u2', 'Kedua')], 'u2', { name: 'X', email: 'x@y.z' });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].active, false);
  assert.equal(rows[1].active, true);
  assert.equal(accountsCountLabel([acct('u1', 'Ferry')]), '1/5');
  assert.equal(accountsCountLabel([]), '1/5');
  const fallback = connectedAccountRows([], null, { name: 'Ferry', email: 'f@example.com' });
  assert.deepEqual(fallback, [{ title: 'Ferry', sub: 'f@example.com', active: true }]);
});

test('toggle Status NawakAgent punya consumer nyata dan menghormati toggle utama', () => {
  const on = { notificationsEnabled: true, taskAlertsEnabled: true };
  assert.equal(shouldPublishTaskAlert(on, 'Completed'), true);
  assert.equal(shouldPublishTaskAlert(on, 'Failed'), true);
  assert.equal(shouldPublishTaskAlert(on, 'Waiting for approval'), true);
  assert.equal(shouldPublishTaskAlert(on, 'Running'), false);
  assert.equal(shouldPublishTaskAlert({ ...on, taskAlertsEnabled: false }, 'Completed'), false);
  assert.equal(shouldPublishTaskAlert({ ...on, notificationsEnabled: false }, 'Completed'), false);
});

test('label izin mengikuti status sistem nyata', () => {
  assert.equal(permissionStateLabel('granted', false), 'Diizinkan sistem');
  assert.equal(permissionStateLabel('denied', false), 'Ditolak sistem');
  assert.equal(permissionStateLabel('prompt', true), 'Asked when used');
  assert.equal(permissionStateLabel('unknown', false), 'Diatur sistem');
});

test('Profile/Settings tidak lagi memuat data karangan/simulasi lama', () => {
  const profile = readFileSync(new URL('../components/profile/ProfileView.tsx', import.meta.url), 'utf8');
  const settings = readFileSync(new URL('../components/SettingsViews.tsx', import.meta.url), 'utf8');
  for (const fake of ['2 Aktif', 'Malang, Indonesia', 'Chrome Web · Desktop', 'NawakAi Workspace', 'Akun cadangan', '2 sesi aktif']) {
    assert.ok(!profile.includes(fake), `Profile masih memuat: ${fake}`);
  }
  assert.ok(!settings.includes('micPermissionSimulated'), 'toggle izin mic simulasi masih ada');
  assert.ok(!settings.includes('filesPermissionSimulated'), 'toggle izin file simulasi masih ada');
});
