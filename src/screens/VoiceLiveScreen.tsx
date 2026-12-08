import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Bell,
  BellOff,
  Keyboard,
  Mic,
  MicOff,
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
  const [liveUpdatesEnabled, setLiveUpdatesEnabled] = useState(true);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [showTextBox, setShowTextBox] = useState(false);
  const [voiceInput, setVoiceInput] = useState('');
  const [previousTranscript, setPreviousTranscript] = useState('Siap mendengarkan...');
  const [activeTranscript, setActiveTranscript] = useState(
    'Tanya apa saja atau minta Nawak membuat website, game, gambar, video, atau PDF.'
  );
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

  const micListening = liveState === 'listening';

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
          setActiveTranscript(text);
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
    setPreviousTranscript(activeTranscript);
    setActiveTranscript(clean);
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
        setPreviousTranscript(clean);
        setActiveTranscript(data.reply);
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
          }, 900);
        }
      } else {
        setActiveTranscript(data.error ?? 'Gagal memproses NawakLive.');
        setLiveState('idle');
      }
    } catch {
      setActiveTranscript('Tidak dapat terhubung ke server NawakLive.');
      setLiveState('idle');
    }
  };

  const closeCleanly = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    onClose();
  };

  const orbMode: VoiceOrbMode = liveState;
  const isIdle = liveState === 'idle';

  const h1 = Math.max(4, Math.round(4 + audioBands.bass * 12));
  const h2 = Math.max(4, Math.round(4 + audioBands.mid * 14));
  const h3 = Math.max(6, Math.round(6 + audioBands.volume * 16));
  const h4 = Math.max(4, Math.round(4 + audioBands.treble * 13));
  const barHeights = isIdle ? [4, 4, 4, 4, 4] : [h1, h2, h3, h4, h2];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NawakLive Voice Assistant Mode"
      className="nawak-live-frame fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto bg-[#070510]/98 px-5 py-5 text-white backdrop-blur-2xl"
    >
      {/* Top Bar */}
      <div className="relative z-10 flex w-full max-w-md items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={closeCleanly}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/90 hover:bg-white/15 cursor-pointer"
          aria-label="Kembali"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-[var(--nawak-orb-1)] to-[var(--nawak-orb-3)]" />
          <span>NawakLive</span>
        </div>

        <button
          type="button"
          onClick={() => setLiveUpdatesEnabled((v) => !v)}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition cursor-pointer ${
            liveUpdatesEnabled
              ? 'border-[var(--nawak-orb-1)]/50 bg-white/12 text-white'
              : 'border-white/15 bg-white/6 text-white/55'
          }`}
          aria-label={liveUpdatesEnabled ? 'Nonaktifkan Live Updates' : 'Aktifkan Live Updates'}
        >
          {liveUpdatesEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </button>
      </div>

      {/* Theme Preset Pills */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-1 pt-2">
        {ORB_THEME_CHIPS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onOrbThemeChange(t.id)}
            className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition cursor-pointer ${
              orbTheme === t.id
                ? 'bg-white/20 text-white ring-1 ring-white/40'
                : 'bg-white/6 text-white/60 hover:bg-white/12 hover:text-white/90'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Center VoiceOrb 3D + Transcript */}
      <div className="relative z-10 my-auto flex w-full max-w-md flex-col items-center justify-center gap-3 py-2 text-center">
        <NawakVoiceOrb
          amplitude={micAmplitude}
          bands={audioBands}
          mode={orbMode}
          orbTheme={orbTheme}
          speaking={liveState === 'speaking' || liveState === 'thinking'}
          muted={isIdle}
          size={246}
        />

        {dispatchNotice && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{dispatchNotice}</span>
          </div>
        )}

        {isIdle ? (
          <div className="mt-2 space-y-1">
            <h1 className="text-[22px] font-semibold leading-snug tracking-tight text-white">
              How May I Assist
              <br />
              You Today ?
            </h1>
          </div>
        ) : (
          <div className="space-y-2.5 px-2">
            <p className="whitespace-pre-line text-xs leading-snug text-white/40">
              {previousTranscript}
            </p>
            <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-white/95 sm:text-base">
              {activeTranscript}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 w-full max-w-md space-y-4 pb-2">
        {showTextBox && (
          <form onSubmit={(e) => void submitVoiceTurn(e)} className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={voiceInput}
              onChange={(e) => setVoiceInput(e.target.value)}
              placeholder="Ketik perintah suara NawakLive..."
              className="min-h-[42px] flex-1 rounded-full border border-white/15 bg-white/10 px-4 text-xs text-white placeholder:text-white/45 focus:border-[var(--nawak-orb-1)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={liveState === 'thinking' || !voiceInput.trim()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--nawak-orb-1)] text-[#120C22] disabled:opacity-45 cursor-pointer"
              aria-label="Kirim ke NawakLive"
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
                className="min-h-[40px] rounded-full border border-white/15 bg-white/10 px-3 text-[11px] font-semibold text-white cursor-pointer"
              >
                Ke Ngobrol
              </button>
            )}
          </form>
        )}

        <div className="flex flex-col items-center gap-2.5">
          {!isIdle && (
            <div className="flex h-4 items-center justify-center gap-1" aria-hidden="true">
              {barHeights.map((h, idx) => (
                <span
                  key={idx}
                  className="w-[3px] rounded-full bg-white/90 transition-all duration-75"
                  style={{ height: h }}
                />
              ))}
            </div>
          )}

          <div className="text-xs font-medium text-white/75">
            {liveState === 'idle'
              ? 'Ask Anything'
              : liveState === 'listening'
                ? "I'm Listening"
                : liveState === 'thinking'
                  ? 'Nawak Thinking...'
                  : 'Nawak Speaking'}
          </div>

          <div className="relative flex items-center justify-center">
            {!isIdle && (
              <>
                <span
                  className="pointer-events-none absolute rounded-full border border-white/25 bg-white/10 transition-transform duration-100"
                  style={{
                    width: 82,
                    height: 82,
                    transform: `scale(${1 + micAmplitude * 0.25})`,
                  }}
                />
                <span
                  className="pointer-events-none absolute rounded-full border border-[var(--nawak-orb-1)]/35 transition-transform duration-150"
                  style={{
                    width: 96,
                    height: 96,
                    transform: `scale(${1 + micAmplitude * 0.35})`,
                  }}
                />
              </>
            )}

            <button
              type="button"
              onClick={() => setLiveState((s) => (s === 'idle' ? 'listening' : 'idle'))}
              className="relative inline-flex h-16 w-16 items-center justify-center rounded-full text-white shadow-xl transition active:scale-95 cursor-pointer"
              style={{
                background:
                  'linear-gradient(135deg, var(--nawak-orb-1) 0%, var(--nawak-orb-2) 100%)',
              }}
              aria-label={isIdle ? 'Mulai dengarkan' : 'Jeda mikrofon'}
            >
              {isIdle ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between px-4">
          {!isIdle ? (
            <button
              type="button"
              onClick={() => {
                setSpeakerEnabled((v) => !v);
                if (speakerEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 hover:bg-white/18 cursor-pointer"
              aria-label={speakerEnabled ? 'Bisukan speaker' : 'Aktifkan speaker'}
            >
              {speakerEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowTextBox((v) => !v);
                window.setTimeout(() => inputRef.current?.focus(), 40);
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 hover:bg-white/18 cursor-pointer"
              aria-label="Ketik perintah"
            >
              <Keyboard className="h-4 w-4" />
            </button>
          )}

          {!isIdle && (
            <button
              type="button"
              onClick={() => {
                setShowTextBox((v) => !v);
                window.setTimeout(() => inputRef.current?.focus(), 40);
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 hover:bg-white/18 cursor-pointer"
              aria-label="Ketik perintah"
            >
              <Keyboard className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={closeCleanly}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 hover:bg-white/18 cursor-pointer"
            aria-label="Tutup NawakLive"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
