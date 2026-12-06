import React from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  Smartphone,
  X,
} from 'lucide-react';
import { NAWAK_APP_VERSION } from '../lib/appVersion';
import {
  ApkCheckResult,
  ApkDownloadProgress,
  formatBytesMb,
  formatTransferSpeed,
  triggerApkInstall,
} from '../services/apkUpdateService';

interface ApkUpdateModalProps {
  open: boolean;
  onClose: () => void;
  checkResult: ApkCheckResult;
  checking: boolean;
  downloadProgress: ApkDownloadProgress;
  onCheckAgain: () => void;
  onStartDownload: () => void;
  onCancelDownload: () => void;
}

export const ApkUpdateModal: React.FC<ApkUpdateModalProps> = ({
  open,
  onClose,
  checkResult,
  checking,
  downloadProgress,
  onCheckAgain,
  onStartDownload,
  onCancelDownload,
}) => {
  if (!open) return null;

  const release = checkResult.release;
  const isUpdateAvailable = checkResult.status === 'update-available' && Boolean(release);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembaruan APK NawakAi"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full overflow-hidden rounded-t-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] shadow-2xl sm:max-w-md sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--nawak-border)] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[var(--nawak-text)]">
                {isUpdateAvailable
                  ? `Pembaruan v${release?.version} Tersedia`
                  : 'Pembaruan APK Android'}
              </h2>
              <p className="truncate text-xs text-[var(--nawak-text-muted)] tabular-nums">
                Versi aktif: v{NAWAK_APP_VERSION}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog pembaruan"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nawak-surface-container)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-high)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {release ? (
            <>
              <div className="space-y-2 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[var(--nawak-primary)]">{release.title}</span>
                  <span className="font-medium text-[var(--nawak-text-muted)] tabular-nums">
                    {release.apkSizeBytes > 0 ? formatBytesMb(release.apkSizeBytes) : 'APK Android'}
                  </span>
                </div>
                <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                  {release.releaseNotes}
                </p>
              </div>

              {(downloadProgress.phase === 'downloading' || downloadProgress.phase === 'ready') && (
                <div className="space-y-2.5 rounded-2xl border border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] p-4 text-[var(--nawak-on-primary-container)]">
                  <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                    <span>
                      {downloadProgress.phase === 'ready'
                        ? 'Unduhan Selesai — Siap Dipasang'
                        : 'Mengunduh Berkas APK…'}
                    </span>
                    <span>{downloadProgress.percent}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/15 dark:bg-white/15">
                    <div
                      className="h-full rounded-full bg-[var(--nawak-primary)] transition-all duration-150"
                      style={{ width: `${downloadProgress.percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] tabular-nums opacity-90">
                    <span>
                      {formatBytesMb(downloadProgress.downloadedBytes)} /{' '}
                      {formatBytesMb(downloadProgress.totalBytes)}
                    </span>
                    <span>{formatTransferSpeed(downloadProgress.speedBps)}</span>
                  </div>
                </div>
              )}

              {downloadProgress.phase === 'error' && (
                <div className="space-y-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-700 dark:text-red-300">
                  <p>{downloadProgress.errorMessage}</p>
                  <a
                    href={release.apkDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--nawak-primary)] underline"
                  >
                    <span>Unduh Langsung via Browser</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <div className="flex flex-col gap-2">
                {downloadProgress.phase === 'downloading' ? (
                  <button
                    type="button"
                    onClick={onCancelDownload}
                    className="min-h-[46px] w-full rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-5 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
                  >
                    Batalkan Unduhan
                  </button>
                ) : downloadProgress.phase === 'ready' && downloadProgress.downloadedObjectUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      triggerApkInstall(
                        downloadProgress.downloadedObjectUrl!,
                        downloadProgress.filename || release.apkName
                      )
                    }
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--nawak-primary)] px-5 text-xs font-semibold text-[var(--nawak-on-primary)] sm:text-sm cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Buka &amp; Pasang APK ({release.apkName})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onStartDownload}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--nawak-primary)] px-5 text-xs font-semibold text-[var(--nawak-on-primary)] sm:text-sm cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      {isUpdateAvailable
                        ? `Unduh & Pasang v${release.version}`
                        : `Unduh Ulang APK v${release.version}`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={checking || downloadProgress.phase === 'downloading'}
                  onClick={onCheckAgain}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 text-xs font-semibold text-[var(--nawak-text)] disabled:opacity-55 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                  <span>{checking ? 'Memeriksa GitHub Releases…' : 'Cek Ulang Pembaruan'}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                <div className="text-sm font-semibold text-[var(--nawak-text)]">
                  {checkResult.status === 'offline'
                    ? 'Perangkat Sedang Luring'
                    : checkResult.status === 'no-release'
                      ? 'Belum Ada Rilis APK Terbaru'
                      : checkResult.status === 'error'
                        ? 'Pemeriksaan Pembaruan Tertunda'
                        : `NawakAi v${NAWAK_APP_VERSION} Sudah Terbaru`}
                </div>
                <p>
                  {checkResult.errorMessage ||
                    `Saat ini menggunakan NawakAi v${NAWAK_APP_VERSION}. Paket APK resmi diterbitkan lewat GitHub Releases itsmeferry/NawakAi.`}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={checking}
                  onClick={onCheckAgain}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--nawak-primary)] px-5 text-xs font-semibold text-[var(--nawak-on-primary)] disabled:opacity-60 sm:text-sm cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
                  <span>{checking ? 'Memeriksa GitHub Releases…' : 'Cek Pembaruan Sekarang'}</span>
                </button>
                <a
                  href="https://github.com/itsmeferry/NawakAi/releases"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-[var(--nawak-border)] text-xs font-medium text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]"
                >
                  <span>Buka Halaman Releases GitHub</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
