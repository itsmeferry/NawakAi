import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Keyboard,
  Layers,
  MessageSquare,
  Mic,
  Pause,
  Play,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { routeIntent } from '../services/intentRouter';
import { useApp } from '../state/AppContext';
import type { RoutingResult, VoiceState } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { VoiceOrb } from './VoiceOrb';

export const VoiceView: React.FC = () => {
  const {
    activeLanguage,
    navigate,
    settings,
    updateSettings,
    createRoutedTask,
    showToast,
  } = useApp();

  const t = COPY[activeLanguage];
  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [transcript, setTranscript] = useState('');
  const [assistantSpeech, setAssistantSpeech] = useState<string>(t.voiceGreeting);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [keyboardInput, setKeyboardInput] = useState('');
  const [liveMicActive, setLiveMicActive] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [bands, setBands] = useState<[number, number, number]>([0, 0, 0]);

  const [routedResult, setRoutedResult] = useState<{
    routing: RoutingResult;
    conversationId?: string;
    projectId?: string;
    taskId?: string;
  } | null>(null);

  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopAudioMonitoring = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setLiveMicActive(false);
    setAudioLevel(0);
    setBands([0, 0, 0]);
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      stopAudioMonitoring();
    };
  }, [stopAudioMonitoring]);

  // Simulated organic audio envelope when speaking or in scripted preview mode
  useEffect(() => {
    if (liveMicActive) return;
    if (voiceState !== 'LISTENING' && voiceState !== 'SPEAKING' && voiceState !== 'TRANSCRIBING') {
      setAudioLevel(0);
      setBands([0, 0, 0]);
      return;
    }

    let phase = 0;
    let id = 0;
    const tick = () => {
      phase += 0.14;
      const lvl = 0.25 + Math.abs(Math.sin(phase)) * 0.45 + Math.abs(Math.cos(phase * 1.7)) * 0.2;
      setAudioLevel(Math.min(1, lvl));
      setBands([
        Math.min(1, 0.2 + Math.abs(Math.sin(phase * 0.9)) * 0.7),
        Math.min(1, 0.2 + Math.abs(Math.sin(phase * 1.4 + 1)) * 0.7),
        Math.min(1, 0.2 + Math.abs(Math.cos(phase * 1.8)) * 0.65),
      ]);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [voiceState, liveMicActive]);

  const startLiveMicAnalysis = async (): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      setLiveMicActive(true);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        let low = 0;
        let mid = 0;
        let high = 0;
        const len = data.length || 1;
        for (let i = 0; i < len; i++) {
          const val = data[i] / 255;
          sum += val;
          if (i < len * 0.25) low += val;
          else if (i < len * 0.6) mid += val;
          else high += val;
        }
        const avg = Math.min(1, (sum / len) * 2.2);
        setAudioLevel(avg);
        setBands([
          Math.min(1, (low / Math.max(1, len * 0.25)) * 1.8),
          Math.min(1, (mid / Math.max(1, len * 0.35)) * 2.0),
          Math.min(1, (high / Math.max(1, len * 0.4)) * 2.2),
        ]);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
      return true;
    } catch {
      return false;
    }
  };

  const stateLabelMap: Record<VoiceState, string> = {
    IDLE: 'Ketuk orb atau mikrofon untuk mulai',
    PERMISSION_EXPLAINER: 'Penjelasan Izin Mikrofon',
    LISTENING: liveMicActive ? 'Mendengarkan suara Anda secara langsung...' : 'Mendengarkan (Demo interaktif)...',
    TRANSCRIBING: 'Memproses transkrip...',
    ROUTING: 'Menentukan workspace tujuan...',
    WORKING: 'Menyiapkan konteks tugas...',
    SPEAKING: 'Menyampaikan hasil (Preview)',
    PAUSED: 'Dijeda',
    CANCELLED: 'Sesi dibatalkan',
    ERROR: 'Gangguan simulasi suara',
  };

  const runScriptedCommand = (spokenText: string) => {
    clearTimers();
    setRoutedResult(null);
    setTranscript('');
    setAssistantSpeech('Mendengarkan perintah Anda...');
    setVoiceState('LISTENING');

    const t1 = window.setTimeout(() => {
      setVoiceState('TRANSCRIBING');
      setTranscript(spokenText);
    }, 650);

    const t2 = window.setTimeout(() => {
      setVoiceState('ROUTING');
      const routing = routeIntent({ text: spokenText, originSurface: 'Voice' });

      if (routing.destination === 'NEEDS_CLARIFICATION') {
        setVoiceState('SPEAKING');
        setAssistantSpeech(
          routing.clarificationPrompt ||
            'Apakah Anda ingin membuat obrolan di Ngobrol atau project di Studio?'
        );
        setRoutedResult({ routing });
        return;
      }

      setVoiceState('WORKING');
      const created = createRoutedTask({
        prompt: spokenText,
        originSurface: 'Voice',
        routing,
      });

      const t3 = window.setTimeout(() => {
        setVoiceState('SPEAKING');
        setRoutedResult({
          routing,
          conversationId: created.conversationId,
          projectId: created.projectId,
          taskId: created.taskId,
        });
        setAssistantSpeech(
          routing.requiresApproval
            ? 'Permintaan ini memerlukan konfirmasi Anda sebelum aksi dijalankan.'
            : routing.destination === 'STUDIO'
              ? 'Workspace NawakStudio sudah siap. Ketuk tombol di bawah untuk membukanya.'
              : 'Draf selesai disiapkan di NawakNgobrol.'
        );
      }, 650);
      timersRef.current.push(t3);
    }, 1350);

    timersRef.current.push(t1, t2);
  };

  const handleMicOrOrbTap = async () => {
    if (voiceState === 'IDLE' || voiceState === 'CANCELLED' || voiceState === 'ERROR') {
      if (!settings.micPermissionSimulated) {
        setVoiceState('PERMISSION_EXPLAINER');
        setAssistantSpeech('Mikrofon hanya diaktifkan saat Anda memulai NawakLive.');
      } else {
        setVoiceState('LISTENING');
        setAssistantSpeech('Silakan berbicara — orb bereaksi terhadap suara Anda.');
        const granted = await startLiveMicAnalysis();
        if (!granted) {
          showToast('Mikrofon browser tidak tersedia; menjalankan mode reaktif demo.');
        }
      }
      return;
    }

    if (voiceState === 'LISTENING' || voiceState === 'SPEAKING') {
      clearTimers();
      stopAudioMonitoring();
      setVoiceState('PAUSED');
      setAssistantSpeech('Sesi NawakLive dijeda.');
      return;
    }

    if (voiceState === 'PAUSED') {
      setVoiceState('IDLE');
      setAssistantSpeech(t.voiceGreeting);
    }
  };

  const handleCancelVoice = () => {
    clearTimers();
    stopAudioMonitoring();
    setVoiceState('CANCELLED');
    setTranscript('');
    setRoutedResult(null);
    setAssistantSpeech('Sesi suara diakhiri. Ketuk orb atau mikrofon untuk mulai lagi.');
  };

  const triggerSimulatedError = () => {
    clearTimers();
    stopAudioMonitoring();
    setVoiceState('ERROR');
    setAssistantSpeech('Simulasi: Suara tidak terdengar jelas. Silakan coba lagi atau gunakan input teks.');
  };

  const scriptedSamples = [
    'Buatkan caption Instagram',
    'Buat aplikasi Android dengan login dan dashboard',
    'Buatkan PDF ringkasan',
    'Bangun website toko online',
    'Bantu saya',
  ];

  return (
    <div className="min-h-screen bg-[#070910] text-white flex flex-col justify-between px-4 sm:px-6 py-4 relative overflow-hidden">
      {/* Bottom Subtle Violet Aura matching Gambar 5 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[520px] h-[280px] rounded-full blur-3xl opacity-30 bg-violet-600/45"
      />

      {/* Top Bar (Gambar 5 Layout) */}
      <header className="relative z-10 w-full max-w-2xl mx-auto flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopAudioMonitoring();
            navigate('home');
          }}
          aria-label="Kembali ke Beranda"
          className="w-11 h-11 rounded-full bg-white/8 hover:bg-white/15 inline-flex items-center justify-center transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="px-4 py-1.5 rounded-full bg-white/8 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-2">
          <span>NawakLive</span>
          <span className="text-slate-400">· {liveMicActive ? 'Mic Live' : 'Preview'}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            setSpeakerOn((s) => !s);
            showToast(speakerOn ? 'Audio output dimatikan (Demo)' : 'Audio output aktif (Demo)');
          }}
          aria-label="Toggle audio output"
          className="w-11 h-11 rounded-full bg-white/8 hover:bg-white/15 inline-flex items-center justify-center transition-colors"
        >
          {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
        </button>
      </header>

      {/* Center Interactive Voice-Reactive Orb & Transcript */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto flex flex-col items-center justify-center py-4 space-y-5 text-center">
        <VoiceOrb
          state={voiceState}
          size={240}
          audioLevel={audioLevel}
          bands={bands}
          onPressOrb={handleMicOrOrbTap}
        />

        {/* Subtle reactive level meter when listening/speaking */}
        {(voiceState === 'LISTENING' || voiceState === 'SPEAKING') && (
          <div className="flex items-center justify-center gap-1.5 h-5" aria-hidden="true">
            {[bands[0], (bands[0] + bands[1]) / 2, audioLevel, bands[1], bands[2]].map((val, i) => (
              <span
                key={i}
                className="w-1 rounded-full bg-gradient-to-t from-cyan-400 to-fuchsia-400 transition-all duration-75"
                style={{ height: `${Math.max(5, Math.round(val * 20))}px` }}
              />
            ))}
          </div>
        )}

        {voiceState === 'PERMISSION_EXPLAINER' ? (
          <div className="w-full max-w-md p-5 rounded-3xl bg-white/5 border border-white/12 space-y-4 text-left backdrop-blur-md">
            <div className="flex items-center gap-2.5 text-cyan-300">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <h2 className="font-display font-semibold text-base">
                Izin Mikrofon NawakLive
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              NawakLive tidak pernah mengaktifkan mikrofon secara diam-diam. Pilih untuk mengaktifkan mikrofon perangkat agar orb bergerak sesuai suara Anda, atau gunakan mode demo terskrip.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  updateSettings({ micPermissionSimulated: true });
                  setVoiceState('LISTENING');
                  setAssistantSpeech('Silakan berbicara — orb merespons suara Anda.');
                  const ok = await startLiveMicAnalysis();
                  if (!ok) {
                    showToast('Izin mikrofon ditolak/tidak tersedia; menjalankan mode reaktif demo.');
                  }
                }}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                Aktifkan Mikrofon
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSettings({ micPermissionSimulated: true });
                  runScriptedCommand('Buatkan caption Instagram untuk peluncuran produk');
                }}
                className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                Mode Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  setVoiceState('IDLE');
                  setAssistantSpeech(t.voiceGreeting);
                }}
                className="min-h-[44px] px-3 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Batal
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 max-w-md px-2">
            <h1 className="font-display text-xl sm:text-2xl font-semibold leading-snug text-balance">
              {assistantSpeech}
            </h1>
            {transcript && (
              <p className="text-sm text-cyan-300 bg-white/5 border border-white/10 rounded-2xl px-4 py-2.5">
                “{transcript}”
              </p>
            )}
          </div>
        )}

        {/* Routed Task Card */}
        {routedResult && (
          <div className="w-full max-w-md p-4 rounded-2xl bg-white/5 border border-white/15 text-left space-y-3 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Tujuan:{' '}
                <strong className="text-white">
                  {routedResult.routing.destination === 'STUDIO'
                    ? 'NawakStudio'
                    : routedResult.routing.destination === 'NGOBROL'
                      ? 'NawakNgobrol'
                      : 'Klarifikasi'}
                </strong>
              </span>
              <span className="font-mono">PREVIEW_ONLY</span>
            </div>
            <p className="text-xs text-slate-300">{routedResult.routing.reason}</p>

            {routedResult.routing.requiresApproval && (
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{routedResult.routing.approvalReason}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {(routedResult.routing.destination === 'NGOBROL' ||
                routedResult.routing.destination === 'NEEDS_CLARIFICATION') && (
                <button
                  type="button"
                  onClick={() => {
                    stopAudioMonitoring();
                    if (routedResult.routing.destination === 'NEEDS_CLARIFICATION') {
                      createRoutedTask({
                        prompt: transcript || 'Bantuan umum NawakNgobrol',
                        originSurface: 'Voice',
                        routing: routeIntent({
                          text: transcript || 'Bantuan umum',
                          originSurface: 'Voice',
                          forcedMode: 'NGOBROL',
                        }),
                      });
                    }
                    navigate('ngobrol');
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Lanjutkan di Ngobrol
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {(routedResult.routing.destination === 'STUDIO' ||
                routedResult.routing.destination === 'NEEDS_CLARIFICATION') && (
                <button
                  type="button"
                  onClick={() => {
                    stopAudioMonitoring();
                    if (routedResult.routing.destination === 'NEEDS_CLARIFICATION') {
                      createRoutedTask({
                        prompt: transcript || 'Project baru dari NawakLive',
                        originSurface: 'Voice',
                        routing: routeIntent({
                          text: transcript || 'Project baru',
                          originSurface: 'Voice',
                          forcedMode: 'STUDIO',
                        }),
                      });
                    }
                    navigate('studio');
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Buka di Studio
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Scripted Demo Triggers */}
        <div className="w-full max-w-lg space-y-2 pt-1">
          <p className="text-[11px] text-slate-400">
            Uji perintah cepat atau bicara langsung ke mikrofon setelah diaktifkan:
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {scriptedSamples.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  updateSettings({ micPermissionSimulated: true });
                  stopAudioMonitoring();
                  runScriptedCommand(cmd);
                }}
                className="min-h-[34px] px-3 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs text-slate-200 transition-colors"
              >
                “{cmd}”
              </button>
            ))}
            <button
              type="button"
              onClick={triggerSimulatedError}
              className="min-h-[34px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-xs text-rose-300 transition-colors"
            >
              Simulasi Error
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Controls (Gambar 5 Layout) */}
      <footer className="relative z-10 w-full max-w-md mx-auto pb-safe space-y-4">
        {keyboardOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!keyboardInput.trim()) return;
              updateSettings({ micPermissionSimulated: true });
              stopAudioMonitoring();
              runScriptedCommand(keyboardInput.trim());
              setKeyboardInput('');
              setKeyboardOpen(false);
            }}
            className="flex items-center gap-2 p-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md"
          >
            <input
              type="text"
              value={keyboardInput}
              onChange={(e) => setKeyboardInput(e.target.value)}
              placeholder="Ketik perintah untuk NawakLive..."
              className="flex-1 bg-transparent px-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-xs font-medium"
            >
              Kirim
            </button>
          </form>
        )}

        <div className="text-center text-xs font-medium text-slate-300">
          {stateLabelMap[voiceState]}
        </div>

        <div className="flex items-center justify-center gap-8">
          <button
            type="button"
            onClick={() => setKeyboardOpen((k) => !k)}
            aria-label="Input teks alternatif"
            className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/15 inline-flex items-center justify-center transition-colors"
          >
            <Keyboard className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleMicOrOrbTap}
            aria-label="Kontrol mikrofon utama"
            className={`w-16 h-16 rounded-full inline-flex items-center justify-center transition-transform active:scale-95 ${
              voiceState === 'LISTENING'
                ? 'bg-violet-500 ring-8 ring-violet-500/25'
                : voiceState === 'PAUSED'
                  ? 'bg-amber-500'
                  : 'bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-violet-500/30'
            }`}
          >
            {voiceState === 'LISTENING' || voiceState === 'SPEAKING' ? (
              <Pause className="w-7 h-7" />
            ) : voiceState === 'PAUSED' ? (
              <Play className="w-7 h-7" />
            ) : (
              <Mic className="w-7 h-7" />
            )}
          </button>

          <button
            type="button"
            onClick={handleCancelVoice}
            aria-label="Batalkan atau akhiri sesi suara"
            className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/15 inline-flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </footer>
    </div>
  );
};
