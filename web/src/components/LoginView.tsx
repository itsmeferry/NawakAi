/**
 * Layar Login NawakAi — port persis preview ACC Ferry 2026-12-25
 * (zip login-nawakai-final): tanpa partikel; maskot resmi mengintip
 * ala ikon launcher (rotasi 12deg, crop kiri+bawah, dari balik
 * sheet); mata geometri resmi pack (rect 143x343/140x343 layer
 * 637x450) morph kontinu smootherstep dengan ekspresi pack 27
 * mengikuti perilaku pengguna; tombol pill; hero dinamis
 * 8 sapaan acak sinkron ekspresi mata + dot aksen; username @ bawaan + saran otomatis + dadu acak +
 * status ketersediaan RPC; meter kekuatan password + konfirmasi;
 * ikon mata lihat/sembunyi; tombol Kembali pill chevron.
 * Warna Burgundy Official default, mengikuti palet aktif bila
 * pengguna sudah memilih palet. Hanya dirender gerbang saat tujuan
 * 'login'; sukses tidak push route — gerbang replace ke
 * Beranda/Onboarding.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import {
  checkUsernameAvailable,
  cleanUsername,
  isValidUsername,
  loginWithEmail,
  loginWithGoogle,
  evalPasswordStrength,
  randomUsername,
  registerWithEmail,
  usernameSuggestions,
  type LoginClientLike,
  type UsernameState,
} from '../services/loginFlow';
import './nawak-login.css';

type Mode = 'daftar' | 'masuk';
interface Pose { gx: number; gy: number; syL: number; syR: number; sx?: number; rot?: number }
const POSES: Record<string, Pose> = {
  center: { gx: 0, gy: 0, syL: 1, syR: 1 },
  right: { gx: 3.2, gy: 0.4, syL: 1, syR: 1 },
  left: { gx: -3.2, gy: 0.4, syL: 1, syR: 1 },
  curious: { gx: 1.6, gy: 1, syL: 1, syR: 0.42 },
  blink: { gx: 0, gy: 0, syL: 0.07, syR: 0.07 },
};
/* Peta ekspresi pack resmi NawakAi_Eyes_Pack_27 -> geometri mata,
   sama persis preview ACC. */
const EXPR: Record<string, Pose> = {
  happy: { gx: 0, gy: -0.6, syL: 0.32, syR: 0.32, sx: 1.06 },
  curious: { gx: 1.6, gy: 1, syL: 1, syR: 0.42, rot: -3 },
  excited: { gx: 0, gy: -1.2, syL: 1.14, syR: 1.14, sx: 0.94 },
  wink: { gx: 1, gy: 0.4, syL: 1, syR: 0.08, rot: 2 },
  goofy: { gx: -1.4, gy: 1.6, syL: 0.75, syR: 1.05, rot: 6 },
  focused: { gx: 0, gy: 1.4, syL: 0.45, syR: 0.45, sx: 1.05 },
  alert: { gx: 0, gy: -0.8, syL: 1.1, syR: 1.1, sx: 1.08 },
  cozy: { gx: 0, gy: 0.8, syL: 0.38, syR: 0.38 },
  joyful: { gx: 0, gy: -1, syL: 0.25, syR: 0.25, sx: 1.1 },
  relaxed: { gx: 0, gy: 1, syL: 0.3, syR: 0.3, sx: 1.12 },
  surprised: { gx: 0, gy: -0.6, syL: 1.18, syR: 1.18, sx: 1.12 },
  curiousUp: { gx: 0.8, gy: -1.6, syL: 1.05, syR: 0.7, rot: -4 },
  proud: { gx: 0, gy: -0.4, syL: 0.85, syR: 0.85 },
  laughing: { gx: 0, gy: -0.8, syL: 0.16, syR: 0.16, sx: 1.14 },
  shy: { gx: -2.6, gy: 1.6, syL: 0.14, syR: 0.14 },
  thinking: { gx: -2.2, gy: -1.4, syL: 0.6, syR: 0.6, rot: -3 },
  aha: { gx: 0, gy: -1.4, syL: 1.15, syR: 0.8 },
  smug: { gx: 2, gy: 0.6, syL: 0.5, syR: 0.5, rot: 3 },
  sneaky: { gx: 2.8, gy: 1.2, syL: 0.55, syR: 0.2 },
  laser: { gx: 0, gy: 1, syL: 0.35, syR: 0.35, sx: 0.9 },
  blissful: { gx: 0, gy: -0.4, syL: 0.22, syR: 0.22, sx: 1.08 },
};
const ss = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
function mix(a: Pose, b: Pose, k: number): Required<Pose> {
  const o = {} as Required<Pose>;
  for (const key of ['gx', 'gy', 'syL', 'syR', 'sx', 'rot'] as const) {
    o[key] = lerp(a[key] ?? (key === 'sx' ? 1 : 0), b[key] ?? (key === 'sx' ? 1 : 0), k);
  }
  return o;
}
function poseAt(t: number): Pose {
  if (t < 700) return POSES.center;
  if (t < 1300) return mix(POSES.center, POSES.right, ss((t - 700) / 600));
  if (t < 1900) return POSES.right;
  if (t < 2500) return mix(POSES.right, POSES.left, ss((t - 1900) / 600));
  if (t < 3100) return POSES.left;
  if (t < 3750) return mix(POSES.left, POSES.curious, ss((t - 3100) / 650));
  if (t < 4400) return POSES.curious;
  if (t < 4900) return mix(POSES.curious, POSES.center, ss((t - 4400) / 500));
  if (t < 5150) return mix(POSES.center, POSES.blink, ss((t - 4900) / 250));
  if (t < 5450) return mix(POSES.blink, POSES.center, ss((t - 5150) / 300));
  return POSES.center;
}

/* 8 sapaan hero preview v4, sinkron ekspresi mata maskot. */
const GREETINGS = [
  { text: 'Siap ngobrol,', expr: 'happy' },
  { text: 'Hai,', expr: 'wink' },
  { text: 'Ayo mulai,', expr: 'excited' },
  { text: 'Halo lagi,', expr: 'blissful' },
  { text: 'Ada ide apa,', expr: 'curiousUp' },
  { text: 'Gas ngobrol,', expr: 'joyful' },
  { text: 'Siap bantu,', expr: 'proud' },
  { text: 'Yuk lanjut,', expr: 'aha' },
] as const;
function initialGreetingIndex(): number {
  let last = '';
  try { last = window.localStorage.getItem('nawak_last_greet') || ''; } catch { /* abaikan */ }
  const candidates = GREETINGS.map((g, i) => ({ g, i })).filter((x) => x.g.text !== last);
  const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? { g: GREETINGS[0], i: 0 };
  try { window.localStorage.setItem('nawak_last_greet', pick.g.text); } catch { /* abaikan */ }
  return pick.i;
}

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
  </svg>
);
const EmailIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="3" fill="var(--nawak-login-accent,#FF8FAB)" />
    <path d="m4 7 8 6 8-6" stroke="#2B060E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const EyeIcon = ({ off }: { off?: boolean }) =>
  off ? (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 4l16 16" />
      <path d="M9.9 6.2A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17.6 17.6 0 0 1-3.3 3.7M6 8A16.9 16.9 0 0 0 2.5 12S6 18 12 18c1.5 0 2.8-.4 4-1" />
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />
    </svg>
  );

export interface LoginPaletteVars {
  deep: string;
  bg: string;
  bright: string;
  accent: string;
}
export const BURGUNDY_KLASIK_VARS: LoginPaletteVars = {
  deep: '#2B060E', bg: '#6E0F22', bright: '#9E1B32', accent: '#FF8FAB',
};

export function LoginView({
  client,
  redirectTo,
  palette = BURGUNDY_KLASIK_VARS,
  isAddAccountMode = false,
  onCancelAddAccount,
  onAccountAuthenticated,
}: {
  client: LoginClientLike | null;
  redirectTo?: string;
  palette?: LoginPaletteVars;
  isAddAccountMode?: boolean;
  onCancelAddAccount?: () => void;
  onAccountAuthenticated?: (userId: string) => void;
}) {
  const [view, setView] = useState<'choices' | 'form' | 'reset'>('choices');
  const [mode, setMode] = useState<Mode>('daftar');
  const [nickname, setNickname] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [uState, setUState] = useState<UsernameState>('empty');
  const [suggChosen, setSuggChosen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(() => usernameSuggestions('', ''));
  const [resetCooldown, setResetCooldown] = useState(0);
  const [resetSent, setResetSent] = useState(false);
  const [greetIdx, setGreetIdx] = useState(initialGreetingIndex);
  const [greetPop, setGreetPop] = useState(0);
  useEffect(() => {
    if (resetCooldown <= 0) return;
    const t = window.setTimeout(() => setResetCooldown((v) => Math.max(0, v - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resetCooldown]);
  const formOpen = view !== 'choices';
  const { registerBackInterceptor } = useApp();
  const viewRef = useRef(view);
  viewRef.current = view;
  // Back Android: form terbuka -> tutup form dulu (langkah 6).
  useEffect(
    () =>
      registerBackInterceptor(() => {
        if (viewRef.current === 'reset') {
          setView('form');
          return true;
        }
        if (viewRef.current === 'form') {
          setView('choices');
          return true;
        }
        if (isAddAccountMode && onCancelAddAccount) {
          onCancelAddAccount();
          return true;
        }
        return false;
      }),
    [isAddAccountMode, onCancelAddAccount, registerBackInterceptor]
  );
  const strength = useMemo(() => evalPasswordStrength(password, confirm), [password, confirm]);

  const heroName = useMemo(() => {
    const n = nickname.trim().split(/\s+/)[0];
    const u = cleanUsername(username);
    const base = n || (u ? u.split(/[._]/)[0] : '');
    return base ? base.charAt(0).toUpperCase() + base.slice(1) : 'Sam';
  }, [nickname, username]);

  /* --- mata maskot: state di ref agar rAF tidak memicu render --- */
  const peekRef = useRef<HTMLDivElement>(null);
  const eyeSvgRef = useRef<SVGSVGElement>(null);
  const eyeLRef = useRef<SVGRectElement>(null);
  const eyeRRef = useRef<SVGRectElement>(null);
  const shadowLRef = useRef<SVGRectElement>(null);
  const shadowRRef = useRef<SVGRectElement>(null);
  const eyeState = useRef({
    mode: 'idle' as 'idle' | 'typing' | 'password' | 'peek',
    exprName: 'curious',
    exprUntil: 0,
    caretX: 0,
    formOpen: false,
  });
  eyeState.current.formOpen = formOpen;
  const setExpr = (name: string, ms = 1800) => {
    eyeState.current.exprName = name;
    eyeState.current.exprUntil = performance.now() + ms;
  };
  const greetIdxRef = useRef(greetIdx);
  useEffect(() => { setExpr(GREETINGS[greetIdxRef.current].expr, 2800); }, []);
  const cycleGreeting = () => {
    const next = (greetIdx + 1) % GREETINGS.length;
    setGreetIdx(next);
    setGreetPop((v) => v + 1);
    try { window.localStorage.setItem('nawak_last_greet', GREETINGS[next].text); } catch { /* abaikan */ }
    setExpr(GREETINGS[next].expr, 2800);
  };

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    let cur: Required<Pose> = mix(POSES.center, POSES.center, 0);
    const frame = (now: number) => {
      const st = eyeState.current;
      const el = (now - t0) % 6400;
      const intro = ss(Math.min(1, (now - t0) / 1100));
      let p: Pose = poseAt(el);
      const idleCycle = ['curious', 'proud', 'cozy', 'curiousUp', 'smug', 'relaxed'];
      if (now < st.exprUntil && EXPR[st.exprName]) p = { ...EXPR[st.exprName] };
      else if (st.mode === 'typing') p = { gx: st.caretX, gy: 1.6, syL: 1, syR: 1 };
      else if (st.formOpen) p = EXPR.focused;
      else if (el > 5450) p = EXPR[idleCycle[Math.floor(now / 6400) % idleCycle.length]];
      if (st.mode === 'typing' && now < st.exprUntil) p = { ...p, gx: st.caretX };
      const rise = lerp(46, 0, intro) + (st.formOpen ? 7 : 0) + Math.sin(now / 1400) * 0.7;
      const tilt = lerp(20, 12, intro) + Math.sin(now / 1800) * 0.8;
      if (peekRef.current) peekRef.current.style.transform = `translateY(${rise}%) rotate(${tilt}deg)`;
      cur = mix(cur, p, 0.12);
      const q = cur;
      if (eyeSvgRef.current) eyeSvgRef.current.style.transform = `translate3d(${q.gx}%,${q.gy}%,0)`;
      const eyeT = (side: 'L' | 'R') =>
        `rotate(${q.rot}deg) scale(${q.sx},${side === 'L' ? q.syL : q.syR})`;
      const shadowT = (side: 'L' | 'R') =>
        `translateY(4px) rotate(${q.rot}deg) scale(${q.sx},${side === 'L' ? q.syL : q.syR})`;
      if (eyeLRef.current) eyeLRef.current.style.transform = eyeT('L');
      if (eyeRRef.current) eyeRRef.current.style.transform = eyeT('R');
      const shadowOpacity = String(0.35 + 0.4 * Math.min(q.syL, q.syR));
      if (shadowLRef.current) { shadowLRef.current.style.transform = shadowT('L'); shadowLRef.current.style.opacity = shadowOpacity; }
      if (shadowRRef.current) { shadowRRef.current.style.transform = shadowT('R'); shadowRRef.current.style.opacity = shadowOpacity; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onFocusField = (id: string, type?: string) => {
    const st = eyeState.current;
    if (id === 'pw' || id === 'pw2') {
      st.mode = type === 'password' ? 'password' : 'peek';
      setExpr(type === 'password' ? 'shy' : 'sneaky', 999999);
    } else {
      if (id === 'username') setSuggChosen(false);
      st.mode = 'typing';
      setExpr(id === 'username' ? 'curiousUp' : id === 'email' ? 'focused' : 'curious', 999999);
    }
  };
  const onBlurField = () => {
    window.setTimeout(() => {
      const active = document.activeElement;
      if (!active || active.tagName !== 'INPUT') {
        eyeState.current.mode = 'idle';
        eyeState.current.exprUntil = 0;
      }
    }, 120);
  };
  const onCaret = (e: React.SyntheticEvent<HTMLInputElement>) => {
    if (eyeState.current.mode === 'typing') {
      eyeState.current.caretX = Math.min(3.2, (e.currentTarget.selectionStart ?? 0) * 0.18);
    }
  };

  /* --- username --- */
  const checkTimer = useRef<number>(0);
  const checkSeq = useRef<number>(0);
  const runUsernameCheck = async (value: string) => {
    const seq = ++checkSeq.current;
    const state = client?.checkUsername
      ? await client.checkUsername(value)
      : await checkUsernameAvailable(
          client?.rpc ? { rpc: client.rpc.bind(client) } : null,
          value
        );
    if (seq !== checkSeq.current) return state;
    setUState(state);
    if (state === 'ok') { setSuggChosen(true); setExpr('happy', 1600); }
    else if (state === 'taken') { setSuggChosen(false); setExpr('surprised', 1800); setSuggestions(usernameSuggestions(nickname, email)); }
    else if (state === 'invalid') { setSuggChosen(false); setExpr('focused', 1600); }
    else if (state === 'empty') setSuggChosen(false);
    return state;
  };
  const onUsernameInput = (raw: string) => {
    const v = cleanUsername(raw);
    setUsername(v);
    if (!v) setSuggChosen(false);
    setSuggestions(usernameSuggestions(nickname, email));
    window.clearTimeout(checkTimer.current);
    checkSeq.current += 1;
    setUState(v ? 'checking' : 'empty');
    checkTimer.current = window.setTimeout(() => void runUsernameCheck(v), 450);
  };
  const pickUser = (s: string) => {
    setUsername(s);
    setSuggChosen(true);
    void runUsernameCheck(s);
  };
  const randomUser = (silent = false) => {
    const s = randomUsername();
    setUsername(s);
    if (!silent) { setSuggChosen(true); setExpr('excited', 1400); }
    setSuggestions(usernameSuggestions(nickname, email));
    void runUsernameCheck(s);
  };
  const uStatText =
    uState === 'checking' ? `Memeriksa @${username}…`
    : uState === 'ok' ? `✓ @${username} tersedia`
    : uState === 'taken' ? `✕ @${username} sudah digunakan`
    : uState === 'invalid' ? '4–20 karakter, mulai huruf, hanya huruf kecil/angka/._'
    : uState === 'unknown' && username ? 'Pemeriksaan username belum aktif (Firebase belum dikonfigurasi).'
    : '';

  const openForm = (m: Mode) => {
    setMode(m);
    setMsg('');
    setView('form');
    if (m === 'daftar' && !username) randomUser(true);
  };
  const switchMode = () => {
    const next: Mode = mode === 'daftar' ? 'masuk' : 'daftar';
    setMode(next);
    setMsg('');
    if (next === 'daftar' && !username) randomUser(true);
  };

  const openReset = () => {
    setMode('masuk');
    setMsg('');
    setResetSent(false);
    setView('reset');
    setExpr('thinking', 1800);
  };
  const backToLogin = () => {
    setMode('masuk');
    setMsg('');
    setView('form');
  };

  async function google() {
    if (!client) { setMsg('Login belum diaktifkan: konfigurasi Firebase belum diisi.'); return; }
    setBusy(true);
    setMsg('');
    try {
      const r = await loginWithGoogle(client, redirectTo);
      if (!r.ok) { setMsg(r.error); setExpr('alert', 2000); return; }
      if ('userId' in r && typeof r.userId === 'string' && onAccountAuthenticated) {
        onAccountAuthenticated(r.userId);
      }
    } catch {
      setMsg('Login Google tidak tersedia di APK ini. Gunakan Email & kata sandi.');
      setExpr('alert', 2000);
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword(e?: React.FormEvent) {
    e?.preventDefault();
    if (resetCooldown > 0) { setMsg(`Tunggu ${resetCooldown} detik sebelum mengirim ulang tautan reset.`); return; }
    if (!client) { setMsg('Login belum diaktifkan: konfigurasi Firebase belum diisi.'); return; }
    const targetEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setMsg('Masukkan email yang valid terlebih dahulu untuk reset kata sandi.');
      setExpr('focused', 1600);
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      const { error } = await client.auth.resetPasswordForEmail(targetEmail, redirectTo ? { redirectTo } : undefined);
      setBusy(false);
      if (error) {
        setMsg(typeof error === 'string' ? error : 'Gagal mengirim email reset. Coba lagi.');
        setExpr('alert', 1800);
        return;
      }
      setResetCooldown(30);
      setResetSent(true);
      setMsg('');
      setExpr('happy', 1800);
    } catch {
      setBusy(false);
      setMsg('Gagal mengirim email reset. Periksa koneksimu.');
      setExpr('alert', 1800);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!client) { setMsg('Login belum diaktifkan: konfigurasi Firebase belum diisi.'); return; }
    if (mode === 'daftar') {
      const state = await runUsernameCheck(username);
      if (state === 'taken' || state === 'invalid' || state === 'empty') {
        setMsg(state === 'taken' ? 'Username sudah digunakan, pilih saran lain.' : 'Periksa username dulu.');
        setExpr('alert', 2000);
        return;
      }
      if (password !== confirm) { setMsg('Konfirmasi kata sandi belum sama.'); setExpr('goofy', 2000); return; }
      if (strength.score < 5) { setMsg('Kata sandi belum memenuhi 5 syarat: minimal 8 karakter, huruf besar, huruf kecil, angka, dan simbol.'); setExpr('cozy', 2000); return; }
    }
    setBusy(true);
    setMsg('');
    try {
      const r = mode === 'masuk'
        ? await loginWithEmail(client, email, password)
        : await registerWithEmail(client, email, password, { nickname, username });
      if (!r.ok) { setMsg(r.error); setExpr('alert', 2000); return; }
      setExpr('blissful', 2600);
      if ('needsEmailConfirmation' in r && r.needsEmailConfirmation) {
        setMsg('Cek emailmu untuk konfirmasi, lalu masuk.');
      }
      if (r.userId && onAccountAuthenticated) {
        onAccountAuthenticated(r.userId);
      }
    } catch {
      setMsg('Gagal memproses akun. Periksa koneksi lalu coba lagi.');
      setExpr('alert', 2000);
    } finally {
      setBusy(false);
    }
    /* Sukses: listener auth langkah 3 mengubah isAuthenticated,
       gerbang replace ke Beranda/Onboarding. */
  }

  const pwMsg = !password
    ? 'Kata sandi harus mengandung;'
    : strength.score < 5
      ? `Kata sandi ${strength.label.toLowerCase()}. Harus mengandung;`
      : confirm && confirm !== password
        ? 'Konfirmasi belum sama'
        : 'Kata sandi kuat ✓';

  return (
    <main
      className={`nawak-login${formOpen ? ' is-form-open' : ''}`}
      style={{
        ['--nawak-login-deep' as string]: palette.deep,
        ['--nawak-login-bg' as string]: palette.bg,
        ['--nawak-login-bright' as string]: palette.bright,
        ['--nawak-login-accent' as string]: palette.accent,
      }}
    >
      <section className="nawak-login__hero">
        <h1 title="Ketuk sapaan untuk mencoba variasi ekspresi" onClick={cycleGreeting} style={{ cursor: 'pointer' }}>
          <span key={greetPop} className={`nawak-login__hero-greet${greetPop ? ' is-pop' : ''}`}>{GREETINGS[greetIdx].text}</span>{' '}
          <span className="nawak-login__hero-name">{heroName}</span>
          <span className="nawak-login__dot" aria-hidden="true" />
        </h1>
        <div className="nawak-login__peek" ref={peekRef} aria-hidden="true">
          <img className="nawak-login__body" src="/splash/assets/mascot_eyeless_ultra_hd.png" alt="" />
          <svg className="nawak-login__eye-svg" ref={eyeSvgRef} viewBox="0 0 637 450" aria-hidden="true">
            <defs>
              <radialGradient id="nawak-login-eye-shadow-grad" cx="50%" cy="42%" r="58%">
                <stop offset="0%" stopColor="rgba(90,55,70,.20)" />
                <stop offset="55%" stopColor="rgba(90,55,70,.08)" />
                <stop offset="100%" stopColor="rgba(70,40,55,0)" />
              </radialGradient>
            </defs>
            <rect className="nawak-login__eye-shadow" ref={shadowLRef} fill="url(#nawak-login-eye-shadow-grad)" x="96" y="50" width="162" height="360" rx="81" />
            <rect className="nawak-login__eye-shadow" ref={shadowRRef} fill="url(#nawak-login-eye-shadow-grad)" x="372" y="50" width="158" height="360" rx="79" />
            <rect className="nawak-login__eye-morph" ref={eyeLRef} fill="#1B2436" x="105" y="57" width="143" height="343" rx="71" />
            <rect className="nawak-login__eye-morph" ref={eyeRRef} fill="#1B2436" x="381" y="57" width="140" height="343" rx="70" />
          </svg>
        </div>
      </section>
      <section className="nawak-login__sheet">
        <div className="nawak-login__inner">
          {view === 'choices' ? (
            <div className="nawak-login__view is-on">
              {isAddAccountMode && onCancelAddAccount && (
                <button type="button" className="nawak-login__back" aria-label="Batal tambah akun" onClick={onCancelAddAccount}>
                  <span className="nawak-login__bic">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                  </span>
                  Kembali ke Profil
                </button>
              )}
              <button type="button" className="nawak-login__btn google" disabled={busy} onClick={google} onMouseEnter={() => setExpr('excited', 900)}>
                <GoogleIcon /> Continue with Google
              </button>
              <button type="button" className="nawak-login__btn email" onClick={() => openForm('daftar')} onMouseEnter={() => setExpr('excited', 900)}>
                <EmailIcon /> Sign up with email
              </button>
              <button type="button" className="nawak-login__btn login" onClick={() => openForm('masuk')} onMouseEnter={() => setExpr('excited', 900)}>
                Log in
              </button>
              <p className="nawak-login__msg" role="alert">{msg}</p>
            </div>
          ) : view === 'reset' ? (
            <div className="nawak-login__view is-on">
              <button type="button" className="nawak-login__back" aria-label="Kembali ke Log in" onClick={backToLogin}>
                <span className="nawak-login__bic">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                </span>
                Kembali
              </button>
              <h2>Lupa kata sandi</h2>
              <p className="nawak-login__subtitle">Masukkan email akunmu, kami kirim tautan untuk membuat kata sandi baru.</p>
              {resetSent ? (
                <>
                  <div className="nawak-login__reset-ok" role="status">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#30C48D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" /><path d="m8.5 12.2 2.4 2.4 4.6-4.8" />
                    </svg>
                    <div>
                      <strong>Cek kotak masukmu</strong>
                      <p>Bila <b>{email.trim()}</b> terdaftar, tautan reset kata sandi telah dikirim. Periksa juga folder spam/promosi, lalu buka tautannya untuk membuat kata sandi baru.</p>
                    </div>
                  </div>
                  <p className="nawak-login__msg" role="alert">{msg}</p>
                  <button type="button" className="nawak-login__btn primary" onClick={backToLogin}>
                    Kembali ke Log in
                  </button>
                  <button type="button" className="nawak-login__switch" disabled={busy || resetCooldown > 0} onClick={() => void forgotPassword()} style={{ opacity: resetCooldown > 0 ? 0.45 : 0.85 }}>
                    {resetCooldown > 0 ? `Kirim ulang tautan reset (${resetCooldown}s)` : 'Kirim ulang tautan reset'}
                  </button>
                </>
              ) : (
                <form onSubmit={forgotPassword}>
                  <label>
                    Email
                    <span className="nawak-login__field">
                      <span className="nawak-login__lead-ic" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="3" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
                      </span>
                      <input id="reset-email" type="email" autoComplete="email" required placeholder="nama@email.com" value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={() => onFocusField('email')} onBlur={onBlurField} onInput={onCaret} />
                    </span>
                  </label>
                  <p className="nawak-login__msg" role="alert">{msg}</p>
                  <button type="submit" className="nawak-login__btn primary" disabled={busy || resetCooldown > 0} onMouseEnter={() => setExpr('excited', 900)}>
                    {busy ? 'Mengirim…' : resetCooldown > 0 ? `Tunggu ${resetCooldown}s` : 'Kirim tautan reset'}
                  </button>
                  <button type="button" className="nawak-login__switch" onClick={backToLogin}>
                    Ingat kata sandimu? <span className="nawak-login__switch-accent">Log in</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="nawak-login__view is-on">
              <button type="button" className="nawak-login__back" aria-label="Kembali ke pilihan login" onClick={() => setView('choices')}>
                <span className="nawak-login__bic">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                </span>
                Kembali
              </button>
              <h2>{mode === 'daftar' ? 'Buat akun' : 'Log in'}</h2>
              {mode === 'daftar' && (
                <p className="nawak-login__subtitle">Satu akun untuk lanjut ke NawakAi di semua perangkat.</p>
              )}
              <form onSubmit={submit}>
                {mode === 'daftar' && (
                  <>
                    <label>
                      Nama panggilan
                      <span className="nawak-login__field">
                        <span className="nawak-login__lead-ic" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" /></svg>
                        </span>
                        <input id="nick" type="text" autoComplete="name" placeholder="Panggilan kamu" value={nickname}
                          onChange={(e) => { setNickname(e.target.value); setSuggestions(usernameSuggestions(e.target.value, email)); }}
                          onFocus={() => onFocusField('nick')} onBlur={onBlurField} onInput={onCaret} />
                      </span>
                    </label>
                    <label>
                      Username
                      <span className="nawak-login__field nawak-login__userwrap">
                        <span className="nawak-login__at" aria-hidden="true">@</span>
                        <input id="username" type="text" autoComplete="username" placeholder="usernamekamu" maxLength={20} value={username}
                          onChange={(e) => onUsernameInput(e.target.value)}
                          onFocus={() => onFocusField('username')} onBlur={onBlurField} onInput={onCaret} />
                        <button type="button" className="nawak-login__dice" title="Buat username acak" aria-label="Buat username acak" onClick={() => randomUser()}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8.5" cy="8.5" r="1.25" fill="currentColor" stroke="none" /><circle cx="15.5" cy="8.5" r="1.25" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" /><circle cx="8.5" cy="15.5" r="1.25" fill="currentColor" stroke="none" /><circle cx="15.5" cy="15.5" r="1.25" fill="currentColor" stroke="none" /></svg>
                        </button>
                      </span>
                    </label>
                    <p className={`nawak-login__ustat${uState === 'ok' ? ' ok' : uState === 'taken' || uState === 'invalid' ? ' taken' : ' check'}`} role="status">
                      {uState === 'ok' && (
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#30C48D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" /><path d="m8.5 12.2 2.4 2.4 4.6-4.8" />
                        </svg>
                      )}
                      <span>{uState === 'ok' ? uStatText.replace(/^[✓✔]\s*/, '').replace(/\s*[✓✔]$/, '') : uStatText}</span>
                    </p>
                    <div className={`nawak-login__sugg${suggChosen ? ' is-hidden' : ''}`}>
                      {suggestions.map((s) => (
                        <button key={s} type="button" onClick={() => pickUser(s)}>@{s}</button>
                      ))}
                    </div>
                  </>
                )}
                <label>
                  Email
                  <span className="nawak-login__field">
                    <span className="nawak-login__lead-ic" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="3" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
                    </span>
                    <input id="email" type="email" autoComplete="email" required placeholder="nama@email.com" value={email}
                      onChange={(e) => { setEmail(e.target.value); if (mode === 'daftar') setSuggestions(usernameSuggestions(nickname, e.target.value)); }}
                      onFocus={() => onFocusField('email')} onBlur={onBlurField} onInput={onCaret} />
                  </span>
                </label>
                <label>
                  Kata sandi
                  <span className="nawak-login__field nawak-login__pw">
                    <span className="nawak-login__lead-ic" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="3" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                    </span>
                    <input id="pw" type={showPw ? 'text' : 'password'} autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'} required
                      placeholder={mode === 'daftar' ? 'Minimal 8 karakter' : 'Kata sandi kamu'} value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (mode === 'daftar') {
                          const s = evalPasswordStrength(e.target.value, confirm);
                          if (s.valid) setExpr('blissful', 1800);
                          else if (e.target.value && s.score < 5) setExpr('thinking', 1200);
                        }
                      }}
                      onFocus={(e) => onFocusField('pw', e.currentTarget.type)} onBlur={onBlurField} onInput={onCaret} />
                    <button type="button" className="eye" aria-label={showPw ? 'Sembunyi kata sandi' : 'Lihat kata sandi'}
                      onClick={() => { setShowPw(!showPw); setExpr(!showPw ? 'sneaky' : 'shy', 2200); }}>
                      <EyeIcon off={showPw} />
                    </button>
                  </span>
                </label>
                {mode === 'daftar' && (
                  <>
                    <div className="nawak-login__pw-card">
                      <div className="nawak-login__meter" role="img" aria-label={`Kekuatan kata sandi: ${strength.label}, ${strength.score} dari 5`}>
                        {[0, 1, 2, 3, 4].map((i) => (
                          <i key={i} className={i < strength.score ? `on${Math.min(strength.score, 3)}` : ''}
                            style={i < strength.score ? { background: ['#E5484D', '#F08C2E', '#F5B544', '#7BC96F', '#30C48D'][strength.score - 1] } : undefined} />
                        ))}
                      </div>
                      <p className="nawak-login__pwmsg">Kata sandi wajib memenuhi semua syarat:</p>
                      <ul className="nawak-login__checks">
                        {[
                          { ok: strength.len, label: 'Minimal 8 karakter' },
                          { ok: strength.up, label: 'Minimal 1 huruf besar' },
                          { ok: strength.lo, label: 'Minimal 1 huruf kecil' },
                          { ok: strength.num, label: 'Minimal 1 angka' },
                          { ok: strength.sym, label: 'Minimal 1 simbol' },
                        ].map((rule) => (
                          <li key={rule.label} className={rule.ok ? 'ok' : ''}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <circle cx="12" cy="12" r="9.5" />
                              {rule.ok && <path d="m8.5 12.2 2.4 2.4 4.6-4.8" />}
                            </svg>
                            <span>{rule.label}</span>
                          </li>
                        ))}
                      </ul>
                      <span className="sr-only">{pwMsg}</span>
                    </div>
                    <label>
                      Konfirmasi kata sandi
                      <span className="nawak-login__field nawak-login__pw">
                        <span className="nawak-login__lead-ic" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></svg>
                        </span>
                        <input id="pw2" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" placeholder="Ulangi kata sandi" value={confirm}
                          onChange={(e) => {
                            setConfirm(e.target.value);
                            if (strength.score === 5 && e.target.value === password && password) setExpr('blissful', 1800);
                          }}
                          onFocus={(e) => onFocusField('pw2', e.currentTarget.type)} onBlur={onBlurField} onInput={onCaret} />
                        <button type="button" className="eye" aria-label={showConfirm ? 'Sembunyi konfirmasi kata sandi' : 'Lihat konfirmasi kata sandi'}
                          onClick={() => { setShowConfirm(!showConfirm); setExpr(!showConfirm ? 'sneaky' : 'shy', 2200); }}>
                          <EyeIcon off={showConfirm} />
                        </button>
                      </span>
                    </label>
                  </>
                )}
                {mode === 'masuk' && (
                  <button type="button" className="nawak-login__forgot" onClick={openReset}>
                    Lupa kata sandi?
                  </button>
                )}
                <p className="nawak-login__msg" role="alert">{msg}</p>
                <button type="submit" className="nawak-login__btn primary" disabled={busy} onMouseEnter={() => setExpr('excited', 900)}>
                  {busy ? 'Memproses…' : mode === 'daftar' ? 'Buat akun' : 'Log in'}
                </button>
              </form>
              <button type="button" className="nawak-login__switch" onClick={switchMode}>
                {mode === 'daftar'
                  ? <>Sudah punya akun? <span className="nawak-login__switch-accent">Log in</span></>
                  : <>Belum punya akun? <span className="nawak-login__switch-accent">Sign up</span></>}
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
