/**
 * Kejujuran Profile/Settings — data nyata atau label belum tersedia.
 *
 * Profile tidak boleh mengarang sesi perangkat lain, akun cadangan,
 * atau lokasi. Settings tidak boleh menampilkan toggle simulasi seolah
 * mengontrol izin sistem. Helper murni ini dipakai ProfileView,
 * SettingsViews, dan consumer notifikasi tugas di AppContext.
 */
import type { SavedAccountMeta } from './multiAccount';
import { MAX_SAVED_ACCOUNTS } from './multiAccount';

export function thisDeviceLabel(userAgent: string, isNative: boolean): string {
  if (isNative || /android/i.test(userAgent)) return 'Android · Perangkat Ini';
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'iOS · Perangkat Ini';
  return 'Web · Perangkat Ini';
}

export interface ConnectedAccountRow {
  title: string;
  sub: string;
  active: boolean;
}

/** Baris akun terhubung dari registry multi-akun nyata di perangkat ini. */
export function connectedAccountRows(
  savedAccounts: SavedAccountMeta[],
  activeUid: string | null,
  fallback: { name: string; email: string },
): ConnectedAccountRow[] {
  if (savedAccounts.length === 0) {
    return [{ title: fallback.name, sub: fallback.email, active: true }];
  }
  return savedAccounts.slice(0, MAX_SAVED_ACCOUNTS).map((a) => ({
    title: a.displayName || a.username || 'Pengguna NawakAi',
    sub: a.emailMasked || a.username || '',
    active: activeUid ? a.uid === activeUid : false,
  }));
}

export function accountsCountLabel(savedAccounts: SavedAccountMeta[]): string {
  const count = Math.max(1, Math.min(savedAccounts.length, MAX_SAVED_ACCOUNTS));
  return `${count}/${MAX_SAVED_ACCOUNTS}`;
}

export type TaskAlertStatus = 'Completed' | 'Failed' | 'Waiting for approval' | string;

/** Toggle Status NawakAgent hanya berdampak bila notifikasi utama juga aktif. */
export function shouldPublishTaskAlert(
  settings: { notificationsEnabled: boolean; taskAlertsEnabled: boolean },
  status: TaskAlertStatus,
): boolean {
  if (!settings.notificationsEnabled || !settings.taskAlertsEnabled) return false;
  return status === 'Completed' || status === 'Failed' || status === 'Waiting for approval';
}

export type PermissionUiState = 'granted' | 'denied' | 'prompt' | 'unknown';

export function permissionStateLabel(state: PermissionUiState, isEn: boolean): string {
  if (state === 'granted') return isEn ? 'Granted by system' : 'Diizinkan sistem';
  if (state === 'denied') return isEn ? 'Denied by system' : 'Ditolak sistem';
  if (state === 'prompt') return isEn ? 'Asked when used' : 'Diminta saat dipakai';
  return isEn ? 'Managed by system' : 'Diatur sistem';
}
