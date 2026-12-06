import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Cpu,
  FileText,
  Heart,
  HeartHandshake,
  Keyboard,
  Mic,
  MicOff,
  Smile,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NawakStrings, PERSONALITY_OPTIONS, SAMPLE_ATTACHMENTS } from '../lib/nawakStrings';
import { LanguageCode, NawakLauncherPalette, PersonalityMode } from '../types/nawak';
import { NawakMascotAvatar } from './NawakMascotAvatar';
import { NawakVoiceOrb } from './NawakVoiceOrb';

/* -------------------- 1. Onboarding Overlay -------------------- */

interface OnboardingOverlayProps {
  personality: PersonalityMode;
  palette: NawakLauncherPalette;
  onSelectPersonality: (p: PersonalityMode) => void;
  onStartChat: () => void;
  onOpenOmniBrain: () => void;
  strings: NawakStrings;
}

const PERSONALITY_META: Record<
  PersonalityMode,
  {
    icon: React.ComponentType<{ className?: string }>;
    moodText: string;
  }
> = {
  humble: {
    icon: HeartHandshake,
    moodText: 'Hangat, ramah, dan siap nemenin ngobrol santai.',
  },
  ceria: {
    icon: Smile,
    moodText: 'Asik & seru! Siap bikin diskusi penuh energi.',
  },
  studio: {
    icon: Cpu,
    moodText: 'Fokus tinggi, presisi, & eksekusi teknis cepat.',
  },
};

export const OnboardingOverlay: React.FC<OnboardingOverlayProps> = ({
  personality,
  palette,
  onSelectPersonality,
  onStartChat,
  onOpenOmniBrain,
  strings,
}) => {
  const prefersReduced = useReducedMotion();
  const [selectCount, setSelectCount] = useState(0);

  const handleChoose = (p: PersonalityMode) => {
    onSelectPersonality(p);
    setSelectCount((c) => c + 1);
  };

  const mascotInitial = prefersReduced
    ? { opacity: 1 }
    : personality === 'humble'
      ? { scale: 0.9, y: 6, rotate: -6 }
      : personality === 'ceria'
        ? { scale: 0.86, y: 10, rotate: -14 }
        : { scale: 0.92, y: -6, rotate: 4 };

  const mascotAnimate = prefersReduced
    ? { opacity: 1 }
    : personality === 'humble'
      ? {
          y: [0, -7, 0, -3, 0],
          rotate: [0, -4, 4, -2, 0],
          scale: [1, 1.05, 1, 1.02, 1],
          scaleX: 1,
          scaleY: 1,
        }
      : personality === 'ceria'
        ? {
            y: [0, -18, 0, -10, 0],
            rotate: [0, -11, 11, -6, 0],
            scaleX: [1, 0.92, 1.12, 0.96, 1],
            scaleY: [1, 1.12, 0.88, 1.06, 1],
            scale: 1,
          }
        : {
            y: [0, -4, 0],
            rotate: [0, 3, 0],
            scale: [1, 1.06, 0.98, 1],
            scaleX: 1,
            scaleY: 1,
          };

  const mascotTransition =
    personality === 'ceria'
      ? { duration: 0.72, ease: 'easeOut' as const }
      : personality === 'humble'
        ? { duration: 0.8, ease: 'easeInOut' as const }
        : { duration: 0.5, ease: 'easeOut' as const };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Selamat datang di NawakAi"
      className="nawak-a17-aura fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[var(--nawak-bg)]/96 px-5 py-6 backdrop-blur-xl"
    >
      <div className="my-auto w-full max-w-sm space-y-5 text-center">
        <div className="relative mx-auto flex h-28 w-44 items-center justify-center">
          {!prefersReduced && (
            <AnimatePresence mode="wait">
              {personality === 'humble' && (
                <motion.div
                  key={`acc-humble-${selectCount}`}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="pointer-events-none absolute inset-0"
                >
                  <motion.div
                    animate={{ y: [-2, -12, -2], opacity: [0.55, 1, 0.55] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute right-6 top-2 text-rose-400"
                  >
                    <Heart className="h-4 w-4 fill-current" />
                  </motion.div>
                  <motion.div
                    animate={{ y: [0, -9, 0], opacity: [0.4, 0.9, 0.4] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                    className="absolute left-7 bottom-3 text-pink-400"
                  >
                    <Heart className="h-3 w-3 fill-current" />
                  </motion.div>
                </motion.div>
              )}

              {personality === 'ceria' && (
                <motion.div
                  key={`acc-ceria-${selectCount}`}
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="pointer-events-none absolute inset-0"
                >
                  <motion.div
                    animate={{ rotate: [0, 20, -20, 0], scale: [0.9, 1.25, 0.9] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute right-5 top-1 text-amber-400"
                  >
                    <Sparkles className="h-4 w-4" />
                  </motion.div>
                  <motion.div
                    animate={{ y: [0, -10, 0], rotate: [0, -18, 18, 0] }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                    className="absolute left-6 top-3 text-violet-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </motion.div>
                </motion.div>
              )}

              {personality === 'studio' && (
                <motion.div
                  key={`acc-studio-${selectCount}`}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="pointer-events-none absolute inset-0"
                >
                  <motion.div
                    animate={{ opacity: [0.5, 1, 0.5], scale: [0.95, 1.15, 0.95] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute right-6 top-2 text-sky-400"
                  >
                    <Zap className="h-4 w-4 fill-current" />
                  </motion.div>
                  <motion.div
                    animate={{ opacity: [0.4, 0.95, 0.4] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                    className="absolute left-7 bottom-2 text-violet-400"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          )}

          <motion.div
            animate={
              prefersReduced
                ? undefined
                : {
                    y: personality === 'ceria' ? [0, -5, 0] : [0, -3.5, 0],
                    transition: {
                      duration: personality === 'ceria' ? 1.5 : 2.8,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    },
                  }
            }
          >
            <motion.div
              key={`${personality}-${selectCount}`}
              initial={mascotInitial}
              animate={mascotAnimate}
              transition={mascotTransition}
            >
              <NawakMascotAvatar size={96} palette={palette} className="drop-shadow-md" />
            </motion.div>
          </motion.div>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--nawak-text)]">
            Halo, aku NawakAi!
          </h1>
          <p className="mt-1.5 text-sm text-[var(--nawak-text-muted)]">{strings.tagline}</p>
          <div className="mt-2 min-h-[20px]">
            <AnimatePresence mode="wait">
              <motion.p
                key={personality}
                initial={prefersReduced ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="text-xs font-semibold text-[var(--nawak-primary)]"
              >
                {PERSONALITY_META[personality].moodText}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        <div className="space-y-2 text-left">
          <div className="text-center text-xs font-semibold text-[var(--nawak-text-muted)]">
            Pilih Karakter Awal
          </div>
          <div className="space-y-2">
            {PERSONALITY_OPTIONS.map((p) => {
              const selected = personality === p.id;
              const MetaIcon = PERSONALITY_META[p.id].icon;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleChoose(p.id)}
                  className={`flex min-h-[56px] w-full items-center gap-3 rounded-[22px] border px-3.5 py-2.5 text-left transition cursor-pointer ${
                    selected
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)]/55 shadow-xs'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] hover:bg-[var(--nawak-surface-container)]'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                      selected
                        ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                        : 'bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)]'
                    }`}
                  >
                    <MetaIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--nawak-text)]">{p.label}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-[var(--nawak-text-muted)]">
                      {p.desc}
                    </div>
                  </div>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                      selected
                        ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                        : 'border-[var(--nawak-border)] bg-transparent'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onStartChat}
            className="min-h-[48px] w-full rounded-full bg-[var(--nawak-primary)] text-sm font-semibold text-[var(--nawak-on-primary)] transition hover:opacity-90 cursor-pointer"
          >
            Mulai Ngobrol
          </button>
          <button
            type="button"
            onClick={onOpenOmniBrain}
            className="min-h-[44px] w-full rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-sm font-medium text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
          >
            Jelajahi OmniBrain
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------- 2. Animated Sound-Reactive Voice Live Overlay (Image 5) -------------------- */

interface VoiceLiveOverlayProps {
  personality: PersonalityMode;
  language: LanguageCode;
  workspaceBrief: string;
  strings: NawakStrings;
  onSendToChat: (prompt: string) => void;
  onClose: () => void;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceLiveOverlay: React.FC<VoiceLiveOverlayProps> = ({
  personality,
  language,
  workspaceBrief,
  strings,
  onSendToChat,
  onClose,
}) => {
  const [muted, setMuted] = useState(false);
  const [voiceInput, setVoiceInput] = useState('');
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);
  const [speakingTts, setSpeakingTts] = useState(false);
  const [micAmplitude, setMicAmplitude] = useState(0);
  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Live microphone audio reactivity via AudioContext + AnalyserNode
  useEffect(() => {
    if (muted || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicAmplitude(0);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let rafId = 0;

    const startMeter = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;

        audioCtx = new Ctx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (cancelled) return;
          analyser.getByteTimeDomainData(data);
          let sumSq = 0;
          for (let i = 0; i < data.length; i++) {
            const norm = (data[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / data.length);
          const scaled = Math.min(1, Math.max(0, (rms - 0.015) * 4.5));
          setMicAmplitude(scaled);
          rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);
      } catch {
        // Fallback smoothly if mic permission is blocked or headless
        setMicAmplitude(0);
      }
    };

    void startMeter();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((tr) => tr.stop());
      }
      if (audioCtx && audioCtx.state !== 'closed') {
        void audioCtx.close().catch(() => undefined);
      }
      setMicAmplitude(0);
    };
  }, [muted]);

  // Speech-to-text listener
  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec || muted) return;

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'en' ? 'en-US' : 'id-ID';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (ev) => {
        const idx = ev.results.length - 1;
        if (idx >= 0 && ev.results[idx]?.[0]?.transcript) {
          setVoiceInput(ev.results[idx][0].transcript);
        }
      };
      rec.onerror = () => {
        // Silent fallback to manual text input when mic is blocked
      };
      rec.start();
      recognitionRef.current = rec;
    } catch {
      // Browser does not allow SpeechRecognition in current context
    }

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    };
  }, [muted, language]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleVoiceTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = voiceInput.trim();
    if (!clean || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/live/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: clean,
          personality,
          language,
          workspaceProject: workspaceBrief,
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; reply?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText) as { ok?: boolean; reply?: string; error?: string };
      } catch {
        data = { ok: false, error: `HTTP ${res.status} dari server NawakLive.` };
      }
      if (res.ok && data.ok && data.reply) {
        setReplyText(data.reply);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window && !muted) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(data.reply);
          utter.lang = language === 'en' ? 'en-US' : 'id-ID';
          utter.onstart = () => setSpeakingTts(true);
          utter.onend = () => setSpeakingTts(false);
          utter.onerror = () => setSpeakingTts(false);
          window.speechSynthesis.speak(utter);
        }
      } else {
        setReplyText(data.error ?? 'Gagal memproses NawakLive.');
      }
    } catch {
      setReplyText('Tidak dapat terhubung ke server NawakLive.');
    } finally {
      setBusy(false);
    }
  };

  const closeCleanly = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingTts(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NawakLive Voice Mode"
      className="nawak-live-frame fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#070510]/98 px-5 py-6 text-white backdrop-blur-2xl"
    >
      {/* Top-right ambient contour wave lines (Image 4 style) */}
      <svg
        viewBox="0 0 260 160"
        className="pointer-events-none absolute top-0 right-0 h-44 w-64 opacity-25"
        fill="none"
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M ${65 + i * 16} -10 C ${110 + i * 8} 45, ${145 - i * 6} 110, 270 ${72 + i * 14}`}
            stroke="var(--nawak-orb-1)"
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Top Header: NawakLive Pill + Live Status */}
      <div className="relative z-10 flex flex-col items-center gap-2 pt-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-bento-1)] px-4 py-1 text-xs font-bold text-[var(--nawak-bento-1-fg)] shadow-sm">
          NawakLive
        </span>
        <div className="flex items-center gap-1.5 text-xs font-medium text-white/75">
          <span
            className={`h-2 w-2 rounded-full ${
              muted
                ? 'bg-zinc-500'
                : busy || speakingTts
                  ? 'animate-pulse bg-[var(--nawak-orb-3)]'
                  : 'animate-pulse bg-emerald-400'
            }`}
          />
          <span>
            {busy
              ? 'Menjawab...'
              : speakingTts
                ? 'Berbicara...'
                : muted
                  ? 'Mikrofon dibisukan'
                  : 'Online · Mendengarkan'}
          </span>
        </div>
      </div>

      {/* Center Animated Image-5 Sound-Reactive Orb + Live Transcript */}
      <div className="relative z-10 flex w-full max-w-md flex-col items-center justify-center gap-4 text-center">
        <div className="relative flex items-center justify-center">
          <NawakVoiceOrb
            amplitude={micAmplitude}
            speaking={busy || speakingTts}
            muted={muted}
            size={256}
          />
        </div>

        <p className="max-w-sm text-lg font-semibold leading-snug tracking-tight text-white/95 sm:text-xl">
          {voiceInput.trim() || strings.listeningLabel}
        </p>

        {replyText && (
          <div className="max-h-32 w-full overflow-y-auto rounded-[24px] border border-white/12 bg-white/8 px-4 py-3 text-sm leading-relaxed text-white/90 backdrop-blur-md">
            {replyText}
          </div>
        )}
      </div>

      {/* Bottom Compact Input + Image-4-Left Circular Dock */}
      <div className="relative z-10 w-full max-w-md space-y-4">
        <form onSubmit={(e) => void handleVoiceTurn(e)} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={voiceInput}
            onChange={(e) => setVoiceInput(e.target.value)}
            placeholder="Ucapkan atau ketik perintah suara..."
            className="min-h-[44px] flex-1 rounded-full border border-white/15 bg-white/8 px-4 text-sm text-white placeholder:text-white/45 focus:border-[var(--nawak-orb-1)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !voiceInput.trim()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--nawak-bento-1)] text-[var(--nawak-bento-1-fg)] disabled:opacity-45 cursor-pointer"
            aria-label="Kirim suara"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          {voiceInput.trim() && (
            <button
              type="button"
              onClick={() => {
                const text = voiceInput.trim();
                closeCleanly();
                onSendToChat(text);
              }}
              className="min-h-[44px] shrink-0 rounded-full border border-white/15 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
            >
              Ke Obrolan
            </button>
          )}
        </form>

        <div className="flex items-center justify-center gap-6 pt-0.5">
          <button
            type="button"
            onClick={() => inputRef.current?.focus()}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-white/8 text-white/85 transition hover:bg-white/15 cursor-pointer"
            aria-label="Ketik perintah"
          >
            <Keyboard className="h-5 w-5" />
          </button>

          <div className="relative flex items-center justify-center">
            <span
              className="pointer-events-none absolute rounded-full border border-[var(--nawak-orb-1)]/35 transition-transform duration-100"
              style={{
                width: 82,
                height: 82,
                transform: `scale(${1 + micAmplitude * 0.28})`,
              }}
            />
            <span
              className="pointer-events-none absolute rounded-full border border-[var(--nawak-orb-2)]/25 transition-transform duration-150"
              style={{
                width: 96,
                height: 96,
                transform: `scale(${1 + micAmplitude * 0.36})`,
              }}
            />
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              className={`relative inline-flex h-16 w-16 items-center justify-center rounded-full shadow-lg transition cursor-pointer ${
                muted
                  ? 'bg-white/14 text-white/75 ring-1 ring-white/20'
                  : 'bg-[var(--nawak-bento-1)] text-[var(--nawak-bento-1-fg)]'
              }`}
              aria-label={muted ? 'Aktifkan mikrofon' : 'Bisukan mikrofon'}
            >
              {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
            </button>
          </div>

          <button
            type="button"
            onClick={closeCleanly}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-white/8 text-white/85 transition hover:bg-white/15 cursor-pointer"
            aria-label="Tutup NawakLive"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------- 3. Attachment Modal -------------------- */

interface AttachmentModalProps {
  onSelect: (label: string) => void;
  onClose: () => void;
}

export const AttachmentModal: React.FC<AttachmentModalProps> = ({ onSelect, onClose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lampirkan Konteks"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm space-y-3 rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--nawak-text)]">Lampirkan Konteks</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          {SAMPLE_ATTACHMENTS.map((file) => (
            <button
              key={file}
              type="button"
              onClick={() => {
                onSelect(file);
                onClose();
              }}
              className="flex min-h-[46px] w-full items-center gap-2.5 rounded-[20px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 py-2 text-left text-xs font-medium text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
            >
              <FileText className="h-4 w-4 shrink-0 text-[var(--nawak-primary)]" />
              <span className="truncate">{file}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
