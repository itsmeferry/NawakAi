import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import '../../styles/nawak-profile.css';
import {
  COUNTRIES,
  MASCOT_EXPRS,
  MASCOT_SRC,
  NATIONAL_LANGS,
  REGIONAL_LANGS,
  evalPasswordStrength,
  formatLocalGroups,
  initialsOf,
  type AgeGroup,
  type AvatarMode,
  type ProfileScreen,
} from './profileData';
import { clearPin, isPinSet, loadAppLock, setBiometricEnabled, setPin, verifyPin } from '../../services/appLock';
import { useApp } from '../../state/AppContext';
import { Eye, EyeOff } from 'lucide-react';
import { PasswordStrengthCard } from '../PasswordStrengthCard';

export interface ProfileViewProps {
  initialName?: string;
  username?: string;
  email?: string;
  emailVerified?: boolean;
  planLabel?: string;
  themeLabel?: string;
  onBack?: () => void;
  onSignOut?: () => void;
  onNameChange?: (name: string) => void;
  initialAvatarPreset?: string | null;
  onAvatarChange?: (preset: string) => Promise<{ ok: boolean; error?: string }>;
  initialAgeGroup?: string | null;
  onAgeChange?: (age: 'under_18'|'18_plus') => void;
  initialLanguage?: string | null;
  onLanguageChange?: (name: string, shortLabel: string) => void;
  initialPhone?: string | null;
  onPhoneChange?: (phoneNumber: string) => Promise<{ ok: boolean; error?: string }>;
  onChangePassword?: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
}

type SheetKind =
  | null
  | 'signout'
  | 'editName'
  | 'avatar'
  | 'phone'
  | 'country'
  | 'age'
  | 'pin'
  | 'changePw'
  | 'devices'
  | 'accounts';

const CheckSvg = ({ sm = false }: { sm?: boolean }) => (
  <svg
    width={sm ? 11 : 13}
    height={sm ? 11 : 13}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

const SmartLangIcon = () => (
  <svg
    width="23"
    height="23"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m5 8 6 6" />
    <path d="m4 14 6-6 2-3" />
    <path d="M2 5h12" />
    <path d="M7 2h1" />
    <path d="m22 22-5-10-5 10" />
    <path d="M14 18h6" />
  </svg>
);

const FingerprintIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
    <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
    <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
    <path d="M2 12a10 10 0 0 1 18-6" />
    <path d="M2 16h.01" />
    <path d="M21.8 16c.2-2 .131-5.354 0-6" />
    <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
    <path d="M8.65 22c.21-.66.45-1.32.57-2" />
    <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
  </svg>
);

const ChevronRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

const BackChevron = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

const MascotAvatar: React.FC<{ exprKey: string }> = ({ exprKey }) => {
  const ex = MASCOT_EXPRS.find((e) => e.key === exprKey) ?? MASCOT_EXPRS[0];
  return (
    <div className="pf-av-mascot">
      <div
        className="pf-av-mascot-inner"
        style={{ '--m-rot': ex.rot, '--m-sc': ex.sc } as React.CSSProperties}
      >
        <img src={MASCOT_SRC} alt="Maskot NawakAi" />
        <svg viewBox="0 0 637 450" aria-hidden="true">
          <rect
            fill="#1B2436"
            x="105"
            y="57"
            width="143"
            height="343"
            rx="71"
            style={{ transform: ex.tL }}
          />
          <rect
            fill="#1B2436"
            x="381"
            y="57"
            width="140"
            height="343"
            rx="70"
            style={{ transform: ex.tR }}
          />
        </svg>
      </div>
    </div>
  );
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  initialName = 'Pengguna NawakAi',
  username = '',
  email = '',
  emailVerified = false,
  planLabel = 'Gratis',
  themeLabel = 'Burgundi',
  onBack,
  onSignOut,
  onNameChange,
  initialAvatarPreset,
  onAvatarChange,
  initialAgeGroup,
  onAgeChange,
  initialLanguage,
  onLanguageChange,
  initialPhone,
  onPhoneChange,
  onChangePassword,
}) => {
  const { registerBackInterceptor } = useApp();
  const [screen, setScreen] = useState<ProfileScreen>('menu');
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [name, setName] = useState(initialName);
  const [draftName, setDraftName] = useState(initialName);

  const savedPreset = initialAvatarPreset || (() => { try { return window.localStorage.getItem('nawakai_avatar_preset_local'); } catch { return null; } })();
  const [avMode, setAvMode] = useState<AvatarMode>(savedPreset === 'initials' ? 'initials' : 'mascot');
  const [avExpr, setAvExpr] = useState<string>(savedPreset?.startsWith('mascot:') ? savedPreset.slice(7) : 'happy');
  const [draftAvMode, setDraftAvMode] = useState<AvatarMode>(avMode);
  const [draftAvExpr, setDraftAvExpr] = useState<string>(avExpr);

  const [notifOn, setNotifOn] = useState(true);
  const [bioOn, setBioOn] = useState(() => loadAppLock().biometricEnabled);
  const [pinSet, setPinSet] = useState(() => isPinSet());
  const [pinOld, setPinOld] = useState('');
  const [currentPw, setCurrentPw] = useState('');
  const [pinDraft, setPinDraft] = useState('');

  const [ageKey, setAgeKey] = useState<AgeGroup>(initialAgeGroup==='under_18'?'under18':'adult');
  const [langName, setLangName] = useState('Pintar');
  const [langShort, setLangShort] = useState('Pintar');

  const [phoneCC, setPhoneCC] = useState('+62');
  const [countryQuery, setCountryQuery] = useState('');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [savedPhone, setSavedPhone] = useState(initialPhone || 'Belum diatur');

  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  useEffect(()=>{ if(initialAvatarPreset){ setAvMode(initialAvatarPreset==='initials'?'initials':'mascot'); if(initialAvatarPreset.startsWith('mascot:')) setAvExpr(initialAvatarPreset.slice(7)); } },[initialAvatarPreset]);
  useEffect(()=>{ setName(initialName); setDraftName(initialName); },[initialName]);
  useEffect(()=>{ if(initialPhone) setSavedPhone(initialPhone); },[initialPhone]);
  const openAvatarSheet=()=>{ setDraftAvMode(avMode); setDraftAvExpr(avExpr); setSheet('avatar'); };
  const saveAvatar=async()=>{ const preset=draftAvMode==='initials'?'initials':`mascot:${draftAvExpr}`; setAvMode(draftAvMode); setAvExpr(draftAvExpr); try{ window.localStorage.setItem('nawakai_avatar_preset_local',preset);}catch{} setSheet(null); const res=await onAvatarChange?.(preset); if(res && !res.ok){ showToast(res.error||'Perubahan disimpan di perangkat. Sinkronisasi cloud belum berhasil.'); } else { showToast('Avatar berhasil diperbarui'); } };
  const country = useMemo(
    () => COUNTRIES.find((c) => c.code === phoneCC) ?? COUNTRIES[0],
    [phoneCC],
  );
  const pwEval = useMemo(() => evalPasswordStrength(newPw, confirmPw), [newPw, confirmPw]);
  const ageLabel = ageKey === 'under18' ? 'Di bawah 18 tahun' : '18 tahun ke atas';
  const curExprObj = useMemo(
    () => MASCOT_EXPRS.find((e) => e.key === avExpr) ?? MASCOT_EXPRS[0],
    [avExpr],
  );

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.includes(q),
    );
  }, [countryQuery]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  // Back hierarkis satu tingkat: sheet -> tutup sheet; sub-screen
  // (detail/security/lang) -> menu Profil; menu -> route sebelumnya
  // (ditangani goBack AppContext, interceptor tidak mengambilnya).
  useEffect(() => {
    if (!sheet && screen === 'menu') return;
    return registerBackInterceptor(() => {
      if (sheet) {
        setSheet(null);
        return true;
      }
      if (screen !== 'menu') {
        setScreen('menu');
        return true;
      }
      return false;
    });
  }, [sheet, screen, registerBackInterceptor]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheet(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet]);

  const handlePickLang = (nextName: string, nextShort: string) => {
    setLangName(nextName);
    setLangShort(nextShort);
    onLanguageChange?.(nextName, nextShort);
    showToast(`Bahasa diubah ke ${nextName}`);
  };

  const handleSaveName = () => {
    const cleaned = draftName.trim();
    if (!cleaned) return;
    setName(cleaned);
    onNameChange?.(cleaned);
    setSheet(null);
    showToast('Nama berhasil diperbarui');
  };

  const handleSavePhone = async () => {
    const digits = phoneLocal.replace(/[^0-9]/g, '').replace(/^0+/, '');
    if (!digits) return;
    const e164 = `${phoneCC}${digits}`;
    setSavedPhone(e164);
    setSheet(null);
    const res = await onPhoneChange?.(e164);
    if (res && !res.ok) {
      showToast(res.error || 'Perubahan disimpan di perangkat. Sinkronisasi cloud belum berhasil.');
    } else {
      showToast('Nomor telepon disimpan');
    }
  };

  return (
    <main className="nawak-profile-root">
      {/* SCREEN 1: PROFIL */}
      <section className={`pf-screen ${screen === 'menu' ? 'active' : ''}`} id="screenMenu">
        <header className="pf-topbar">
          <button type="button" className="pf-icon-pill" aria-label="Kembali" onClick={onBack}>
            <BackChevron />
          </button>
          <div className="pf-title-pill">Profil</div>
          <div aria-hidden="true" />
        </header>

        <div
          className="pf-hero-card"
          role="button"
          tabIndex={0}
          onClick={() => setScreen('detail')}
          onKeyDown={(e) => e.key === 'Enter' && setScreen('detail')}
        >
          <div className={`pf-avatar ${avMode === 'mascot' ? 'is-mascot' : ''}`}>
            {avMode === 'mascot' ? <MascotAvatar exprKey={avExpr} /> : initialsOf(name)}
          </div>
          <div className="pf-hero-info">
            <div className="pf-hero-name">{name}</div>
            <div className="pf-hero-badge">{planLabel}</div>
            <div className="pf-hero-meta">{username} · NawakAi · {themeLabel}</div>
          </div>
          <button
            type="button"
            className="pf-edit-btn"
            aria-label="Ubah nama"
            onClick={(e) => {
              e.stopPropagation();
              setDraftName(name);
              setSheet('editName');
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
        </div>

        <div className="pf-sec-label">Akun</div>
        <div className="pf-group">
          <button type="button" className="pf-row" onClick={() => setScreen('detail')}>
            <span className="pf-row-ic">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
              </svg>
            </span>
            <span className="pf-row-body">
              <span className="pf-row-title">Kelola Profil &amp; Nama</span>
              <span className="pf-row-sub">Email, telepon, usia &amp; akun terhubung</span>
            </span>
            <span className="pf-row-end"><ChevronRight /></span>
          </button>

          <button type="button" className="pf-row" onClick={() => setScreen('security')}>
            <span className="pf-row-ic">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="11" width="16" height="10" rx="3" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
            <span className="pf-row-body">
              <span className="pf-row-title">Keamanan &amp; Sesi</span>
              <span className="pf-row-sub">Biometrik, PIN, sandi &amp; perangkat aktif</span>
            </span>
            <span className="pf-row-end"><ChevronRight /></span>
          </button>

          <div className="pf-row" onClick={() => setNotifOn((v) => !v)} role="button" tabIndex={0}>
            <span className="pf-row-ic">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </span>
            <span className="pf-row-body">
              <span className="pf-row-title">Notifikasi</span>
              <span className="pf-row-sub">Aktif untuk balasan &amp; pembaruan</span>
            </span>
            <span className="pf-row-end">
              <span className={`pf-switch ${notifOn ? 'on' : ''}`} role="switch" aria-checked={notifOn} />
            </span>
          </div>

          <button type="button" className="pf-row" onClick={() => setScreen('lang')}>
            <span className="pf-row-ic"><SmartLangIcon /></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Bahasa</span>
              <span className="pf-row-sub">Bahasa pintar, daerah &amp; negara</span>
            </span>
            <span className="pf-row-end">
              <span className="pf-val-pill">{langShort}</span>
              <ChevronRight />
            </span>
          </button>
        </div>

        <div className="pf-sec-label">Sesi</div>
        <button type="button" className="pf-signout-card" onClick={() => setSheet('signout')}>
          <span className="pf-signout-ic">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </span>
          <span className="pf-row-body">
            <span className="pf-signout-title">Keluar</span>
            <span className="pf-signout-sub">Akhiri sesi akun di perangkat ini</span>
          </span>
        </button>
      </section>

      {/* SCREEN 2: KELOLA PROFIL */}
      <section className={`pf-screen ${screen === 'detail' ? 'active' : ''}`} id="screenDetail">
        <header className="pf-topbar">
          <button type="button" className="pf-icon-pill" aria-label="Kembali ke Profil" onClick={() => setScreen('menu')}>
            <BackChevron />
          </button>
          <div className="pf-title-pill">Kelola Profil</div>
          <div aria-hidden="true" />
        </header>

        <div className="pf-detail-hero">
          <div className="pf-avatar-wrap">
            <button
              type="button"
              className={`pf-avatar lg ${avMode === 'mascot' ? 'is-mascot' : ''}`}
              aria-label="Pilih Avatar"
              onClick={openAvatarSheet}
            >
              {avMode === 'mascot' ? <MascotAvatar exprKey={avExpr} /> : initialsOf(name)}
            </button>
            <button
              type="button"
              className="pf-avatar-edit-dot"
              aria-label="Ubah avatar"
              onClick={openAvatarSheet}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
          </div>
          <div className="pf-detail-name">{name}</div>
          <div className="pf-detail-meta">
            {username} ·{' '}
            <span className="pf-hero-badge">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              </svg>
              {planLabel}
            </span>
          </div>
        </div>

        <div className="pf-sec-label">Informasi Akun</div>
        <div className="pf-group">
          <div className="pf-row static">
            <span className="pf-row-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="3" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Email</span>
              <span className="pf-row-sub">{email}</span>
            </span>
            {emailVerified && (
              <span className="pf-row-end"><span className="pf-ok-pill"><CheckSvg sm /> Terverifikasi</span></span>
            )}
          </div>

          <button type="button" className="pf-row" onClick={() => setSheet('phone')}>
            <span className="pf-row-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Nomor Telepon</span>
              <span className="pf-row-sub">{savedPhone}</span>
            </span>
            <span className="pf-row-end"><ChevronRight /></span>
          </button>

          <button type="button" className="pf-row" onClick={() => setSheet('age')}>
            <span className="pf-row-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Usia</span>
              <span className="pf-row-sub">{ageLabel}</span>
            </span>
            <span className="pf-row-end"><ChevronRight /></span>
          </button>

          <div className="pf-row static">
            <span className="pf-row-ic accent"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Langganan</span>
              <span className="pf-row-sub">Akses penuh pengembang</span>
            </span>
            <span className="pf-row-end"><span className="pf-val-pill accent">{planLabel}</span></span>
          </div>
        </div>

        <div className="pf-sec-label">AKUN TERHUBUNG</div>
        <div className="pf-group">
          <button type="button" className="pf-row" onClick={() => setSheet('accounts')}>
            <span className="pf-row-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Tambahkan akun</span>
              <span className="pf-row-sub">Kelola multi-akun di perangkat ini</span>
            </span>
            <span className="pf-row-end"><span className="pf-val-pill">2/5</span><ChevronRight /></span>
          </button>
        </div>
      </section>

      {/* SCREEN 3: KATA SANDI & KEAMANAN */}
      <section className={`pf-screen ${screen === 'security' ? 'active' : ''}`} id="screenSecurity">
        <header className="pf-topbar">
          <button type="button" className="pf-icon-pill" aria-label="Kembali ke Profil" onClick={() => setScreen('menu')}>
            <BackChevron />
          </button>
          <div className="pf-title-pill">Kata Sandi &amp; Keamanan</div>
          <div aria-hidden="true" />
        </header>

        <div className="pf-sec-label">Perlindungan Aplikasi</div>
        <div className="pf-group">
          <div className="pf-row" onClick={async () => { const next=!bioOn; if(next && !pinSet){ showToast('Atur PIN 6 digit dulu sebelum biometrik'); return; } try{ await setBiometricEnabled(next); setBioOn(next); showToast(next?'Kunci biometrik aktif':'Kunci biometrik nonaktif'); }catch(e){ showToast(e instanceof Error?e.message:'Biometrik tidak tersedia'); } }} role="button" tabIndex={0}>
            <span className="pf-row-ic accent"><FingerprintIcon /></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Kunci Biometrik</span>
              <span className="pf-row-sub">Sidik jari / Buka Wajah saat membuka aplikasi</span>
            </span>
            <span className="pf-row-end">
              <span className={`pf-switch ${bioOn ? 'on' : ''}`} role="switch" aria-checked={bioOn} />
            </span>
          </div>

          <button type="button" className="pf-row" onClick={() => { setPinDraft(''); setSheet('pin'); }}>
            <span className="pf-row-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="15" r="4" /><path d="M10.85 12.15 19 4" /><path d="M18 5l2 2" /><path d="M15 8l2 2" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Kode Sandi Aplikasi (PIN)</span>
              <span className="pf-row-sub">{pinSet ? 'Aktif (terpasang)' : 'Belum diatur'}</span>
            </span>
            <span className="pf-row-end"><ChevronRight /></span>
          </button>

          <div className="pf-row static">
            <span className="pf-row-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Verifikasi 2 Langkah</span>
              <span className="pf-row-sub">Perlindungan tambahan dengan OTP</span>
            </span>
            <span className="pf-row-end"><span className="pf-soon-pill">Segera Hadir</span></span>
          </div>
        </div>

        <div className="pf-sec-label">Akun &amp; Perangkat</div>
        <div className="pf-group">
          <button type="button" className="pf-row" onClick={() => { setNewPw(''); setConfirmPw(''); setSheet('changePw'); }}>
            <span className="pf-row-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="3" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Ubah Kata Sandi</span>
              <span className="pf-row-sub">Wajib 5 syarat keamanan &amp; konfirmasi ulang</span>
            </span>
            <span className="pf-row-end"><ChevronRight /></span>
          </button>

          <button type="button" className="pf-row" onClick={() => setSheet('devices')}>
            <span className="pf-row-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="3" /><path d="M12 18h.01" /></svg></span>
            <span className="pf-row-body">
              <span className="pf-row-title">Perangkat Terhubung</span>
              <span className="pf-row-sub">Perangkat ini · Aktif sekarang</span>
            </span>
            <span className="pf-row-end"><span className="pf-val-pill">2 Aktif</span><ChevronRight /></span>
          </button>
        </div>
      </section>

      {/* SCREEN 4: BAHASA PINTAR & TAMPILAN (Bahasa Daerah di atas Bahasa Negara, kode 2 huruf) */}
      <section className={`pf-screen ${screen === 'lang' ? 'active' : ''}`} id="screenLang">
        <header className="pf-topbar">
          <button type="button" className="pf-icon-pill" aria-label="Kembali ke Profil" onClick={() => setScreen('menu')}>
            <BackChevron />
          </button>
          <div className="pf-title-pill">Bahasa Pintar &amp; Tampilan</div>
          <div aria-hidden="true" />
        </header>

        <div className="pf-lang-head">
          <div>
            <h2>Bahasa Pintar &amp; Tampilan</h2>
            <p>Pilih bahasa antarmuka dan pengenalan suara</p>
          </div>
          <span className="pf-val-pill">{1 + REGIONAL_LANGS.length + NATIONAL_LANGS.length} Bahasa</span>
        </div>

        <button
          type="button"
          className={`pf-smart-card ${langName === 'Pintar' ? 'active' : ''}`}
          onClick={() => handlePickLang('Pintar', 'Pintar')}
        >
          <span className="pf-smart-ic"><SmartLangIcon /></span>
          <span className="pf-row-body">
            <span className="pf-smart-title-row">
              <span className="pf-smart-title">Bahasa Pintar</span>
              <span className="pf-smart-pill">Smart Language</span>
            </span>
            <span className="pf-row-sub">Otomatis mendeteksi bahasa perangkat dan menyesuaikan.</span>
          </span>
          {langName === 'Pintar' ? <span className="pf-ck"><CheckSvg /></span> : <span className="pf-ck-ring" />}
        </button>

        <div className="pf-sec-label">Bahasa Daerah ({REGIONAL_LANGS.length})</div>
        <div className="pf-group">
          {REGIONAL_LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              className={`pf-row ${langName === l.name ? 'lang-active' : ''}`}
              onClick={() => handlePickLang(l.name, l.short)}
            >
              <span className="pf-lang-badge regional">{l.code}</span>
              <span className="pf-row-body">
                <span className="pf-row-title">{l.name}</span>
                <span className="pf-row-sub">{l.sub}</span>
              </span>
              <span className="pf-row-end">{langName === l.name && <span className="pf-ck"><CheckSvg /></span>}</span>
            </button>
          ))}
        </div>

        <div className="pf-sec-label">Bahasa Negara ({NATIONAL_LANGS.length})</div>
        <div className="pf-group">
          {NATIONAL_LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              className={`pf-row ${langName === l.name ? 'lang-active' : ''}`}
              onClick={() => handlePickLang(l.name, l.short)}
            >
              <span className="pf-lang-badge">{l.code}</span>
              <span className="pf-row-body">
                <span className="pf-row-title">{l.name}</span>
                <span className="pf-row-sub">{l.sub}</span>
              </span>
              <span className="pf-row-end">{langName === l.name && <span className="pf-ck"><CheckSvg /></span>}</span>
            </button>
          ))}
        </div>
      </section>

      {/* POPUP / BOTTOM SHEETS: portal ke document.body agar .pf-scrim
          di luar ancestor overflow/transform root profil, sehingga
          backdrop-filter blur(10px) benar-benar terlihat di WebView. */}
      {createPortal(
      <div className="nawak-profile-root pf-portal-root">
      <div
        className={`pf-scrim ${sheet ? 'open' : ''}`}
        onClick={(e) => e.target === e.currentTarget && setSheet(null)}
      >
        <div className="pf-sheet" role="dialog" aria-modal="true">
          <div className="pf-handle" />

          {sheet === 'signout' && (
            <>
              <h3>Keluar dari akun?</h3>
              <p>Sesi {name} ({username}) pada perangkat ini akan diakhiri.</p>
              <div className="pf-actions">
                <button type="button" className="pf-btn tonal" onClick={() => setSheet(null)}>Batal</button>
                <button
                  type="button"
                  className="pf-btn danger"
                  onClick={() => {
                    setSheet(null);
                    onSignOut?.();
                    showToast('Berhasil keluar dari akun');
                  }}
                >
                  Keluar
                </button>
              </div>
            </>
          )}

          {sheet === 'editName' && (
            <>
              <h3>Ubah Nama</h3>
              <p>Hanya nama tampilan yang dapat diubah. Username dikunci.</p>
              <input
                className="pf-input"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Nama lengkap"
              />
              <div className="pf-locked">Username: {username} · Tidak dapat diubah</div>
              <div className="pf-actions">
                <button type="button" className="pf-btn tonal" onClick={() => setSheet(null)}>Batal</button>
                <button type="button" className="pf-btn primary" onClick={handleSaveName}>Simpan</button>
              </div>
            </>
          )}

          {sheet === 'avatar' && (
            <>
              <h3>Pilih Avatar</h3>
              <p>Warna latar otomatis mengikuti tema aktif aplikasi.</p>
              <div className="pf-seg">
                <button type="button" className={`pf-seg-btn ${draftAvMode === 'mascot' ? 'active' : ''}`} onClick={() => setDraftAvMode('mascot')}>
                  Maskot NawakAi
                </button>
                <button type="button" className={`pf-seg-btn ${draftAvMode === 'initials' ? 'active' : ''}`} onClick={() => setDraftAvMode('initials')}>
                  Inisial ({initialsOf(name)})
                </button>
              </div>
              <div className="pf-av-preview">
                <div className={`pf-avatar xl ${draftAvMode === 'mascot' ? 'is-mascot' : ''}`}>
                  {draftAvMode === 'mascot' ? <MascotAvatar exprKey={draftAvExpr} /> : initialsOf(name)}
                </div>
                <span className="pf-val-pill">{draftAvMode === 'mascot' ? `${(MASCOT_EXPRS.find(e=>e.key===draftAvExpr)??curExprObj).label} · Tema ${themeLabel}` : `Inisial · Tema ${themeLabel}`}</span>
              </div>
              {draftAvMode === 'mascot' && (
                <div className="pf-av-grid">
                  {MASCOT_EXPRS.map((ex) => (
                    <button
                      key={ex.key}
                      type="button"
                      className={`pf-av-tile ${draftAvExpr === ex.key ? 'active' : ''}`}
                      onClick={() => setDraftAvExpr(ex.key)}
                    >
                      <span className="pf-av-mini"><MascotAvatar exprKey={ex.key} /></span>
                      <span className="pf-av-lbl">{ex.label}</span>
                      {draftAvExpr === ex.key && <span className="pf-av-check"><CheckSvg sm /></span>}
                    </button>
                  ))}
                </div>
              )}
              <div className="pf-actions">
                <button type="button" className="pf-btn tonal" onClick={() => setSheet(null)}>Batal</button><button type="button" className="pf-btn primary" onClick={() => void saveAvatar()}>Simpan</button>
              </div>
            </>
          )}

          {sheet === 'phone' && (
            <>
              <h3>Nomor Telepon</h3>
              <p>Pilih kode negara dan masukkan nomor untuk pemulihan akun.</p>
              <div className="pf-phone-row">
                <button type="button" className="pf-cc-btn" onClick={() => { setCountryQuery(''); setSheet('country'); }}>
                  <span>{country.flag}</span>
                  <span>{country.code}</span>
                </button>
                <input
                  className="pf-input"
                  type="tel"
                  inputMode="numeric"
                  value={phoneLocal}
                  onChange={(e) => setPhoneLocal(formatLocalGroups(e.target.value))}
                  placeholder="812-3456-7890"
                />
              </div>
              <div className="pf-actions">
                <button type="button" className="pf-btn tonal" onClick={() => setSheet(null)}>Batal</button>
                <button type="button" className="pf-btn primary" onClick={() => void handleSavePhone()}>Simpan</button>
              </div>
            </>
          )}

          {sheet === 'country' && (
            <>
              <h3>Pilih Negara</h3>
              <input
                className="pf-input"
                type="search"
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                placeholder="Cari negara atau kode (+62)..."
              />
              <div className="pf-country-list">
                {filteredCountries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    className={`pf-c-row ${c.code === phoneCC ? 'active' : ''}`}
                    onClick={() => {
                      setPhoneCC(c.code);
                      setSheet('phone');
                    }}
                  >
                    <span>{c.flag}</span>
                    <span>{c.name}</span>
                    <span>{c.code}</span>
                    {c.code === phoneCC && <span className="pf-ck"><CheckSvg /></span>}
                  </button>
                ))}
              </div>
            </>
          )}

          {sheet === 'age' && (
            <>
              <h3>Pilih Usia</h3>
              <p>Membantu menyesuaikan pengalaman dan filter konten.</p>
              <div className="pf-age-list">
                {([
                  { key: 'under18', title: 'Di bawah 18 tahun', sub: 'Perlindungan konten ramah remaja aktif' },
                  { key: 'adult', title: '18 tahun ke atas', sub: 'Akses penuh seluruh fitur asisten' },
                ] as const).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`pf-age-card ${ageKey === opt.key ? 'active' : ''}`}
                    onClick={() => {
                      setAgeKey(opt.key); onAgeChange?.(opt.key==='under18'?'under_18':'18_plus');
                      setSheet(null);
                      showToast(`Usia diatur: ${opt.title}`);
                    }}
                  >
                    <span className="pf-row-body">
                      <span className="pf-row-title">{opt.title}</span>
                      <span className="pf-row-sub">{opt.sub}</span>
                    </span>
                    {ageKey === opt.key ? <span className="pf-ck"><CheckSvg /></span> : <span className="pf-ck-ring" />}
                  </button>
                ))}
              </div>
            </>
          )}

          {sheet === 'pin' && (
            <>
              <h3>Kode Sandi Aplikasi (PIN)</h3>
              <p>{pinSet ? 'Verifikasi PIN lama, lalu masukkan PIN baru.' : 'Masukkan 6 digit PIN baru untuk mengunci aplikasi.'}</p>
              {pinSet && <input className="pf-input" type="password" inputMode="numeric" maxLength={6} value={pinOld} onChange={(e)=>setPinOld(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="PIN lama" />}
              <input
                className="pf-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
              />
              <div className="pf-actions">
                <button type="button" className="pf-btn tonal" onClick={() => setSheet(null)}>Batal</button>
                <button
                  type="button"
                  className="pf-btn primary"
                  disabled={pinDraft.length < 6}
                  onClick={async () => {
                    if (pinSet && !(await verifyPin(pinOld))) { showToast('PIN lama belum cocok'); return; }
                    await setPin(pinDraft); setPinSet(true); setPinOld(''); setSheet(null);
                    showToast('PIN aplikasi berhasil diperbarui');
                  }}
                >
                  Simpan PIN
                </button>
                {pinSet && <button type="button" className="pf-btn tonal" onClick={async()=>{ if(!(await verifyPin(pinOld))){showToast('PIN lama belum cocok');return;} clearPin(); setPinSet(false); setPinOld(''); setSheet(null); showToast('PIN aplikasi dihapus'); }}>Hapus PIN</button>}
              </div>
            </>
          )}

          {sheet === 'changePw' && (
            <>
              <h3>Ubah Kata Sandi</h3>
              <p>Gunakan kata sandi kuat (min. 8 karakter, huruf besar, kecil, angka &amp; simbol).</p>
              <div className="pf-pw-fields">
                <span className="pf-pw-field">
                  <input className="pf-input" type={showCurrentPw ? 'text' : 'password'} autoComplete="current-password" value={currentPw} onChange={(e)=>setCurrentPw(e.target.value)} placeholder="Kata sandi saat ini (bila diminta)" />
                  <button type="button" className="pf-eye" aria-label={showCurrentPw ? 'Sembunyi kata sandi saat ini' : 'Lihat kata sandi saat ini'} onClick={() => setShowCurrentPw((v) => !v)}>
                    {showCurrentPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </span>
                <span className="pf-pw-field">
                  <input
                    className="pf-input"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="Kata sandi baru"
                  />
                  <button type="button" className="pf-eye" aria-label={showPw ? 'Sembunyi kata sandi baru' : 'Lihat kata sandi baru'} onClick={() => setShowPw((v) => !v)}>
                    {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </span>
                <PasswordStrengthCard evaluation={pwEval} />
                <span className="pf-pw-field">
                  <input
                    className="pf-input"
                    type={showConfirmPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                  />
                  <button type="button" className="pf-eye" aria-label={showConfirmPw ? 'Sembunyi ulangi kata sandi' : 'Lihat ulangi kata sandi'} onClick={() => setShowConfirmPw((v) => !v)}>
                    {showConfirmPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </span>
              </div>
              <div className="pf-actions">
                <button type="button" className="pf-btn tonal" onClick={() => setSheet(null)}>Batal</button>
                <button
                  type="button"
                  className="pf-btn primary"
                  disabled={!pwEval.valid}
                  onClick={async () => {
                    if (!onChangePassword) { showToast('Akun Firebase belum aktif'); return; }
                    const res = await onChangePassword(currentPw, newPw);
                    if (!res.ok) { showToast(res.error || 'Gagal memperbarui kata sandi'); return; }
                    setCurrentPw(''); setNewPw(''); setConfirmPw(''); setSheet(null);
                    showToast(res.message || 'Kata sandi berhasil diperbarui');
                  }}
                >
                  Perbarui
                </button>
              </div>
            </>
          )}

          {sheet === 'devices' && (
            <>
              <h3>Perangkat Terhubung</h3>
              <p>2 sesi aktif terdeteksi pada akun ini.</p>
              <div className="pf-group">
                <div className="pf-row static">
                  <span className="pf-row-body">
                    <span className="pf-row-title">Android · Perangkat Ini</span>
                    <span className="pf-row-sub">Malang, Indonesia · Aktif sekarang</span>
                  </span>
                  <span className="pf-ok-pill">Aktif</span>
                </div>
                <div className="pf-row static">
                  <span className="pf-row-body">
                    <span className="pf-row-title">Chrome Web · Desktop</span>
                    <span className="pf-row-sub">Terakhir aktif 2 jam lalu</span>
                  </span>
                  <span className="pf-val-pill">Web</span>
                </div>
              </div>
            </>
          )}

          {sheet === 'accounts' && (
            <>
              <h3>Akun Terhubung</h3>
              <p>Kelola hingga 5 akun NawakAi di perangkat ini.</p>
              <div className="pf-group">
                <div className="pf-row static">
                  <span className="pf-row-body">
                    <span className="pf-row-title">{name}</span>
                    <span className="pf-row-sub">{email}</span>
                  </span>
                  <span className="pf-ck"><CheckSvg /></span>
                </div>
                <div className="pf-row static">
                  <span className="pf-row-body">
                    <span className="pf-row-title">NawakAi Workspace</span>
                    <span className="pf-row-sub">Akun cadangan</span>
                  </span>
                  <span className="pf-val-pill">2/5</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {toast && <div className="pf-toast">{toast}</div>}
      </div>,
      document.body,
      )}
    </main>
  );
};

export default ProfileView;
