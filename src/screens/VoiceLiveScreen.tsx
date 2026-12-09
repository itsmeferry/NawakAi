import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Bell,
  BellOff,
  Keyboard,
  Mic,
  MicOff,
  Pause,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { NawakVoiceOrb, VoiceAudioBands } from '../components/NawakVoiceOrb';
import {
  LanguageCode,
  PersonalityMode,
  VoiceOrbMode,
  VoiceOrbThemeKey,
} from '../types/nawak';

interface VoiceLiveScreenProps {
  personality: PersonalityMode;
  language: LanguageCode;
  workspaceBrief: string;
  orbTheme: VoiceOrbThemeKey;
  onOrbThemeChange: (theme: VoiceOrbThemeKey) => void;
  onSendToChat: (prompt: string) => void;
  onDispatchAction?: (
    targetMode: 'ngobrol' | 'studio',
    actionType: string,
    actionPrompt: string
  ) => void;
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

const ORB_THEME_CHIPS: Array<{ id: VoiceOrbThemeKey; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'lavenderIndigo', label: 'Lavender' },
  { id: 'deepVioletBlue', label: 'Deep Violet' },
  { id: 'goldenrodAmber', label: 'Amber' },
  { id: 'neonNebula', label: 'Nebula' },
];

export const VoiceLiveScreen: React.FC<VoiceLiveScreenProps> = ({
  personality,
  language,
  workspaceBrief,
  orbTheme,
  onOrbThemeChange,
  onSendToChat,
  onDispatchAction,
  onClose,
}) => {
  const [liveState, setLiveState] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [muted, setMuted] = useState(false);
  const [liveUpdatesEnabled, setLiveUpdatesEnabled] = useState(true);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [showTextBox, setShowTextBox] = useState(false);
  const [voiceInput, setVoiceInput] = useState('');
  const [userTranscript, setUserTranscript] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);
  const [micAmplitude, setMicAmplitude] = useState(0);
  const [audioBands, setAudioBands] = useState<VoiceAudioBands>({
    volume: 0,
    bass: 0,
    mid: 0,
    treble: 0,
  });

  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const micListening = liveState === 'listening' && !muted;

  useEffect(() => {
    if (!micListening || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicAmplitude(0);
      setAudioBands({ volume: 0, bass: 0, mid: 0, treble: 0 });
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
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(freqData);
          const len = freqData.length;
          let bSum = 0;
          let mSum = 0;
          let tSum = 0;
          const bEnd = Math.max(1, Math.floor(len * 0.14));
          const mEnd = Math.max(bEnd + 1, Math.floor(len * 0.48));
          for (let i = 0; i < bEnd; i++) bSum += freqData[i];
          for (let i = bEnd; i < mEnd; i++) mSum += freqData[i];
          for (let i = mEnd; i < len; i++) tSum += freqData[i];

          const bass = Math.min(1, bSum / (bEnd * 255));
          const mid = Math.min(1, mSum / ((mEnd - bEnd) * 255));
          const treble = Math.min(1, tSum / (Math.max(1, len - mEnd) * 255));
          const volume = Math.min(1, bass * 0.45 + mid * 0.4 + treble * 0.15);

          setAudioBands({ volume, bass, mid, treble });
          setMicAmplitude(volume);
          rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);
      } catch {
        setMicAmplitude(0);
        setAudioBands({ volume: 0, bass: 0, mid: 0, treble: 0 });
      }
    };

    void startMeter();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
      if (audioCtx && audioCtx.state !== 'closed') {
        void audioCtx.close().catch(() => undefined);
      }
    };
  }, [micListening]);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec || !micListening) return;

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'en' ? 'en-US' : 'id-ID';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (ev) => {
        const idx = ev.results.length - 1;
        if (idx >= 0 && ev.results[idx]?.[0]?.transcript) {
          const text = ev.results[idx][0].transcript;
          setVoiceInput(text);
          setUserTranscript(text);
        }
      };
      rec.onerror = () => undefined;
      rec.start();
      recognitionRef.current = rec;
    } catch {
      // Fallback to keyboard input
    }

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    };
  }, [micListening, language]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const submitVoiceTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = voiceInput.trim();
    if (!clean || liveState === 'thinking') return;
    setUserTranscript(clean);
    setDispatchNotice(null);
    setLiveState('thinking');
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
      const raw = await res.text();
      let data: {
        ok?: boolean;
        reply?: string;
        targetMode?: 'none' | 'ngobrol' | 'studio';
        actionType?: string;
        actionPrompt?: string;
        error?: string;
      } = {};
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        data = { ok: false, error: `HTTP ${res.status} dari server NawakLive.` };
      }

      if (res.ok && data.ok && data.reply) {
        setAiReply(data.reply);
        setLiveState('speaking');
        setVoiceInput('');

        if (speakerEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(data.reply);
          utter.lang = language === 'en' ? 'en-US' : 'id-ID';
          utter.onend = () => {
            if (!data.targetMode || data.targetMode === 'none') {
              setLiveState('idle');
            }
          };
          utter.onerror = () => setLiveState('idle');
          window.speechSynthesis.speak(utter);
        }

        if (
          (data.targetMode === 'ngobrol' || data.targetMode === 'studio') &&
          onDispatchAction
        ) {
          const targetMode = data.targetMode;
          const actionType = data.actionType || 'chat';
          const actionPrompt = data.actionPrompt || clean;
          setDispatchNotice(
            targetMode === 'studio'
              ? 'Membuka NawakStudio...'
              : 'Menjalankan di NawakNgobrol...'
          );
          window.setTimeout(() => {
            onDispatchAction(targetMode, actionType, actionPrompt);
          }, 850);
        }
      } else {
        setAiReply(data.error ?? 'Koneksi suara siap dilanjutkan lewat NawakNgobrol.');
        setLiveState('idle');
      }
    } catch {
      setAiReply('Tidak dapat menjangkau server suara saat ini.');
      setLiveState('idle');
    }
  };

  const closeCleanly = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    onClose();
  };

  const orbMode: VoiceOrbMode =
    liveState === 'listening'
      ? 'listening'
      : liveState === 'thinking'
        ? 'thinking'
        : liveState === 'speaking'
          ? 'speaking'
          : 'idle';

  const isIdle = liveState === 'idle';
  const barHeights = [
    Math.max(6, Math.round(7 + audioBands.bass * 18)),
    Math.max(8, Math.round(9 + audioBands.mid * 20)),
    Math.max(10, Math.round(11 + audioBands.volume * 24)),
    Math.max(8, Math.round(9 + audioBands.treble * 20)),
    Math.max(6, Math.round(7 + audioBands.bass * 16)),
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NawakLive Voice Orb"
      className="nawak-live-frame fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto px-5 py-4 text-white"
      style={{
        background:
          'radial-gradient(circle at 50% 34%, color-mix(in srgb, var(--nawak-orb-1) 24%, #110E24) 0%, #090814 60%, #05050A 100%)',
      }}
    >
      {/* Top Bar: Back | NawakLive Pill | TTS + Updates */}
      <div className="relative z-10 flex w-full max-w-md items-center justify-between">
        <button
          type="button"
          onClick={closeCleanly}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          aria-label="Kembali"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>

        <button
          type="button"
          onClick={() => setLiveUpdatesEnabled((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
            liveUpdatesEnabled
              ? 'border-[var(--nawak-orb-1)]/50 bg-[var(--nawak-orb-1)]/20 text-white'
              : 'border-white/15 bg-white/8 text-white/70'
          }`}
        >
          {liveUpdatesEnabled ? (
            <Bell className="h-3.5 w-3.5 text-[var(--nawak-orb-1)]" />
          ) : (
            <BellOff className="h-3.5 w-3.5" />
          )}
          <span>NawakLive</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSpeakerEnabled((v) => !v);
            if (speakerEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
              window.speechSynthesis.cancel();
            }
          }}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          aria-label={speakerEnabled ? 'Bisukan speaker' : 'Aktifkan speaker'}
        >
          {speakerEnabled ? <Volume2 className="h-4.5 w-4.5" /> : <VolumeX className="h-4.5 w-4.5" />}
        </button>
      </div>

      {/* Theme Preset Pills */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-1.5 pt-2">
        {ORB_THEME_CHIPS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onOrbThemeChange(t.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
              orbTheme === t.id
                ? 'bg-[var(--nawak-orb-1)]/25 text-white ring-1 ring-[var(--nawak-orb-1)]'
                : 'bg-white/8 text-white/65 hover:bg-white/14 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Center NawakVoiceOrb + Clean Live Transcript */}
      <div className="relative z-10 my-auto flex w-full max-w-md flex-col items-center justify-center gap-3.5 py-3 text-center">
        <NawakVoiceOrb
          amplitude={micAmplitude}
          bands={audioBands}
          mode={orbMode}
          orbTheme={orbTheme}
          speaking={liveState === 'speaking' || liveState === 'thinking'}
          muted={isIdle || muted}
          size={244}
        />

        {!isIdle && (
          <div className="flex h-5 items-center justify-center gap-1" aria-hidden="true">
            {barHeights.map((h, idx) => (
              <span
                key={idx}
                className="w-[4px] rounded-full bg-[var(--nawak-orb-1)] transition-all duration-75"
                style={{ height: h }}
              />
            ))}
          </div>
        )}

        <div className="text-sm font-bold tracking-tight text-[var(--nawak-orb-1)]">
          {muted
            ? 'Mikrofon Dijeda'
            : liveState === 'listening'
              ? 'Mendengarkan...'
              : liveState === 'thinking'
                ? 'Sedang Berpikir...'
                : liveState === 'speaking'
                  ? 'Nawak Berbicara...'
                  : 'Siap Bicara dengan NawakLive'}
        </div>

        {dispatchNotice && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{dispatchNotice}</span>
          </div>
        )}

        {userTranscript || aiReply ? (
          <div className="w-full space-y-2 rounded-[24px] border border-white/15 bg-white/8 p-4 text-left backdrop-blur-md">
            {userTranscript && (
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--nawak-orb-1)]">
                  Transkrip Kamu
                </div>
                <p className="mt-0.5 text-sm text-white/90">{userTranscript}</p>
              </div>
            )}
            {aiReply && (
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-white/60">
                  NawakLive
                </div>
                <p className="mt-0.5 text-sm text-white">{aiReply}</p>
              </div>
            )}
            {userTranscript && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    closeCleanly();
                    onSendToChat(userTranscript);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nawak-orb-1)]/50 bg-[var(--nawak-orb-1)]/20 px-3 py-1 text-[11px] font-bold text-white hover:bg-[var(--nawak-orb-1)]/30 cursor-pointer"
                >
                  <Send className="h-3 w-3" />
                  <span>Lanjutkan di Ngobrol</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="max-w-xs text-xs leading-relaxed text-white/65">
            Ketuk mikrofon di kapsul bawah atau ketik perintah untuk mulai bicara atau membuka NawakStudio.
          </p>
        )}
      </div>

      {/* Bottom Text Popover + M3 Expressive Capsule Controls */}
      <div className="relative z-10 flex w-full max-w-md flex-col items-center gap-3 pb-2">
        {showTextBox && (
          <form onSubmit={(e) => void submitVoiceTurn(e)} className="flex w-full items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={voiceInput}
              onChange={(e) => setVoiceInput(e.target.value)}
              placeholder="Ketik ke NawakLive..."
              className="min-h-[44px] flex-1 rounded-full border border-white/20 bg-white/10 px-4 text-xs text-white placeholder:text-white/50 focus:border-[var(--nawak-orb-1)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={liveState === 'thinking' || !voiceInput.trim()}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nawak-orb-1)] text-[#120C22] disabled:opacity-45 cursor-pointer"
              aria-label="Kirim ke NawakLive"
            >
              <ArrowUp className="h-4.5 w-4.5" />
            </button>
          </form>
        )}

        {/* M3 Expressive Capsule Bottom Bar: Keyboard | Pause/Mute | Mic (Center Halo) | Tutup */}
        <div className="inline-flex items-center gap-3 rounded-[36px] border border-white/16 bg-white/10 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => {
              setShowTextBox((v) => !v);
              window.setTimeout(() => inputRef.current?.focus(), 40);
            }}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition cursor-pointer ${
              showTextBox
                ? 'bg-[var(--nawak-orb-1)]/30 text-white'
                : 'bg-white/10 text-white/85 hover:bg-white/20'
            }`}
            aria-label="Keyboard"
            title="Ketik"
          >
            <Keyboard className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setMuted((prev) => {
                const next = !prev;
                if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                return next;
              });
            }}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition cursor-pointer ${
              muted
                ? 'bg-amber-500/30 text-amber-200 ring-1 ring-amber-400/60'
                : 'bg-white/10 text-white/85 hover:bg-white/20'
            }`}
            aria-label={muted ? 'Lanjutkan mikrofon' : 'Jeda / Bisu'}
            title={muted ? 'Lanjutkan' : 'Jeda / Mute'}
          >
            {muted ? <MicOff className="h-4.5 w-4.5" /> : <Pause className="h-4.5 w-4.5" />}
          </button>

          <div className="relative flex items-center justify-center">
            {!isIdle && !muted && (
              <span
                className="pointer-events-none absolute rounded-full border border-[var(--nawak-orb-1)]/60 bg-[var(--nawak-orb-1)]/20 transition-transform duration-100"
                style={{
                  width: 68,
                  height: 68,
                  transform: `scale(${1 + micAmplitude * 0.22})`,
                }}
              />
            )}
            <button
              type="button"
              onClick={() => {
                if (isIdle) {
                  setMuted(false);
                  setLiveState('listening');
                } else {
                  setMuted((m) => !m);
                }
              }}
              className="relative inline-flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl transition active:scale-95 cursor-pointer"
              style={{
                background: muted
                  ? '#3F3F46'
                  : 'linear-gradient(135deg, var(--nawak-orb-1) 0%, var(--nawak-orb-2) 100%)',
              }}
              aria-label="Mikrofon"
            >
              {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
            </button>
          </div>

          <button
            type="button"
            onClick={closeCleanly}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-500/85 text-white transition hover:bg-red-500 cursor-pointer"
            aria-label="Tutup NawakLive"
            title="Tutup"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
