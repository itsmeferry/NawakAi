import React, { useEffect, useRef, useState } from 'react';
import { Delete, Fingerprint, LockKeyhole } from 'lucide-react';
import { authenticateBiometric, isPinSet, loadAppLock, verifyPin } from '../services/appLock';
import { NawakAppIcon } from './MascotAvatar';

// Layar kunci mengikuti tema utama app: maskot resmi di atas gradasi palet aktif,
// kartu Material 3 Expressive, titik PIN, keypad angka, dan tombol biometrik tonal.
// Logika kunci tidak berubah: PIN 6 digit ter-hash + biometrik, kunci lagi saat resume.
export const AppLockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locked, setLocked] = useState(() => {
    const s = loadAppLock();
    return s.biometricEnabled || isPinSet();
  });
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const hiddenAt = useRef(0);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden) hiddenAt.current = Date.now();
      else if (hiddenAt.current && (loadAppLock().biometricEnabled || isPinSet())) setLocked(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (locked && loadAppLock().biometricEnabled) {
      authenticateBiometric()
        .then((ok) => {
          if (ok) setLocked(false);
        })
        .catch(() => {});
    }
  }, [locked]);

  if (!locked) return <>{children}</>;

  const biometricEnabled = loadAppLock().biometricEnabled;
  const pressDigit = (d: string) => {
    setErr('');
    setPin((prev) => (prev.length >= 6 ? prev : prev + d));
  };
  const unlock = async () => {
    if (await verifyPin(pin)) {
      setPin('');
      setLocked(false);
    } else {
      setErr('PIN salah. Coba lagi.');
      setPin('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NawakAi Terkunci"
      style={{
        background:
          'var(--md-launcher-bg, linear-gradient(160deg, #2B060E 0%, #6E0F22 55%, #9E1B32 100%))',
        color: 'var(--md-on-background)',
        paddingTop: 'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 24px)',
        paddingBottom: 'var(--nawak-footer-space, calc(24px + env(safe-area-inset-bottom, 0px)))',
      }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-5 overflow-y-auto"
    >
      <div
        style={{ backgroundColor: 'var(--md-surface-container-low)' }}
        className="w-full max-w-[380px] rounded-[36px_36px_36px_16px] px-6 py-7 flex flex-col items-center gap-4 shadow-2xl"
      >
        <div className="relative">
          <NawakAppIcon size={84} alt="Maskot NawakAi" className="rounded-[28%]" />
          <span
            aria-hidden="true"
            style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
            className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full inline-flex items-center justify-center shadow-lg"
          >
            <LockKeyhole className="w-4 h-4" strokeWidth={2.4} />
          </span>
        </div>

        <div className="text-center space-y-1">
          <h2 className="font-display text-[22px] font-bold tracking-tight">NawakAi Terkunci</h2>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-[13.5px] leading-relaxed">
            Masukkan PIN 6 digit{biometricEnabled ? ' atau gunakan biometrik' : ''} untuk melanjutkan.
          </p>
        </div>

        <div aria-hidden="true" className="flex items-center gap-2.5 py-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              style={
                i < pin.length
                  ? { backgroundColor: 'var(--md-primary)' }
                  : { backgroundColor: 'transparent', boxShadow: 'inset 0 0 0 2px var(--md-outline)' }
              }
              className="w-3.5 h-3.5 rounded-full transition-transform duration-150"
            />
          ))}
        </div>

        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          aria-label="PIN 6 digit"
          maxLength={6}
          value={pin}
          onChange={(e) => {
            setErr('');
            setPin(e.target.value.replace(/\D/g, ''));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && pin.length === 6) void unlock();
          }}
          placeholder="••••••"
          style={{
            backgroundColor: 'var(--md-surface-container-high)',
            color: 'var(--md-on-surface)',
          }}
          className="w-full max-w-[240px] h-[52px] rounded-2xl text-center text-[22px] tracking-[0.35em] outline-none placeholder:tracking-[0.35em]"
        />

        {err && (
          <p role="alert" style={{ color: 'var(--md-error, #FF8A80)' }} className="text-[13px] font-medium text-center">
            {err}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2 w-full max-w-[264px]" aria-label="Keypad PIN">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => pressDigit(d)}
              style={{ backgroundColor: 'var(--md-surface-container-high)', color: 'var(--md-on-surface)' }}
              className="h-[52px] rounded-full font-display text-[19px] font-semibold transition-transform duration-100 active:scale-95 touch-manipulation"
            >
              {d}
            </button>
          ))}
          <span aria-hidden="true" />
          <button
            type="button"
            onClick={() => pressDigit('0')}
            style={{ backgroundColor: 'var(--md-surface-container-high)', color: 'var(--md-on-surface)' }}
            className="h-[52px] rounded-full font-display text-[19px] font-semibold transition-transform duration-100 active:scale-95 touch-manipulation"
          >
            0
          </button>
          <button
            type="button"
            aria-label="Hapus digit terakhir"
            onClick={() => setPin((prev) => prev.slice(0, -1))}
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="h-[52px] rounded-full inline-flex items-center justify-center transition-transform duration-100 active:scale-95 touch-manipulation"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <button
          type="button"
          disabled={pin.length < 6}
          onClick={() => void unlock()}
          style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
          className="w-full h-[54px] rounded-full font-display text-[16px] font-bold transition-transform duration-100 active:scale-[0.98] disabled:opacity-40 touch-manipulation"
        >
          Buka
        </button>

        {biometricEnabled && (
          <button
            type="button"
            onClick={async () => {
              try {
                if (await authenticateBiometric()) setLocked(false);
              } catch {
                setErr('Biometrik dibatalkan, gunakan PIN.');
              }
            }}
            style={{
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className="w-full h-[50px] rounded-full inline-flex items-center justify-center gap-2 text-[15px] font-semibold transition-transform duration-100 active:scale-[0.98] touch-manipulation"
          >
            <Fingerprint className="w-5 h-5" />
            Gunakan Biometrik
          </button>
        )}
      </div>
    </div>
  );
};
