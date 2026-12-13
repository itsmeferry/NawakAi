import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bluetooth,
  Check,
  Headphones,
  Keyboard,
  Layers,
  Menu,
  MessageSquare,
  Mic,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  ShieldCheck,
  Speaker,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { routeIntent } from '../services/intentRouter';
import { analyzeAudioBinsOffThread } from '../services/omniRouteMcp';
import { useApp } from '../state/AppContext';
import type { RoutingResult, VoiceState } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import {
  configureAssistantAudioRouting,
  enterInteractiveVoicePip,
  triggerHapticLight,
} from '../utils/nativeBridge';
import { VoiceOrb } from './VoiceOrb';

export const VoiceView: React.FC = () => {
  const {
    activeLanguage,
    reducedMotion,
    navigate,
    setDrawerOpen,
    settings,
    updateSettings,
    createRoutedTask,
    draftComposerText,
    setDraftComposerText,
    showToast,
    audioDevices,
    selectedAudioDeviceId,
    refreshAudioDevices,
    selectAudioDevice,
  } = useApp();

  const t = COPY[activeLanguage];
  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [transcript, setTranscript] = useState('');
  const [assistantSpeech, setAssistantSpeech] = useState<string>(t.voiceGreeting);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [keyboardInput, setKeyboardInput] = useState('');
  const [liveMicActive, setLiveMicActive] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [bands, setBands] = useState<[number, number, number]>([0, 0, 0]);
  const [orbSize, setOrbSize] = useState(() =>
    typeof window !== 'undefined' && window.innerHeight < 700 ? 196 : 240
  );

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
    const updateSize = () => {
      setOrbSize(window.innerHeight < 700 ? 196 : 240);
    };
    window.addEventListener('resize', updateSize);
    return () => {
      window.removeEventListener('resize', updateSize);
      clearTimers();
      stopAudioMonitoring();
    };
  }, [stopAudioMonitoring]);

  useEffect(() => {
    if (draftComposerText.trim()) {
      setKeyboardInput(draftComposerText);
      setKeyboardOpen(true);
      setDraftComposerText('');
    }
  }, [draftComposerText, setDraftComposerText]);

  // Throttled (~24fps) organic audio envelope in scripted preview mode
  useEffect(() => {
    if (liveMicActive) return;
    if (voiceState !== 'LISTENING' && voiceState !== 'SPEAKING' && voiceState !== 'TRANSCRIBING') {
      setAudioLevel(0);
      setBands([0, 0, 0]);
      return;
    }
    if (reducedMotion) {
      setAudioLevel(0.32);
      setBands([0.32, 0.38, 0.3]);
      return;
    }

    let phase = 0;
    let id = 0;
    let lastEmit = 0;
    const tick = (now: number) => {
      if (now - lastEmit >= 42) {
        lastEmit = now;
        phase += 0.24;
        const lvl =
          0.25 + Math.abs(Math.sin(phase)) * 0.42 + Math.abs(Math.cos(phase * 1.7)) * 0.2;
        setAudioLevel(Math.min(1, lvl));
        setBands([
          Math.min(1, 0.2 + Math.abs(Math.sin(phase * 0.9)) * 0.68),
          Math.min(1, 0.2 + Math.abs(Math.sin(phase * 1.4 + 1)) * 0.68),
          Math.min(1, 0.2 + Math.abs(Math.cos(phase * 1.8)) * 0.62),
        ]);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [voiceState, liveMicActive, reducedMotion]);

  const startLiveMicAnalysis = async (): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      setLiveMicActive(true);
      if (settings.assistantAudioFocus) {
        void configureAssistantAudioRouting({
          enabled: true,
          preferBluetooth: settings.bluetoothAutoRoute,
        });
      }

      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastEmit = 0;
      let workerInFlight = false;
      const loop = (now: number) => {
        if (now - lastEmit >= 42 && !workerInFlight) {
          lastEmit = now;
          workerInFlight = true;
          analyser.getByteFrequencyData(data);
          void analyzeAudioBinsOffThread(data)
            .then((res) => {
              setAudioLevel(res.audioLevel);
              setBands(res.bands);
            })
            .finally(() => {
              workerInFlight = false;
            });
        }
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
    LISTENING: liveMicActive
      ? 'Visualisasi mikrofon aktif (Speech-to-text sim di Phase 1)'
      : 'Mendengarkan (Demo interaktif)...',
    TRANSCRIBING: 'Memproses transkrip preview...',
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
    void triggerHapticLight(reducedMotion);
    if (voiceState === 'IDLE' || voiceState === 'CANCELLED' || voiceState === 'ERROR') {
      if (!settings.micPermissionSimulated) {
        setVoiceState('PERMISSION_EXPLAINER');
        setAssistantSpeech('Mikrofon hanya diaktifkan saat Anda memulai NawakVoice.');
      } else {
        setVoiceState('LISTENING');
        setAssistantSpeech('Silakan berbicara — orb bereaksi terhadap audio mikrofon.');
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
      setAssistantSpeech('Sesi NawakVoice dijeda.');
      return;
    }

    if (voiceState === 'PAUSED') {
      setVoiceState('IDLE');
      setAssistantSpeech(t.voiceGreeting);
    }
  };

  const handleCancelVoice = () => {
    void triggerHapticLight(reducedMotion);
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
    setAssistantSpeech(
      'Simulasi: Suara tidak terdengar jelas. Silakan coba lagi atau gunakan input teks.'
    );
  };

  const scriptedSamples = [
    'Buatkan caption Instagram',
    'Buat aplikasi Android dengan login dan dashboard',
    'Buatkan PDF ringkasan',
    'Bangun website toko online',
    'Bantu saya',
  ];

  const activeAudioDevice =
    audioDevices.find((d) => d.id === selectedAudioDeviceId) ?? audioDevices[0];

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px))',
      }}
      className="flex-1 min-h-0 flex flex-col justify-between px-4 sm:px-6 py-3.5 pt-safe relative overflow-y-auto overflow-x-clip nawak-scroll-160hz"
    >
      {/* Subtle bottom atmospheric glow bound to active palette orb glow */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: 'var(--md-voice-orb-glow)' }}
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[520px] h-[280px] rounded-full blur-3xl opacity-35"
      />

      {/* Top Bar (solid surfaces to avoid backdrop-filter issues over WebGL canvas) */}
      <header className="relative z-10 w-full max-w-2xl mx-auto flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            setDrawerOpen(true);
          }}
          aria-label="Buka menu navigasi"
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="w-11 h-11 rounded-full border inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => {
            void refreshAudioDevices();
            setAudioSheetOpen((prev) => !prev);
          }}
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="px-3.5 py-2 rounded-full border text-xs font-medium flex items-center gap-2 m3-transition m3-pressable hover:bg-[var(--md-selected)] max-w-[230px]"
        >
          {activeAudioDevice?.type === 'bluetooth' ? (
            <Bluetooth className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--md-primary)' }} />
          ) : activeAudioDevice?.type === 'wired' ? (
            <Headphones className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--md-primary)' }} />
          ) : (
            <Speaker className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--md-primary)' }} />
          )}
          <span className="truncate font-semibold">
            {activeAudioDevice?.label || 'NawakVoice'}
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={async () => {
              const res = await enterInteractiveVoicePip();
              if (res.active) {
                showToast('NawakVoice aktif di Interactive Picture-in-Picture.');
              } else {
                showToast('Mode Picture-in-Picture tersedia di Android 17 atau browser desktop.');
              }
            }}
            aria-label="Masuk Picture-in-Picture"
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-11 h-11 rounded-full border inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            <PictureInPicture2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSpeakerOn((s) => !s);
              showToast(speakerOn ? 'Audio output dimatikan (Demo)' : 'Audio output aktif (Demo)');
            }}
            aria-label="Toggle audio output"
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: speakerOn ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
            }}
            className="w-11 h-11 rounded-full border inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Audio Output / Bluetooth Routing Sheet */}
      <AnimatePresence>
        {audioSheetOpen && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="relative z-20 w-full max-w-md mx-auto mt-2 p-3.5 rounded-2xl border shadow-lg space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Output Audio & Bluetooth (Android 17)</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void refreshAudioDevices()}
                  aria-label="Segarkan perangkat audio"
                  className="p-1.5 rounded-lg hover:bg-[var(--md-selected)]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAudioSheetOpen(false)}
                  aria-label="Tutup pemilih audio"
                  className="p-1.5 rounded-lg hover:bg-[var(--md-selected)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              {audioDevices.map((dev) => {
                const selected = dev.id === selectedAudioDeviceId;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => {
                      void selectAudioDevice(dev.id);
                      setAudioSheetOpen(false);
                    }}
                    style={{
                      backgroundColor: selected
                        ? 'var(--md-primary-container)'
                        : 'var(--md-surface-container)',
                      color: selected
                        ? 'var(--md-on-primary-container)'
                        : 'var(--md-on-surface)',
                    }}
                    className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-xs font-medium m3-transition"
                  >
                    <span className="flex items-center gap-2 truncate">
                      {dev.type === 'bluetooth' ? (
                        <Bluetooth className="w-4 h-4 shrink-0" />
                      ) : dev.type === 'wired' ? (
                        <Headphones className="w-4 h-4 shrink-0" />
                      ) : (
                        <Speaker className="w-4 h-4 shrink-0" />
                      )}
                      <span className="truncate">{dev.label}</span>
                    </span>
                    {selected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !settings.assistantAudioFocus;
                updateSettings({ assistantAudioFocus: next });
                void configureAssistantAudioRouting({
                  enabled: next,
                  preferBluetooth: settings.bluetoothAutoRoute,
                });
                showToast(
                  next
                    ? 'Fokus audio asisten (MODE_IN_COMMUNICATION) diaktifkan.'
                    : 'Fokus audio asisten dimatikan.'
                );
              }}
              style={{
                backgroundColor: 'var(--md-surface-container)',
                color: 'var(--md-on-surface-variant)',
              }}
              className="w-full px-3 py-2 rounded-xl text-[11px] flex items-center justify-between"
            >
              <span>Mode Audio Asisten (SCO / BLE)</span>
              <strong style={{ color: 'var(--md-primary)' }}>
                {settings.assistantAudioFocus ? 'Aktif' : 'Nonaktif'}
              </strong>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Interactive Voice-Reactive Orb & Transcript */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto flex flex-col items-center justify-center py-3 space-y-4 text-center">
        <VoiceOrb
          state={voiceState}
          size={orbSize}
          audioLevel={audioLevel}
          bands={bands}
          onPressOrb={handleMicOrOrbTap}
        />

        {/* Subtle reactive level meter */}
        {(voiceState === 'LISTENING' || voiceState === 'SPEAKING') && (
          <div className="flex items-center justify-center gap-1.5 h-5" aria-hidden="true">
            {[bands[0], (bands[0] + bands[1]) / 2, audioLevel, bands[1], bands[2]].map((val, i) => (
              <span
                key={i}
                className="w-1 rounded-full m3-transition"
                style={{
                  background:
                    'linear-gradient(to top, var(--md-voice-orb-base), var(--md-voice-orb-highlight))',
                  height: `${Math.max(5, Math.round((reducedMotion ? 0.35 : val) * 20))}px`,
                }}
              />
            ))}
          </div>
        )}

        {voiceState === 'PERMISSION_EXPLAINER' ? (
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full max-w-md p-5 rounded-3xl border space-y-4 text-left shadow-lg"
          >
            <div style={{ color: 'var(--md-primary)' }} className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <h2 className="font-display font-semibold text-base">Izin Mikrofon NawakVoice</h2>
            </div>
            <p
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs sm:text-sm leading-relaxed"
            >
              NawakVoice tidak pernah mengaktifkan mikrofon di latar belakang. Mikrofon hanya
              menggerakkan visualisasi orb pada Phase 1 (transkripsi suara & AI voice live belum
              terhubung). Anda juga dapat memakai perintah demo di bawah.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  updateSettings({ micPermissionSimulated: true });
                  setVoiceState('LISTENING');
                  setAssistantSpeech('Silakan berbicara — orb merespons audio mikrofon.');
                  const ok = await startLiveMicAnalysis();
                  if (!ok) {
                    showToast('Izin mikrofon ditolak/tidak tersedia; menjalankan mode reaktif demo.');
                  }
                }}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="flex-1 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap m3-transition m3-pressable"
              >
                Aktifkan Mikrofon
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSettings({ micPermissionSimulated: true });
                  runScriptedCommand('Buatkan caption Instagram untuk peluncuran produk');
                }}
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap m3-transition m3-pressable"
              >
                Mode Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  setVoiceState('IDLE');
                  setAssistantSpeech(t.voiceGreeting);
                }}
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="min-h-[44px] px-3 rounded-xl text-xs hover:bg-[var(--md-selected)]"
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
              <p
                style={{
                  backgroundColor: 'var(--md-primary-container)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-primary-container)',
                }}
                className="text-sm border rounded-2xl px-4 py-2.5 font-medium"
              >
                “{transcript}”
              </p>
            )}
          </div>
        )}

        {/* Routed Task Card */}
        <AnimatePresence>
          {routedResult && (
            <motion.div
              key="voice-routed-card"
              initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full max-w-md p-4 rounded-2xl border text-left space-y-3 shadow-sm"
            >
              <div
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="flex items-center justify-between text-xs"
              >
                <span>
                  Tujuan:{' '}
                  <strong style={{ color: 'var(--md-on-surface)' }}>
                    {routedResult.routing.destination === 'STUDIO'
                      ? 'NawakStudio'
                      : routedResult.routing.destination === 'NGOBROL'
                        ? 'NawakNgobrol'
                        : 'Klarifikasi'}
                  </strong>
                </span>
                <span className="font-mono">PREVIEW_ONLY</span>
              </div>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                {routedResult.routing.reason}
              </p>

              {routedResult.routing.requiresApproval && (
                <div
                  style={{
                    backgroundColor: 'var(--md-warning-container)',
                    color: 'var(--md-on-warning-container)',
                  }}
                  className="p-2.5 rounded-xl text-xs flex items-start gap-2"
                >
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
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable"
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
                          prompt: transcript || 'Project baru dari NawakVoice',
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
                    style={{
                      backgroundColor: 'var(--md-secondary-container)',
                      color: 'var(--md-on-secondary-container)',
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Buka di Studio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scripted Demo Triggers */}
        <div className="w-full max-w-lg space-y-2 pt-1">
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px]">
            Simulasi perintah cepat (Phase 1 preview) atau aktifkan mikrofon untuk visualisasi orb:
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
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[34px] px-3 rounded-xl border text-xs m3-transition m3-pressable hover:bg-[var(--md-selected)]"
              >
                “{cmd}”
              </button>
            ))}
            <button
              type="button"
              onClick={triggerSimulatedError}
              style={{
                backgroundColor: 'var(--md-error-container)',
                borderColor: 'var(--md-error)',
                color: 'var(--md-on-error-container)',
              }}
              className="min-h-[34px] px-3 rounded-xl border text-xs m3-transition m3-pressable"
            >
              Simulasi Error
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Controls */}
      <footer className="relative z-10 w-full max-w-md mx-auto pb-safe space-y-3">
        <AnimatePresence>
          {keyboardOpen && (
            <motion.form
              key="voice-keyboard-form"
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!keyboardInput.trim()) return;
                updateSettings({ micPermissionSimulated: true });
                stopAudioMonitoring();
                runScriptedCommand(keyboardInput.trim());
                setKeyboardInput('');
                setKeyboardOpen(false);
              }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="flex items-center gap-2 p-2 rounded-2xl border shadow-md"
            >
              <input
                type="text"
                autoFocus
                value={keyboardInput}
                onChange={(e) => setKeyboardInput(e.target.value)}
                placeholder="Ketik perintah untuk NawakVoice..."
                style={{ color: 'var(--md-on-surface)' }}
                className="flex-1 bg-transparent px-2.5 text-sm placeholder:opacity-60 focus:outline-none"
              />
              <button
                type="submit"
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[40px] px-4 rounded-xl text-xs font-medium m3-transition m3-pressable"
              >
                Kirim
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <div
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="text-center text-xs font-medium"
        >
          {stateLabelMap[voiceState]}
        </div>

        <div className="flex items-center justify-center gap-8">
          <button
            type="button"
            onClick={() => setKeyboardOpen((k) => !k)}
            aria-label="Input teks alternatif"
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              color: 'var(--md-on-surface)',
            }}
            className="w-12 h-12 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            <Keyboard className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleMicOrOrbTap}
            aria-label="Kontrol mikrofon utama"
            style={{
              backgroundColor:
                voiceState === 'PAUSED' ? 'var(--md-warning)' : 'var(--md-primary)',
              color: voiceState === 'PAUSED' ? 'var(--md-on-warning)' : 'var(--md-on-primary)',
              boxShadow:
                voiceState === 'LISTENING'
                  ? '0 0 0 8px var(--md-primary-container)'
                  : '0 8px 24px -6px var(--md-voice-orb-glow)',
            }}
            className="w-16 h-16 rounded-full inline-flex items-center justify-center m3-transition m3-pressable"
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
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              color: 'var(--md-on-surface)',
            }}
            className="w-12 h-12 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </footer>
    </div>
  );
};
