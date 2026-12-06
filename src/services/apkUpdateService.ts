import {
  NAWAK_APP_VERSION,
  NAWAK_GITHUB_OWNER,
  NAWAK_GITHUB_REPO,
} from '../lib/appVersion';

export interface ApkReleaseInfo {
  version: string;
  tagName: string;
  title: string;
  releaseNotes: string;
  publishedAt: string;
  htmlUrl: string;
  apkName: string;
  apkDownloadUrl: string;
  apkSizeBytes: number;
}

export type ApkCheckStatus =
  | 'idle'
  | 'offline'
  | 'no-release'
  | 'up-to-date'
  | 'update-available'
  | 'error';

export interface ApkCheckResult {
  status: ApkCheckStatus;
  release: ApkReleaseInfo | null;
  checkedAt: string;
  errorMessage?: string;
}

export interface ApkDownloadProgress {
  phase: 'idle' | 'downloading' | 'ready' | 'error';
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  speedBps: number;
  filename?: string;
  downloadedObjectUrl?: string;
  errorMessage?: string;
}

interface GitHubAssetPayload {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GitHubReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  draft?: boolean;
  published_at?: string;
  html_url?: string;
  assets?: GitHubAssetPayload[];
}

const GITHUB_RELEASES_LIST_URL = `https://api.github.com/repos/${NAWAK_GITHUB_OWNER}/${NAWAK_GITHUB_REPO}/releases?per_page=15`;
const GITHUB_RELEASES_HTML_URL = `https://github.com/${NAWAK_GITHUB_OWNER}/${NAWAK_GITHUB_REPO}/releases`;
const APK_UPDATE_CACHE_KEY = 'nawakai.apk.update.check.v1';
const APK_AUTO_CHECK_KEY = 'nawakai.apk.auto.check.v1';

export function normalizeVersionTag(rawTag: string): string {
  const cleaned = rawTag.trim().replace(/^v/i, '');
  const match = cleaned.match(/\d+(?:\.\d+)+/);
  return match ? match[0] : '';
}

/**
 * Returns 1 if remoteVersion > currentVersion, -1 if remoteVersion < currentVersion, 0 if equal.
 */
export function compareAppVersions(currentVersion: string, remoteVersion: string): number {
  const curParts = normalizeVersionTag(currentVersion)
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0);
  const remParts = normalizeVersionTag(remoteVersion)
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(curParts.length, remParts.length, 3);

  for (let i = 0; i < len; i++) {
    const cur = curParts[i] ?? 0;
    const rem = remParts[i] ?? 0;
    if (rem > cur) return 1;
    if (rem < cur) return -1;
  }
  return 0;
}

export function formatBytesMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function formatTransferSpeed(bytesPerSecond: number): string {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) return '';
  if (bytesPerSecond >= 1024 * 1024) {
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
  }
  return `${Math.max(1, Math.round(bytesPerSecond / 1024))} KB/s`;
}

export function loadAutoCheckApkPref(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(APK_AUTO_CHECK_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function saveAutoCheckApkPref(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APK_AUTO_CHECK_KEY, String(enabled));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCachedApkCheck(): ApkCheckResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(APK_UPDATE_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ApkCheckResult;
  } catch {
    return null;
  }
}

function saveCachedApkCheck(result: ApkCheckResult): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APK_UPDATE_CACHE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage quota errors
  }
}

export function selectLatestReleaseFromList(
  releases: GitHubReleasePayload[],
  fallbackCheckedAt: string = new Date().toISOString()
): ApkReleaseInfo | null {
  let best: ApkReleaseInfo | null = null;
  for (const item of releases) {
    if (!item || item.draft) continue;
    const tagName = item.tag_name ?? '';
    const version = normalizeVersionTag(tagName);
    if (!version) continue;
    const apkAsset = (item.assets ?? []).find((a) =>
      (a.name ?? '').toLowerCase().endsWith('.apk')
    );
    if (!apkAsset?.browser_download_url) continue;

    const candidate: ApkReleaseInfo = {
      version,
      tagName,
      title: item.name || `NawakAi ${tagName}`,
      releaseNotes:
        item.body?.trim() ||
        'Pembaruan tampilan Gemini & ChatGPT, perbaikan bug, dan peningkatan performa NawakAi.',
      publishedAt: item.published_at ?? fallbackCheckedAt,
      htmlUrl: item.html_url ?? GITHUB_RELEASES_HTML_URL,
      apkName: apkAsset.name || `nawakai-${version}.apk`,
      apkDownloadUrl: apkAsset.browser_download_url,
      apkSizeBytes: apkAsset.size ?? 0,
    };

    if (!best || compareAppVersions(best.version, candidate.version) === 1) {
      best = candidate;
    }
  }
  return best;
}

export async function checkForLatestApkRelease(
  installedVersion: string = NAWAK_APP_VERSION
): Promise<ApkCheckResult> {
  const checkedAt = new Date().toISOString();
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const res: ApkCheckResult = {
      status: 'offline',
      release: null,
      checkedAt,
      errorMessage: 'Perangkat sedang luring. Cek pembaruan membutuhkan koneksi internet.',
    };
    saveCachedApkCheck(res);
    return res;
  }

  try {
    const response = await fetch(GITHUB_RELEASES_LIST_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
    });

    if (response.status === 404) {
      const res: ApkCheckResult = {
        status: 'no-release',
        release: null,
        checkedAt,
      };
      saveCachedApkCheck(res);
      return res;
    }

    if (!response.ok) {
      const res: ApkCheckResult = {
        status: 'error',
        release: null,
        checkedAt,
        errorMessage: `GitHub Releases mengembalikan status ${response.status}.`,
      };
      saveCachedApkCheck(res);
      return res;
    }

    const payload = (await response.json()) as GitHubReleasePayload | GitHubReleasePayload[];
    const list = Array.isArray(payload) ? payload : [payload];
    const release = selectLatestReleaseFromList(list, checkedAt);
    if (!release) {
      const res: ApkCheckResult = {
        status: 'no-release',
        release: null,
        checkedAt,
      };
      saveCachedApkCheck(res);
      return res;
    }

    const isNewer = compareAppVersions(installedVersion, release.version) === 1;
    const res: ApkCheckResult = {
      status: isNewer ? 'update-available' : 'up-to-date',
      release,
      checkedAt,
    };
    saveCachedApkCheck(res);
    return res;
  } catch (err) {
    const res: ApkCheckResult = {
      status: 'error',
      release: null,
      checkedAt,
      errorMessage:
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke GitHub Releases saat ini.',
    };
    saveCachedApkCheck(res);
    return res;
  }
}

export async function downloadApkWithProgress(
  downloadUrl: string,
  fallbackTotalBytes: number,
  filename: string,
  onProgress: (progress: ApkDownloadProgress) => void,
  signal?: AbortSignal
): Promise<{ blob: Blob; objectUrl: string; filename: string }> {
  const response = await fetch(downloadUrl, { signal });
  if (!response.ok) {
    throw new Error(`Gagal mengunduh berkas APK (HTTP ${response.status}).`);
  }

  const headerLen = Number(response.headers.get('Content-Length') ?? 0);
  const totalBytes = headerLen > 0 ? headerLen : Math.max(0, fallbackTotalBytes);

  if (!response.body) {
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    onProgress({
      phase: 'ready',
      percent: 100,
      downloadedBytes: blob.size,
      totalBytes: blob.size,
      speedBps: 0,
      downloadedObjectUrl: objectUrl,
      filename,
    });
    return { blob, objectUrl, filename };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let downloadedBytes = 0;
  const startedAt = performance.now();
  let lastReportAt = startedAt;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      downloadedBytes += value.byteLength;
      const now = performance.now();
      if (now - lastReportAt >= 120) {
        const elapsedSec = Math.max(0.1, (now - startedAt) / 1000);
        const speedBps = downloadedBytes / elapsedSec;
        const percent =
          totalBytes > 0 ? Math.min(99, Math.round((downloadedBytes / totalBytes) * 100)) : 50;
        onProgress({
          phase: 'downloading',
          percent,
          downloadedBytes,
          totalBytes: totalBytes || downloadedBytes,
          speedBps,
          filename,
        });
        lastReportAt = now;
      }
    }
  }

  const blob = new Blob(chunks as BlobPart[], {
    type: 'application/vnd.android.package-archive',
  });
  const objectUrl = URL.createObjectURL(blob);
  const elapsedSec = Math.max(0.1, (performance.now() - startedAt) / 1000);

  onProgress({
    phase: 'ready',
    percent: 100,
    downloadedBytes: blob.size,
    totalBytes: totalBytes || blob.size,
    speedBps: blob.size / elapsedSec,
    downloadedObjectUrl: objectUrl,
    filename,
  });

  return { blob, objectUrl, filename };
}

interface NawakAndroidUpdaterBridge {
  downloadAndInstallApk?: (url: string, filename: string) => void;
  installLastDownloadedApk?: () => void;
  installApk?: (url: string, filename: string) => void;
}

function getAndroidUpdaterBridge(): NawakAndroidUpdaterBridge | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    NawakAndroidUpdater?: NawakAndroidUpdaterBridge;
    AndroidBridge?: NawakAndroidUpdaterBridge;
  };
  return win.NawakAndroidUpdater ?? win.AndroidBridge ?? null;
}

export function triggerApkInstall(
  objectUrlOrDirectUrl: string,
  filename: string
): 'native-bridge' | 'browser-download' {
  const bridge = getAndroidUpdaterBridge();
  if (bridge?.installLastDownloadedApk) {
    try {
      bridge.installLastDownloadedApk();
      return 'native-bridge';
    } catch {
      // Fallback below
    }
  }
  if (bridge?.installApk) {
    try {
      bridge.installApk(objectUrlOrDirectUrl, filename);
      return 'native-bridge';
    } catch {
      // Fallback to browser download
    }
  }
  if (typeof document !== 'undefined') {
    const a = document.createElement('a');
    a.href = objectUrlOrDirectUrl;
    a.download = filename;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  return 'browser-download';
}
