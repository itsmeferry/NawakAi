import React, { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import {
  bffClient,
  loadStoredBffSession,
  type BffUser,
} from '../services/bffClient';

export const AccountAuthCard: React.FC = () => {
  const [user, setUser] = useState<BffUser | null>(() => loadStoredBffSession()?.user ?? null);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const existing = loadStoredBffSession();
    if (!existing) return;
    void bffClient
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => {
        // Keep cached user display cleanly when offline
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await bffClient.register(email.trim(), password, displayName.trim() || undefined);
        setUser(res.user);
        setNotice('Akun berhasil dibuat dan workspace tersinkronisasi.');
      } else {
        const res = await bffClient.login(email.trim(), password);
        setUser(res.user);
        setNotice('Berhasil masuk ke akun NawakAi.');
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await bffClient.startGuest('Tamu NawakAi');
      setUser(res.user);
      setNotice('Mode tamu aktif (workspace terisolasi aman).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memulai mode tamu.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await bffClient.logout();
      setUser(null);
      setNotice('Anda telah keluar dari sesi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--md-surface-container-low)',
        borderColor: 'var(--md-outline-variant)',
        color: 'var(--md-on-surface)',
      }}
      className="rounded-[28px] border p-5 sm:p-6 space-y-4 nawak-card-surface"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 style={{ color: 'var(--md-primary)' }} className="font-display font-semibold text-sm">
          Sinkronisasi Akun &amp; Sesi
        </h3>
        {user && (
          <span
            style={{
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
          >
            {user.isGuest ? 'Mode Tamu' : 'Tersinkron'}
          </span>
        )}
      </div>

      {user ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: 'var(--md-primary-container)',
                color: 'var(--md-on-primary-container)',
              }}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0"
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{user.displayName}</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs truncate">
                {user.email || 'Sesi tamu terisolasi'}
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleLogout()}
            style={{
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[42px] px-4 rounded-2xl border text-xs font-semibold inline-flex items-center gap-2 nawak-row-interactive m3-pressable"
          >
            <LogOut className="w-4 h-4" />
            Keluar dari Akun
          </button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              style={
                mode === 'login'
                  ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                  : {
                      backgroundColor: 'var(--md-surface-container)',
                      color: 'var(--md-on-surface-variant)',
                    }
              }
              className="flex-1 min-h-[38px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              style={
                mode === 'register'
                  ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                  : {
                      backgroundColor: 'var(--md-surface-container)',
                      color: 'var(--md-on-surface-variant)',
                    }
              }
              className="flex-1 min-h-[38px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Daftar
            </button>
          </div>

          {mode === 'register' && (
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nama panggilan"
              style={{
                backgroundColor: 'var(--md-surface-container)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full min-h-[42px] px-3.5 rounded-2xl border text-sm focus:outline-none"
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email akun"
            style={{
              backgroundColor: 'var(--md-surface-container)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full min-h-[42px] px-3.5 rounded-2xl border text-sm focus:outline-none"
          />

          <input
            type="password"
            required
            minLength={mode === 'register' ? 8 : 1}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'register' ? 'Password (min. 8 karakter)' : 'Password'}
            style={{
              backgroundColor: 'var(--md-surface-container)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full min-h-[42px] px-3.5 rounded-2xl border text-sm focus:outline-none"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[42px] px-5 rounded-2xl text-xs font-semibold m3-pressable disabled:opacity-60"
            >
              {loading ? 'Memproses...' : mode === 'register' ? 'Buat Akun' : 'Masuk'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGuest()}
              style={{
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[42px] px-4 rounded-2xl border text-xs font-medium nawak-row-interactive m3-pressable"
            >
              Lanjut sebagai Tamu
            </button>
          </div>
        </form>
      )}

      {error && (
        <p style={{ color: 'var(--md-error)' }} className="text-xs font-medium">
          {error}
        </p>
      )}
      {notice && (
        <p style={{ color: 'var(--md-success)' }} className="text-xs font-medium">
          {notice}
        </p>
      )}
    </div>
  );
};
