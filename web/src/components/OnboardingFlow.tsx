/**
 * Onboarding NawakAi — port persis preview ACC Ferry 2026-12-25
 * (zip onboarding-nawakai-final): 4 fitur unggulan beranimasi
 * (NawakVoice UI asli app, NawakImage blur->jernih, NawakVideo
 * bergerak per storyboard, NawakAgent workflow Image+Video),
 * maskot bentuk asli + mata vektor morph spring natural (kedip
 * organik, gaze wander, antisipasi, lompat gembira), bubble
 * permintaan natural di atas kepala maskot, lalu setup HANYA
 * bahasa (Bahasa Pintar AUTO, Bahasa Daerah di atas Bahasa Negara)
 * + warna (reuse PersonalizationView hideHeader, tanpa Interaksi &
 * Tata Letak), maskot mengintip dari balik sheet.
 * Selesai/Lewati -> completeOnboarding (gerbang replace ke Beranda;
 * replay tidak menurunkan status akun).
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clapperboard,
  Image as ImageIcon,
  Keyboard,
  Menu,
  Mic,
  Play,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import { LANGUAGE_OPTIONS } from '../utils/i18n';
import type { AppColorThemeId, LanguageCode } from '../types/nawakai';
import { PersonalizationView } from './theme/PersonalizationView';
import { hexToRgba, mixHex } from './theme/paletteData';
import {
  ONBOARDING_IMAGE_RESULT,
  ONBOARDING_VIDEO_FRAME,
} from './onboardingAssets';
import './nawak-onboarding.css';

/* ---------- Maskot: badan eyeless resmi + mata vektor morph ---------- */
type Expr = { gx: number; gy: number; syL: number; syR: number; sx: number; rot: number };
const EXPR: Record<string, Expr> = {
  center: { gx: 0, gy: 0, syL: 1, syR: 1, sx: 1, rot: 0 },
  happy: { gx: 0, gy: -0.6, syL: 0.32, syR: 0.32, sx: 1.06, rot: 0 },
  curious: { gx: 1.6, gy: 1, syL: 1, syR: 0.42, sx: 1, rot: -3 },
  excited: { gx: 0, gy: -1.2, syL: 1.14, syR: 1.14, sx: 0.94, rot: 0 },
  wink: { gx: 1, gy: 0.4, syL: 1, syR: 0.08, sx: 1, rot: 2 },
  focused: { gx: 0, gy: 1.4, syL: 0.45, syR: 0.45, sx: 1.05, rot: 0 },
  joyful: { gx: 0, gy: -1, syL: 0.25, syR: 0.25, sx: 1.1, rot: 0 },
  surprised: { gx: 0, gy: -0.6, syL: 1.18, syR: 1.18, sx: 1.12, rot: 0 },
  curiousUp: { gx: 0.8, gy: -1.6, syL: 1.05, syR: 0.7, sx: 1, rot: -4 },
  proud: { gx: 0, gy: -0.4, syL: 0.85, syR: 0.85, sx: 1, rot: 0 },
  laughing: { gx: 0, gy: -0.8, syL: 0.16, syR: 0.16, sx: 1.14, rot: 0 },
  thinking: { gx: -2.2, gy: -1.4, syL: 0.6, syR: 0.6, sx: 1, rot: -3 },
  aha: { gx: 0, gy: -1.4, syL: 1.15, syR: 0.8, sx: 1, rot: 0 },
  blissful: { gx: 0, gy: -0.4, syL: 0.22, syR: 0.22, sx: 1.08, rot: 0 },
  soft: { gx: 0, gy: 0.5, syL: 0.72, syR: 0.72, sx: 1, rot: 0 },
  determined: { gx: 0, gy: 1, syL: 0.55, syR: 0.55, sx: 1.04, rot: -1 },
};
const EXPR_DUR: Record<string, number> = {
  thinking: 2600, focused: 2300, determined: 2100, curious: 2000,
  curiousUp: 1900, excited: 1500, surprised: 1400, aha: 1600,
  laughing: 1700, joyful: 1800, blissful: 2200, happy: 1900,
  proud: 2100, soft: 2400, wink: 1300,
};

const Mascot: React.FC<{
  pose: string;
  tilt: number;
  exprs: string[];
  active: boolean;
}> = ({ pose, tilt, exprs, active }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const eL = useRef<SVGRectElement>(null);
  const eR = useRef<SVGRectElement>(null);
  const sL = useRef<SVGRectElement>(null);
  const sR = useRef<SVGRectElement>(null);
  const exprsRef = useRef(exprs);
  exprsRef.current = exprs;
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const seed = Math.random() * 100;
    const phase = Math.random() * 6;
    const breathP = 2300 + Math.random() * 900;
    const cur: Expr = { ...EXPR.center };
    const vel: Expr = { gx: 0, gy: 0, syL: 0, syR: 0, sx: 0, rot: 0 };
    const body = { y: 0, vy: 0, rot: tilt, vrot: 0, sx: 1, vsx: 0, sy: 1, vsy: 0 };
    let target = 'center';
    let exprIdx = -1;
    let exprUntil = 0;
    let blinkAt = performance.now() + 1400 + Math.random() * 2600;
    let blinkStart = 0;
    let blinkDur = 260;
    let doubleBlink = false;
    let last = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const dts = dt / 1000;
      if (activeRef.current && now >= exprUntil) {
        const list = exprsRef.current;
        exprIdx = (exprIdx + 1) % list.length;
        target = list[exprIdx] || 'center';
        exprUntil = now + (EXPR_DUR[target] || 1900) * (0.85 + Math.random() * 0.4);
        body.vsy -= 0.55;
        body.vsx += 0.4; // antisipasi squash
        if (['excited', 'joyful', 'laughing', 'aha'].includes(target) && Math.random() < 0.7) {
          body.vy -= 26 + Math.random() * 16; // lompat kecil gembira
        }
      }
      const t: Expr = { ...(EXPR[target] || EXPR.center) };
      t.gx += Math.sin(now / 733 + seed) * 0.32 + Math.sin(now / 311 + seed * 2) * 0.14;
      t.gy += Math.cos(now / 911 + seed) * 0.22 + Math.sin(now / 431 + seed) * 0.1;
      (Object.keys(cur) as (keyof Expr)[]).forEach((f) => {
        const stiff = f === 'gx' || f === 'gy' ? 90 : 120;
        const acc = (t[f] - cur[f]) * stiff - vel[f] * 13.5;
        vel[f] += acc * dts;
        cur[f] += vel[f] * dts;
      });
      let blink = 1;
      if (!blinkStart && now >= blinkAt) {
        blinkStart = now;
        blinkDur = 210 + Math.random() * 130;
        doubleBlink = Math.random() < 0.18;
      }
      if (blinkStart) {
        const total = blinkDur * (doubleBlink ? 2.15 : 1);
        const el = now - blinkStart;
        if (el >= total) {
          blinkStart = 0;
          blinkAt = now + 1900 + Math.random() * 3400;
        } else {
          blink = 1 - Math.sin(Math.min(1, (el % blinkDur) / blinkDur) * Math.PI) * 0.93;
        }
      }
      const tr = (sy: number) =>
        `translate(${(cur.gx * 13).toFixed(2)}px,${(cur.gy * 13).toFixed(2)}px) rotate(${cur.rot.toFixed(2)}deg) scale(${cur.sx.toFixed(3)},${Math.max(0.05, sy * blink).toFixed(3)})`;
      if (eL.current) eL.current.style.transform = tr(cur.syL);
      if (eR.current) eR.current.style.transform = tr(cur.syR);
      if (sL.current) sL.current.style.transform = `${tr(cur.syL)} translateY(10px)`;
      if (sR.current) sR.current.style.transform = `${tr(cur.syR)} translateY(10px)`;
      const amp = 0.75 + 0.25 * Math.sin(now / 5300 + seed);
      const br = Math.sin(now / (breathP / 2) + phase) * amp;
      const sway = Math.sin(now / 2700 + seed) * 0.7 + Math.sin(now / 1300 + phase) * 0.3;
      const spring = (pos: number, v: number, tgt: number, stiff: number, damp: number) => {
        const nv = v + ((tgt - pos) * stiff - v * damp) * dts;
        return [pos + nv * dts, nv] as const;
      };
      [body.y, body.vy] = spring(body.y, body.vy, br * 1.9, 55, 8.5);
      [body.rot, body.vrot] = spring(body.rot, body.vrot, tilt + cur.gx * 1.05 + sway, 42, 7.5);
      [body.sx, body.vsx] = spring(body.sx, body.vsx, 1 + br * 0.012, 90, 10);
      [body.sy, body.vsy] = spring(body.sy, body.vsy, 1 - br * 0.014, 90, 10);
      if (rootRef.current) {
        rootRef.current.style.transform =
          `translateY(${body.y.toFixed(2)}px) rotate(${body.rot.toFixed(2)}deg) scale(${body.sx.toFixed(4)},${body.sy.toFixed(4)})`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`mascot ${pose}`} ref={rootRef} aria-hidden="true">
      <img className="body" src="/splash/assets/mascot_eyeless_ultra_hd.png" alt="" draggable={false} />
      <svg className="eye-svg" viewBox="0 0 637 450" preserveAspectRatio="none">
        <rect className="eye-shadow" ref={sL} fill="rgba(90,55,70,.16)" x="96" y="50" width="162" height="360" rx="81" />
        <rect className="eye-shadow" ref={sR} fill="rgba(90,55,70,.16)" x="372" y="50" width="158" height="360" rx="79" />
        <rect className="eye-morph" ref={eL} fill="#1B2436" x="105" y="57" width="143" height="343" rx="71" />
        <rect className="eye-morph" ref={eR} fill="#1B2436" x="381" y="57" width="140" height="343" rx="70" />
      </svg>
    </div>
  );
};

/* ---------- Data slide persis preview ACC ---------- */
const Ms: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="ms" aria-hidden="true">{children}</span>
);

interface PageDef {
  name: string;
  pose: string;
  tilt: number;
  exprs: string[];
  title: React.ReactNode;
  desc: string;
  subs: string[];
  demo: React.ReactNode;
}

const PAGES: PageDef[] = [
  {
    name: 'NawakVoice', pose: 'm-voice', tilt: -8,
    exprs: ['curious', 'thinking', 'excited', 'happy', 'laughing', 'proud', 'soft'],
    title: <>Nawak<em>Voice</em> — bicara, langsung dikerjakan</>,
    desc: 'Ngobrol realtime yang natural — dan perintah suaramu langsung dieksekusi, bukan cuma dijawab.',
    subs: ['Realtime 2 arah', 'Nadia · Arga · Sena', 'Santai · Fokus · Malam', 'Buat gambar/dokumen/riset via suara', 'Barge-in: sela kapan saja', 'Subtitle sinkron'],
    demo: (
      <>
        <div className="vphone" aria-label="Tampilan asli NawakVoice di aplikasi">
          <div className="vhead">
            <span className="vcirc"><Ms><Menu /></Ms></span>
            <span className="vpill"><i />Santai · High</span>
            <span className="vcirc"><Ms><Settings /></Ms></span>
          </div>
          <div className="vkamu">KAMU</div>
          <div className="vsub">
            <span className="vsmall"><b>NAWAKAI</b>Bicara kapan saja untuk menyela</span>
            <span className="vbig">Mendengarkan Anda…</span>
            <span className="vbig">Siap, lagi kubuatkan gambarnya</span>
            <span className="vbig">Siap, gambarnya jadi!</span>
          </div>
          <div className="veyes"><i /><i /><span className="vthink"><Ms><Sparkles /></Ms></span></div>
          <div className="vcard">
            <span className="ic"><Ms><Check /></Ms></span>
            <span><b>Gambar selesai dibuat</b><small>Tersimpan di Pustaka · ketuk untuk membuka</small></span>
          </div>
          <div className="vfoot">
            <span className="side"><Ms><Keyboard /></Ms></span>
            <span className="vmic"><Mic size={24} /></span>
            <span className="side"><Ms><X /></Ms></span>
          </div>
        </div>
        <div className="ask-bubble ab-voice">“Buatkan gambar kucing astronot ya!”</div>
      </>
    ),
  },
  {
    name: 'NawakImage', pose: 'm-image', tilt: -6,
    exprs: ['curiousUp', 'focused', 'surprised', 'aha', 'blissful', 'proud'],
    title: <>Nawak<em>Image</em> — bayangkan, jadi gambar</>,
    desc: 'Dari kata-kata atau fotomu jadi gambar utuh — gaya khas, rasio persis, siap dibagikan.',
    subs: ['Buat dari teks', 'Edit dari foto', '8 gaya @style', 'Rasio persis 1:1–9:16', 'HD 2× + sharpen', 'Simpan & bagikan'],
    demo: (
      <>
        <div className="canvas">
          <div className="art"><img src={ONBOARDING_IMAGE_RESULT} alt="Hasil gambar hyper-realistis kucing astronot di planet burgundy" /></div>
          <div className="scan" />
          <div className="promptbar">“kucing astronot hyper-realistik, planet burgundy”</div>
        </div>
        <div className="ask-bubble ab-image">“Kucing astronot, hyper-realistik ya!”</div>
        <div className="card result r-image">
          <span className="ic"><Ms><ImageIcon /></Ms></span>
          <span><b>Hasil gambar selesai</b><small>1024×1365 · tersimpan di Pustaka</small></span>
        </div>
      </>
    ),
  },
  {
    name: 'NawakVideo', pose: 'm-video', tilt: 8,
    exprs: ['curious', 'curiousUp', 'excited', 'joyful', 'aha', 'happy'],
    title: <>Nawak<em>Video</em> — adeganmu, disutradarai</>,
    desc: 'Ceritakan idemu, NawakAi menyusunnya jadi blueprint video lengkap siap render.',
    subs: ['Storyboard per adegan', 'Gerakan kamera', 'Gaya visual', 'Naskah & dialog', 'Durasi & rasio', 'Blueprint sutradara'],
    demo: (
      <>
        <div className="film">
          <div className="screen">
            <img src={ONBOARDING_VIDEO_FRAME} alt="Frame video hyper-realistis kucing astronot berjalan di planet burgundy" />
            <span className="tc" data-vtc="1">0:00 / 0:30</span>
            <span className="playbtn"><Play size={24} fill="currentColor" /></span>
          </div>
          <div className="strip">
            {[1, 2, 3, 4, 5].map((n) => (
              <i key={n} style={{ '--i': n - 1 } as React.CSSProperties}>
                <img src={ONBOARDING_VIDEO_FRAME} alt="" /><b>{n}</b>
              </i>
            ))}
          </div>
          <div className="tl"><i /></div>
        </div>
        <div className="ask-bubble ab-video">“Buat adegannya berjalan ke kamera!”</div>
        <div className="card result r-video">
          <span className="ic"><Ms><Clapperboard /></Ms></span>
          <span><b>Hasil: storyboard 5 adegan</b><small>Kamera · gaya · durasi 0:30 tersusun</small></span>
        </div>
      </>
    ),
  },
  {
    name: 'NawakAgent', pose: 'm-agent', tilt: -2,
    exprs: ['thinking', 'focused', 'curious', 'determined', 'proud', 'blissful', 'happy'],
    title: <>Nawak<em>Agent</em> — berpikir, lalu bertindak</>,
    desc: 'Agent memilih skill media yang tepat — NawakImage untuk gambar, NawakVideo untuk storyboard — lalu Verifier memeriksa hasilnya.',
    subs: ['Intent Router', 'Skill NawakImage', 'Skill NawakVideo', 'Generate / edit', 'Storyboard', 'Verifier pemeriksa'],
    demo: (
      <>
        <div className="card flow">
          <div className="ask">“Buatkan gambar &amp; video kucing astronot”</div>
          <div className="node" style={{ '--i': 0 } as React.CSSProperties}><b>Intent Router</b>&nbsp;memilih skill media</div>
          <div className="lanes">
            <div className="lane" style={{ '--ld': '.7s' } as React.CSSProperties}>
              <div className="lhead"><span className="lic"><Ms><ImageIcon /></Ms></span>NawakImage</div>
              <div className="lstep" style={{ '--d': '1.3s' } as React.CSSProperties}>Prompt + @style</div>
              <div className="lstep" style={{ '--d': '2.1s' } as React.CSSProperties}>Generate/edit foto</div>
              <div className="lstep" style={{ '--d': '2.9s' } as React.CSSProperties}>Rasio · HD 2×</div>
            </div>
            <div className="lane" style={{ '--ld': '4.4s' } as React.CSSProperties}>
              <div className="lhead"><span className="lic"><Ms><Clapperboard /></Ms></span>NawakVideo</div>
              <div className="lstep" style={{ '--d': '5s' } as React.CSSProperties}>Storyboard adegan</div>
              <div className="lstep" style={{ '--d': '5.8s' } as React.CSSProperties}>Kamera + dialog</div>
              <div className="lstep" style={{ '--d': '6.6s' } as React.CSSProperties}>Blueprint 0:30</div>
            </div>
          </div>
          <div className="node" style={{ '--i': 7 } as React.CSSProperties}><b>Verifier</b>&nbsp;memeriksa gambar &amp; blueprint</div>
        </div>
        <div className="ask-bubble ab-agent">“Buatkan gambar &amp; videonya ya!”</div>
        <div className="card result r-agent">
          <span className="ic"><Ms><Sparkles /></Ms></span>
          <span><b>Gambar + storyboard selesai</b><small>Terverifikasi · tersimpan di Pustaka</small></span>
        </div>
      </>
    ),
  },
];

/* Palet preview ACC untuk gradasi latar dynamic color. */
const PALETTE_VARS: Record<string, { g: [string, string, string]; accent: string; on: string }> = {
  burgundy_klasik: { g: ['#2B060E', '#6E0F22', '#9E1B32'], accent: '#FF8FAB', on: '#2B060E' },
  burgundy_emas: { g: ['#20060D', '#4A0E1C', '#8C2438'], accent: '#E8C476', on: '#20060D' },
  burgundy: { g: ['#20060D', '#4A0E23', '#7B1E3A'], accent: '#F2B6C6', on: '#20060D' },
  sky: { g: ['#041620', '#0A3C55', '#0F5E83'], accent: '#7ACCEB', on: '#041620' },
  slate: { g: ['#06141B', '#11212D', '#253745'], accent: '#CCD0CF', on: '#06141B' },
  twilight: { g: ['#0E1B48', '#16264D', '#27425D'], accent: '#C18DB4', on: '#0E1B48' },
  elan: { g: ['#1B090D', '#421A21', '#6A2931'], accent: '#E7D8C3', on: '#1B090D' },
  fae_opal: { g: ['#140619', '#3D1E5C', '#6850AD'], accent: '#F0A488', on: '#140619' },
  sky_cyan: { g: ['#07314A', '#0F5E83', '#38A3C7'], accent: '#7DD6F6', on: '#07314A' },
  periwinkle_indigo: { g: ['#1B1F54', '#3E43A6', '#6970E6'], accent: '#A5A9FF', on: '#1B1F54' },
  aqua_turquoise: { g: ['#063B3D', '#0C7578', '#24B6B8'], accent: '#4ADEDE', on: '#063B3D' },
  vibrant_azure: { g: ['#0A2654', '#1655A6', '#1A94D9'], accent: '#5CC8FF', on: '#0A2654' },
  mint_seafoam: { g: ['#0B3D32', '#15755F', '#3CB595'], accent: '#86E3CE', on: '#0B3D32' },
  warm_butter: { g: ['#4A2B09', '#9C5A11', '#D98E2B'], accent: '#FFDD95', on: '#4A2B09' },
  coral_salmon: { g: ['#4A141E', '#9B3042', '#D96566'], accent: '#FC887B', on: '#4A141E' },
  material_you: { g: ['#0B101B', '#1E3A8A', '#2563EB'], accent: '#A8C7FA', on: '#0B101B' },
};

const T = {
  id: {
    hero: 'Hampir selesai', langH: 'Pilih bahasa',
    langSub: 'Semua bahasa yang ada di NawakAi — sambutan, jawaban, dan suara mengikuti pilihanmu.',
    colH: 'Pilih warna favoritmu',
    colSub: 'Burgundy adalah warna resmi NawakAi. Pilih varian resmi atau palet lain — mewarnai splash, login, ikon, dan seluruh aplikasi (dynamic color).',
    skip: 'Lewati', next: 'Next', start: 'Mulai Gunakan NawakAi',
  },
  en: {
    hero: 'Almost done', langH: 'Choose your language',
    langSub: 'Every language in NawakAi — greetings, answers, and voice follow your choice.',
    colH: 'Pick your favourite colour',
    colSub: 'Burgundy is the official NawakAi colour. Pick an official variant or another palette — it colours the splash, login, icon, and whole app (dynamic color).',
    skip: 'Skip', next: 'Next', start: 'Start Using NawakAi',
  },
  ms: {
    hero: 'Hampir siap', langH: 'Pilih bahasa',
    langSub: 'Semua bahasa dalam NawakAi — sapaan, jawapan, dan suara mengikut pilihan anda.',
    colH: 'Pilih warna kegemaran anda',
    colSub: 'Burgundy ialah warna rasmi NawakAi. Pilih varian rasmi atau palet lain — mewarnai splash, log masuk, ikon, dan seluruh aplikasi (dynamic color).',
    skip: 'Langkau', next: 'Next', start: 'Mula Guna NawakAi',
  },
} as const;

export const OnboardingFlow: React.FC = () => {
  const {
    onboarding, settings, updateSettings, setLanguage, setAppColorTheme,
    setThemeMode, setSurfaceStyle, completeOnboarding, isReplayOnboarding, registerBackInterceptor,
  } = useApp();
  const [phase, setPhase] = useState<'show' | 'setup'>('show');
  const [page, setPage] = useState(0);
  const [step, setStep] = useState(0);
  const [lang, setLang] = useState<LanguageCode>(onboarding.language || 'id');
  const [paletteId, setPaletteId] = useState<AppColorThemeId>(
    !isReplayOnboarding && onboarding.appColorTheme === 'material_you'
      ? 'burgundy_klasik'
      : onboarding.appColorTheme
  );
  const [setupExprs, setSetupExprs] = useState<string[]>(['happy', 'joyful', 'blissful']);
  const [seedHex, setSeedHex] = useState(settings.dynamicSeedHex || '#2563EB');
  const vpRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ on: false, startX: 0, startTx: 0, tx: 0, vel: 0, lastX: 0, lastT: 0 });
  const pageRef = useRef(page);
  pageRef.current = page;

  const baseVars = PALETTE_VARS[paletteId] || PALETTE_VARS.burgundy_klasik;
  // Material You: seed live mewarnai gradasi latar, tombol, dan maskot.
  const vars = paletteId === 'material_you'
    ? {
        g: [mixHex(seedHex, '#000000', 0.22), mixHex(seedHex, '#000000', 0.52), seedHex] as [string, string, string],
        accent: mixHex(seedHex, '#ffffff', 0.45),
        on: mixHex(seedHex, '#000000', 0.2),
      }
    : baseVars;
  const t = T[lang === 'en' ? 'en' : lang === 'ms' ? 'ms' : 'id'];

  /* Track spring + timecode video, persis preview. */
  useEffect(() => {
    let raf = 0;
    let vel = 0;
    const frame = (now: number) => {
      const vp = vpRef.current;
      const track = trackRef.current;
      if (vp && track) {
        const target = -pageRef.current * vp.clientWidth;
        if (!drag.current.on) {
          vel += (target - drag.current.tx) * 0.055;
          vel *= 0.78;
          drag.current.tx += vel;
          if (Math.abs(target - drag.current.tx) < 0.1 && Math.abs(vel) < 0.1) {
            drag.current.tx = target;
            vel = 0;
          }
        }
        track.style.transform = `translate3d(${drag.current.tx}px,0,0)`;
      }
      const tc = document.querySelector('[data-vtc]');
      if (tc) {
        const sec = Math.floor((now / 1000) % 10) * 3;
        tc.textContent = `0:${String(sec).padStart(2, '0')} / 0:30`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const go = (i: number) => setPage(Math.max(0, Math.min(PAGES.length - 1, i)));
  const backStateRef = useRef({ phase, page, step });
  backStateRef.current = { phase, page, step };
  // Back Android (langkah 6): mundur internal dulu; langkah pertama
  // diserahkan ke goBack entry-aware (tidak pernah ke Login).
  useEffect(
    () =>
      registerBackInterceptor(() => {
        const cur = backStateRef.current;
        if (cur.phase === 'setup') {
          if (cur.step > 0) setStep(cur.step - 1);
          else setPhase('show');
          return true;
        }
        if (cur.page > 0) {
          setPage(cur.page - 1);
          return true;
        }
        return false;
      }),
    [registerBackInterceptor]
  );
  const finish = () => {
    setAppColorTheme(paletteId);
    setLanguage(lang);
    setSetupExprs(['blissful', 'joyful', 'happy']);
    completeOnboarding();
  };
  const pickPalette = (id: string, seed?: string) => {
    const nextId = id as AppColorThemeId;
    setPaletteId(nextId);
    setAppColorTheme(nextId);
    if (seed) setSeedHex(seed);
    updateSettings({
      dynamicColorPreview: nextId === 'material_you',
      ...(seed ? { dynamicSeedHex: seed } : {}),
    });
    setSetupExprs(['excited', 'joyful', 'blissful']);
  };
  const autoLang = LANGUAGE_OPTIONS.find((l) => l.code === 'auto');
  const daerahLangs = LANGUAGE_OPTIONS.filter((l) => l.code === 'jv');
  const negaraLangs = LANGUAGE_OPTIONS.filter((l) => l.code !== 'auto' && l.code !== 'jv');
  const renderLangOpt = (l: (typeof LANGUAGE_OPTIONS)[number], featured = false) => (
    <button
      key={l.code}
      type="button"
      aria-pressed={l.code === lang}
      className={`opt${featured ? ' opt-featured' : ''}${l.code === lang ? ' on' : ''}`}
      onClick={() => pickLang(l.code)}
    >
      <span className="badge">{l.badge}</span>
      <span className="opt-text"><b>{l.name}</b><small>{featured ? l.regionHint : l.nativeName}</small></span>
      {l.code === lang && (
        <span className="opt-check" aria-hidden="true">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
        </span>
      )}
    </button>
  );
  const pickLang = (code: LanguageCode) => {
    setLang(code);
    setLanguage(code);
    setSetupExprs(['curiousUp', 'happy', 'wink']);
  };

  return (
    <div
      className="nawak-ob"
      style={{
        '--bg1': vars.g[0], '--bg2': vars.g[1], '--bg3': vars.g[2],
        '--accent': vars.accent, '--on': vars.on,
        // Turunan solid/rgba pengganti campur-warna CSS (WebView Android).
        '--accent-opt-bg': mixHex(vars.accent, '#1c1c20', 0.26),
        '--accent-lane-bg': mixHex(vars.accent, '#ffffff', 0.14),
        '--accent-ring-30': hexToRgba(vars.accent, 0.3),
        '--accent-ring-28': hexToRgba(vars.accent, 0.28),
      } as React.CSSProperties}
    >
      <div className="top">
        <span className="spacer" />
        <button className="skip" type="button" onClick={finish}>{t.skip}</button>
      </div>

      {phase === 'show' ? (
        <section id="show" aria-label="Fitur unggulan NawakAi" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div
            className="viewport"
            ref={vpRef}
            style={{ position: 'relative' }}
            onPointerDown={(e) => {
              drag.current = { on: true, startX: e.clientX, startTx: drag.current.tx, tx: drag.current.tx, vel: 0, lastX: e.clientX, lastT: performance.now() };
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d.on || !vpRef.current) return;
              const now = performance.now();
              d.vel = ((e.clientX - d.lastX) / Math.max(1, now - d.lastT)) * 16;
              d.lastX = e.clientX;
              d.lastT = now;
              d.tx = d.startTx + (e.clientX - d.startX);
              const min = -(PAGES.length - 1) * vpRef.current.clientWidth;
              if (d.tx > 0) d.tx *= 0.35;
              if (d.tx < min) d.tx = min + (d.tx - min) * 0.35;
            }}
            onPointerUp={() => {
              const d = drag.current;
              if (!d.on || !vpRef.current) return;
              d.on = false;
              go(Math.round(-(d.tx + d.vel * 9) / vpRef.current.clientWidth));
            }}
            onPointerCancel={() => { drag.current.on = false; }}
          >
            <div className="track" ref={trackRef}>
              {PAGES.map((pg, i) => (
                <section key={pg.name} className={`page${i === page ? ' on' : ''}`}>
                  <div className="stage">
                    <div className="shape" />
                    {pg.demo}
                    <Mascot pose={pg.pose} tilt={pg.tilt} exprs={pg.exprs} active={i === page} />
                  </div>
                  <h1>{pg.title}</h1>
                  <p>{pg.desc}</p>
                  <div className="subs">
                    {pg.subs.map((s) => <span key={s}>{s}</span>)}
                  </div>
                </section>
              ))}
            </div>
          </div>
          <div className="dots">
            {PAGES.map((pg, i) => (
              <i key={pg.name} className={i === page ? 'on' : ''} onClick={() => go(i)} />
            ))}
          </div>
          <div className="bar">
            <button className={`back${page > 0 ? ' show' : ''}`} type="button" onClick={() => go(page - 1)}>Back</button>
            <button
              className={`next${page === PAGES.length - 1 ? ' start' : ''}`}
              type="button"
              onClick={() => (page < PAGES.length - 1 ? go(page + 1) : setPhase('setup'))}
            >
              {page === PAGES.length - 1 ? 'Get Started' : 'Next'}
            </button>
          </div>
        </section>
      ) : (
        <section id="setup" style={{ flex: 1, flexDirection: 'column', minHeight: 0 }}>
          <div className="hero">
            <h1>{t.hero}</h1>
            <div className="peekwrap">
              <Mascot pose="m-setup" tilt={12} exprs={setupExprs} active />
            </div>
          </div>
          <div className="sheet">
            <div className="progress">
              <i className="on" /><i className={step >= 1 ? 'on' : ''} />
            </div>
            {step === 0 ? (
              <div className="step show">
                <h2>{t.langH}</h2>
                <p className="sub">{t.langSub}</p>
                {autoLang && <div className="opts opts-featured">{renderLangOpt(autoLang, true)}</div>}
                <div className="lang-group-head">
                  <span>Bahasa Daerah</span><span className="lang-group-count">{daerahLangs.length}</span>
                </div>
                <div className="opts opts-daerah">{daerahLangs.map((l) => renderLangOpt(l))}</div>
                <div className="lang-group-head">
                  <span>Bahasa Negara</span><span className="lang-group-count">{negaraLangs.length}</span>
                </div>
                <div className="opts">{negaraLangs.map((l) => renderLangOpt(l))}</div>
              </div>
            ) : (
              <div className="step show">
                <h2>{t.colH}</h2>
                <p className="sub">{t.colSub}</p>
                <PersonalizationView
                  hideHeader={true}
                  hideInteraction={true}
                  initialThemeId={paletteId}
                  initialMode={onboarding.themeMode}
                  initialSurface={onboarding.surfaceStyle}
                  initialSeedHex={seedHex}
                  onThemeChange={pickPalette}
                  onModeChange={setThemeMode}
                  onSurfaceChange={setSurfaceStyle}
                />
              </div>
            )}
          </div>
          <div className="bar">
            <button
              className="back show"
              type="button"
              onClick={() => {
                if (step > 0) {
                  setStep(0);
                  setSetupExprs(['curiousUp', 'happy']);
                } else {
                  setPhase('show');
                  go(PAGES.length - 1);
                }
              }}
            >
              Back
            </button>
            <button
              className={`next${step === 1 ? ' start' : ''}`}
              type="button"
              onClick={() => {
                if (step < 1) {
                  setStep(1);
                  setSetupExprs(['excited', 'surprised', 'blissful']);
                } else {
                  finish();
                }
              }}
            >
              {step === 1 ? t.start : t.next}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
