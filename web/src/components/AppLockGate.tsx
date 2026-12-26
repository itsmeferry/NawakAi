import React, { useEffect, useRef, useState } from 'react';
import { Delete, Fingerprint, LockKeyhole } from 'lucide-react';
import { authenticateBiometric, isPinSet, loadAppLock, verifyPin } from '../services/appLock';
import { NawakAppIcon } from './MascotAvatar';

// Layar kunci OLED solid full-screen: maskot resmi + badge gembok, 6 titik PIN
// (tanpa input duplikat), keypad angka tonal, tombol flat Material 3.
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

  useEffect(() => {
    if (!locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) { setErr(''); setPin((prev) => (prev.length >= 6 ? prev : prev + e.key)); }
      else if (e.key === 'Backspace') setPin((prev) => prev.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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

  const tryBiometric = async () => {
    try {
      if (await authenticateBiometric()) setLocked(false);
    } catch {
      setErr('Biometrik dibatalkan, gunakan PIN.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NawakAi Terkunci"
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
        paddingTop: 'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 16px)',
        paddingBottom: 'calc(max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)) + 16px)',
      }}
      className="fixed inset-0 z-[9999] overflow-y-auto overscroll-contain"
    >
      <div className="min-h-full w-full max-w-[380px] mx-auto px-6 flex flex-col items-center justify-center gap-4 py-4">
        <div className="relative shrink-0">
          <NawakAppIcon size={76} alt="Maskot NawakAi" className="rounded-[28%]" />
          <span
            aria-hidden="true"
            style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
            className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full inline-flex items-center justify-center"
          >
            <LockKeyhole className="w-3.5 h-3.5" strokeWidth={2.4} />
          </span>
        </div>

        <div className="text-center space-y-1">
          <h2 className="font-display text-[22px] font-bold tracking-tight">NawakAi Terkunci</h2>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-[13.5px] leading-relaxed">
            Masukkan PIN 6 digit{biometricEnabled ? ' atau gunakan biometrik' : ''}
          </p>
        </div>

        <div aria-label={`PIN terisi ${pin.length} dari 6 digit`} className="flex items-center gap-2.5 py-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={`${i}-${i < pin.length ? 'on' : 'off'}`}
              aria-hidden="true"
              style={
                i < pin.length
                  ? { backgroundColor: 'var(--md-primary)' }
                  : { backgroundColor: 'transparent', boxShadow: 'inset 0 0 0 2px var(--md-outline)' }
              }
              className={`w-3.5 h-3.5 rounded-full ${i < pin.length ? 'nawak-pin-dot-filled' : ''}`}
            />
          ))}
        </div>

        {err && (
          <p role="alert" style={{ color: 'var(--md-error, #FF8A80)' }} className="text-[13px] font-medium text-center">
            {err}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2.5 w-full max-w-[264px]" aria-label="Keypad PIN">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => pressDigit(d)}
              style={{ backgroundColor: '#141418', color: '#F5F5F7' }}
              className="h-[54px] rounded-full font-display text-[20px] font-semibold"
            >
              {d}
            </button>
          ))}
          {biometricEnabled ? (
            <button
              type="button"
              aria-label="Gunakan biometrik"
              onClick={() => void tryBiometric()}
              style={{ backgroundColor: '#141418', color: 'var(--md-primary)' }}
              className="h-[54px] rounded-full inline-flex items-center justify-center"
            >
              <Fingerprint className="w-6 h-6" />
            </button>
          ) : (
            <span aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={() => pressDigit('0')}
            style={{ backgroundColor: '#141418', color: '#F5F5F7' }}
            className="h-[54px] rounded-full font-display text-[20px] font-semibold"
          >
            0
          </button>
          <button
            type="button"
            aria-label="Hapus digit terakhir"
            onClick={() => setPin((prev) => prev.slice(0, -1))}
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="h-[54px] rounded-full inline-flex items-center justify-center"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <button
          type="button"
          disabled={pin.length < 6}
          onClick={() => void unlock()}
          style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
          className="w-full max-w-[320px] h-[54px] rounded-full font-display text-[16px] font-bold disabled:opacity-40"
        >
          Buka
        </button>

        {biometricEnabled && (
          <button
            type="button"
            onClick={() => void tryBiometric()}
            style={{
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className="w-full max-w-[320px] h-[50px] rounded-full inline-flex items-center justify-center gap-2 text-[15px] font-semibold"
          >
            <Fingerprint className="w-5 h-5" />
            Gunakan Biometrik
          </button>
        )}
      </div>
    </div>
  );
};
