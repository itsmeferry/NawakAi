import React, { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  BrainCircuit,
  ChevronRight,
  Download,
  Laptop,
  LogOut,
  Pencil,
  ShieldCheck,
  X,
} from 'lucide-react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { NawakLauncherPalette } from '../types/nawak';

interface ProfileScreenProps {
  nickname: string;
  handle: string;
  palette: NawakLauncherPalette;
  googleConnected: boolean;
  crossDeviceHandoff: boolean;
  onUpdateProfile: (nextNickname: string, nextHandle: string) => void;
  onToggleGoogleConnected: () => void;
  onToggleCrossDeviceHandoff: (val: boolean) => void;
  onOpenOmniBrain: () => void;
  onExportBackupJson: () => void;
  onResetAndSignOut: () => void;
  onBack: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  nickname,
  handle,
  palette,
  googleConnected,
  crossDeviceHandoff,
  onUpdateProfile,
  onToggleGoogleConnected,
  onToggleCrossDeviceHandoff,
  onOpenOmniBrain,
  onExportBackupJson,
  onResetAndSignOut,
  onBack,
}) => {
  const [editOpen, setEditOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [nameDraft, setNameDraft] = useState(nickname);
  const [handleDraft, setHandleDraft] = useState(handle);

  return (
    <div className="mx-auto w-full max-w-[740px] space-y-4 pb-8">
      {/* Mockup 09 Top Bar: ← | Profil & Akun | Edit */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
          aria-label="Kembali"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <h1 className="text-lg font-bold tracking-tight text-[var(--nawak-text)]">
          Profil &amp; Akun
        </h1>

        <button
          type="button"
          onClick={() => {
            setNameDraft(nickname);
            setHandleDraft(handle);
            setEditOpen(true);
          }}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
          aria-label="Edit profil"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>

      {/* Hero Profile Card */}
      <div className="flex flex-col items-center rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-6 text-center space-y-3">
        <div className="relative">
          <div className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-white shadow-md ring-2 ring-[var(--nawak-primary)]/40">
            <NawakMascotAvatar size={60} palette={palette} expression="proud" />
          </div>
          <span
            className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow"
            title="Akun Terverifikasi"
          >
            <BadgeCheck className="h-3.5 w-3.5" />
          </span>
        </div>

        <div>
          <h2 className="text-lg font-extrabold text-[var(--nawak-text)]">{nickname}</h2>
          <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">{handle}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="rounded-full bg-[var(--nawak-primary-container)] px-3 py-1 text-[11px] font-bold text-[var(--nawak-on-primary-container)]">
            OmniRoute 3x Pro
          </span>
          <span className="rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 py-1 text-[11px] font-semibold text-[var(--nawak-text)]">
            Android 17 • API 37
          </span>
        </div>
      </div>

      {/* Quota Card */}
      <div className="rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[var(--nawak-text)]">Kuota Studio &amp; NawakLive</span>
          <span className="font-mono font-extrabold text-[var(--nawak-primary)] tabular-nums">
            72%
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--nawak-surface)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--nawak-orb-1)] via-[var(--nawak-orb-2)] to-[var(--nawak-orb-3)]"
            style={{ width: '72%' }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-[var(--nawak-text-muted)] tabular-nums">
          <span>Cadangan Drive: 142 MB / 15 GB</span>
          <span>Reset: 1 Jan</span>
        </div>
      </div>

      {/* Section: Akun & Keamanan */}
      <section className="space-y-2.5">
        <div className="px-1 text-xs font-semibold text-[var(--nawak-text-muted)]">
          Akun &amp; Keamanan
        </div>

        <button
          type="button"
          onClick={onToggleGoogleConnected}
          className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-2.5 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-sm font-extrabold text-[var(--nawak-primary)]">
              G
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[var(--nawak-text)]">
                Akun Google Terhubung
              </div>
              <div className="text-xs text-[var(--nawak-text-muted)]">
                Workspace Drive, Gmail &amp; Calendar Sync
              </div>
            </div>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1 text-xs font-bold ${
              googleConnected
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-[var(--nawak-text-muted)]'
            }`}
          >
            <span>{googleConnected ? 'Aktif' : 'Nonaktif'}</span>
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenOmniBrain}
          className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-2.5 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-primary)]">
              <BrainCircuit className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[var(--nawak-text)]">
                OmniRoute API &amp; Model
              </div>
              <div className="text-xs text-[var(--nawak-text-muted)]">
                Auto-Combo 6-Factor + Circuit Breaker
              </div>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--nawak-primary)]">
            <span>3 Provider</span>
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>

        <div className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-primary)]">
              <Laptop className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[var(--nawak-text)]">
                Handoff Lintas Perangkat
              </div>
              <div className="text-xs text-[var(--nawak-text-muted)]">
                Lanjut sesi mulus ke Desktop / Tablet
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={crossDeviceHandoff}
            onClick={() => onToggleCrossDeviceHandoff(!crossDeviceHandoff)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
              crossDeviceHandoff ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                crossDeviceHandoff ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={onExportBackupJson}
          className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-2.5 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-primary)]">
              <Download className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[var(--nawak-text)]">
                Ekspor Data &amp; Cadangan
              </div>
              <div className="text-xs text-[var(--nawak-text-muted)]">
                Unduh seluruh riwayat, proyek &amp; memori JSON
              </div>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--nawak-text-muted)]">
            <span>Hari ini</span>
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[24px] border border-red-500/35 bg-red-500/8 px-4 text-xs font-bold text-red-600 dark:text-red-400 transition hover:bg-red-500/15 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar dari Akun</span>
        </button>
      </section>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Profil NawakAi"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (nameDraft.trim()) {
                onUpdateProfile(nameDraft.trim(), handleDraft.trim() || handle);
              }
              setEditOpen(false);
            }}
            className="w-full max-w-sm space-y-3 rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--nawak-text)]">Edit Profil</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Nama panggilan"
              required
              className="min-h-[42px] w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-sm text-[var(--nawak-text)] focus:outline-none"
            />
            <input
              type="text"
              value={handleDraft}
              onChange={(e) => setHandleDraft(e.target.value)}
              placeholder="Handle & lokasi"
              className="min-h-[42px] w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-sm text-[var(--nawak-text)] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-full bg-[var(--nawak-primary)] text-xs font-bold text-[var(--nawak-on-primary)] cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </form>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {confirmLogout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi Keluar"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm space-y-4 rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-5 shadow-2xl">
            <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--nawak-text)]">
              <ShieldCheck className="h-5 w-5 text-red-500" />
              <span>Keluar &amp; Reset Sesi Lokal?</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--nawak-text-muted)]">
              Kamu akan diarahkan kembali ke Onboarding 1.1 untuk mengatur ulang koneksi Google &amp; preferensi perangkat.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="min-h-[42px] flex-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmLogout(false);
                  onResetAndSignOut();
                }}
                className="min-h-[42px] flex-1 rounded-full bg-red-600 text-xs font-bold text-white cursor-pointer"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
