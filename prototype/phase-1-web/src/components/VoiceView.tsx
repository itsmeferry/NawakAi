import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Speaker,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { generateLocalAssistantPayload, routeIntent } from '../services/intentRouter';
import { useApp } from '../state/AppContext';
import type { RoutingResult, VoiceState } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import {
  configureAssistantAudioRouting,
  enterInteractiveVoicePip,
  speakAssistantText,
  stopAssistantSpeech,
  subscribeTtsStateEvents,
  triggerHapticLight,
} from '../utils/nativeBridge';
import { VoiceOrb } from './VoiceOrb';

function toSpokenSummary(raw: string): string {
  const cleaned = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\*\*|__|`|#>|•/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= 220) return cleaned;
  const cut = cleaned.slice(0, 220);
  const lastDot = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('?'), cut.lastIndexOf('!'));
  if (lastDot > 80) return cut.slice(0, lastDot + 1);
  return `${cut.trim()}…`;
}

export const VoiceView: React.FC = () => {
  const {
    activeLanguage,
    activeColorTheme,
    onboarding,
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
  const [handsFreeMode, setHandsFreeMode] = useState(false);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [keyboardInput, setKeyboardInput] = useState('');
  const [speakingLevel, setSpeakingLevel] = useState(0);
  const [speakingBands, setSpeakingBands] = useState<[number, number, number]>([0, 0, 0]);
  const [orbSize, setOrbSize] = useState(() => {
    if (typeof window === 'undefined') return 232;
    const h = window.innerHeight;
    const w = window.innerWidth;
    if (h < 680 || w < 360) return 188;
    if (h < 780) return 216;
    return 244;
  });

  const [routedResult, setRoutedResult] = useState<{
    routing: RoutingResult;
    conversationId?: string;
    projectId?: string;
    taskId?: string;
  } | null>(null);

  const voiceStateRef = useRef<VoiceState>('IDLE');
  voiceStateRef.current = voiceState;
  const speakerOnRef = useRef(speakerOn);
  speakerOnRef.current = speakerOn;
  const handsFreeRef = useRef(handsFreeMode);
  handsFreeRef.current = handsFreeMode;
  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const processVoiceQueryRef = useRef<(text: string) => void>(() => {});

  const {
    isDictating,
    liveTranscript,
    statusHint,
    barLevels,
    startDictation,
    stopToEdit,
    cancelDictation,
  } = useSpeechDictation({
    language: activeLanguage,
    reducedMotion,
    autoCommitSilenceMs: 1350,
    onStopCommit: (captured) => {
      if (!mountedRef.current) return;
      const clean = captured.trim();
      if (clean) {
        processVoiceQueryRef.current(clean);
      } else if (voiceStateRef.current === 'LISTENING') {
        setVoiceState('IDLE');
        setAssistantSpeech(t.voiceGreeting);
      }
    },
    onSendCommit: (captured) => {
      if (!mountedRef.current) return;
      const clean = captured.trim();
      if (clean) {
        processVoiceQueryRef.current(clean);
      }
    },
    onInfoToast: showToast,
  });

  const startListeningSession = useCallback(async () => {
    clearTimers();
    await stopAssistantSpeech();
    if (!mountedRef.current) return;
    updateSettings({ micPermissionSimulated: true });
    setRoutedResult(null);
    setTranscript('');
    setKeyboardOpen(false);
    setVoiceState('LISTENING');
    setAssistantSpeech(
      activeLanguage === 'en' ? 'Listening — speak naturally…' : 'Mendengarkan — silakan berbicara…'
    );
    if (settings.assistantAudioFocus) {
      void configureAssistantAudioRouting({
        enabled: true,
        preferBluetooth: settings.bluetoothAutoRoute,
      });
    }
    await startDictation();
  }, [
    activeLanguage,
    clearTimers,
    settings.assistantAudioFocus,
    settings.bluetoothAutoRoute,
    startDictation,
    updateSettings,
  ]);

  const processVoiceQuery = useCallback(
    (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;
      clearTimers();
      setRoutedResult(null);
      setTranscript(clean);
      setVoiceState('THINKING');
      setAssistantSpeech(
        activeLanguage === 'en' ? 'Thinking…' : 'Memahami permintaan Anda…'
      );

      const thinkTimer = window.setTimeout(() => {
        if (!mountedRef.current) return;
        const routing = routeIntent({ text: clean, originSurface: 'Voice' });

        let spokenReply = '';
        if (routing.destination === 'NEEDS_CLARIFICATION') {
          spokenReply =
            routing.clarificationPrompt ||
            'Apakah Anda ingin berdiskusi di NawakNgobrol atau membangun project di NawakStudio?';
          setRoutedResult({ routing });
        } else {
          const created = createRoutedTask({
            prompt: clean,
            originSurface: 'Voice',
            routing,
          });
          setRoutedResult({
            routing,
            conversationId: created.conversationId,
            projectId: created.projectId,
            taskId: created.taskId,
          });

          if (routing.requiresApproval) {
            spokenReply =
              'Permintaan ini memerlukan konfirmasi Anda sebelum aksi dijalankan.';
          } else if (routing.destination === 'STUDIO') {
            spokenReply =
              activeLanguage === 'en'
                ? 'Your NawakStudio project workspace is ready. Tap below to open it.'
                : 'Workspace NawakStudio sudah siap. Ketuk tombol di bawah untuk membukanya.';
          } else {
            const payload = generateLocalAssistantPayload({
              prompt: clean,
              nickname: onboarding.nickname,
              themeName: activeColorTheme.name,
            });
            spokenReply = toSpokenSummary(payload.content);
          }
        }

        setAssistantSpeech(spokenReply);

        if (speakerOnRef.current) {
          setVoiceState('SPEAKING');
          void speakAssistantText(spokenReply, activeLanguage === 'en' ? 'en-US' : 'id-ID').then(
            (res) => {
              if (!res.speaking && mountedRef.current && voiceStateRef.current === 'SPEAKING') {
                setVoiceState('IDLE');
              }
            }
          );
        } else {
          setVoiceState('IDLE');
        }
      }, 320);

      timersRef.current.push(thinkTimer);
    },
    [
      activeColorTheme.name,
      activeLanguage,
      clearTimers,
      createRoutedTask,
      onboarding.nickname,
    ]
  );

  processVoiceQueryRef.current = processVoiceQuery;

  // Listen to native Android & Web TTS completion events
  useEffect(() => {
    const unsub = subscribeTtsStateEvents((ttsState) => {
      if (!mountedRef.current) return;
      if (ttsState === 'SPEAKING') {
        if (voiceStateRef.current !== 'LISTENING') {
          setVoiceState('SPEAKING');
        }
      } else if (ttsState === 'IDLE' && voiceStateRef.current === 'SPEAKING') {
        if (handsFreeRef.current) {
          const resumeTimer = window.setTimeout(() => {
            if (mountedRef.current && voiceStateRef.current === 'IDLE') {
              void startListeningSession();
            }
          }, 260);
          timersRef.current.push(resumeTimer);
          setVoiceState('IDLE');
        } else {
          setVoiceState('IDLE');
        }
      }
    });
    return unsub;
  }, [startListeningSession]);

  // Keep orb sizing responsive on orientation / viewport resize
  useEffect(() => {
    mountedRef.current = true;
    const updateSize = () => {
      const h = window.innerHeight;
      const w = window.innerWidth;
      if (h < 680 || w < 360) setOrbSize(188);
      else if (h < 780) setOrbSize(216);
      else setOrbSize(244);
    };
    window.addEventListener('resize', updateSize);
    return () => {
      mountedRef.current = false;
      window.removeEventListener('resize', updateSize);
      clearTimers();
      cancelDictation();
      void stopAssistantSpeech();
    };
  }, [cancelDictation, clearTimers]);

  // Accept handoff draft text from other views
  useEffect(() => {
    if (draftComposerText.trim()) {
      setKeyboardInput(draftComposerText);
      setKeyboardOpen(true);
      setDraftComposerText('');
    }
  }, [draftComposerText, setDraftComposerText]);

  // Smooth cadence modulation while assistant is SPEAKING
  useEffect(() => {
    if (voiceState !== 'SPEAKING') {
      setSpeakingLevel(0);
      setSpeakingBands([0, 0, 0]);
      return;
    }
    if (reducedMotion) {
      setSpeakingLevel(0.36);
      setSpeakingBands([0.32, 0.42, 0.28]);
      return;
    }

    let phase = 0;
    let rafId = 0;
    let lastEmit = 0;
    const tick = (now: number) => {
      if (now - lastEmit >= 36) {
        lastEmit = now;
        phase += 0.24;
        const lvl =
          0.26 + Math.abs(Math.sin(phase)) * 0.44 + Math.abs(Math.cos(phase * 1.6)) * 0.22;
        setSpeakingLevel(Math.min(1, lvl));
        setSpeakingBands([
          Math.min(1, 0.18 + Math.abs(Math.sin(phase * 0.9)) * 0.65),
          Math.min(1, 0.24 + Math.abs(Math.sin(phase * 1.35 + 0.9)) * 0.68),
          Math.min(1, 0.18 + Math.abs(Math.cos(phase * 1.75)) * 0.62),
        ]);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [voiceState, reducedMotion]);

  // Derive live mic audio level & 3-band spread from useSpeechDictation barLevels
  const { orbAudioLevel, orbBands } = useMemo(() => {
    if (voiceState === 'SPEAKING') {
      return { orbAudioLevel: speakingLevel, orbBands: speakingBands };
    }
    if (!isDictating || barLevels.length === 0) {
      return { orbAudioLevel: 0, orbBands: [0, 0, 0] as [number, number, number] };
    }
    const avg = barLevels.reduce((acc, v) => acc + v, 0) / barLevels.length;
    const low = (barLevels[2] + barLevels[3] + barLevels[4]) / 3;
    const mid = (barLevels[6] + barLevels[7] + barLevels[8]) / 3;
    const high = (barLevels[10] + barLevels[11] + barLevels[12]) / 3;
    return {
      orbAudioLevel: Math.min(1, avg * 1.35),
      orbBands: [
        Math.min(1, low * 1.35),
        Math.min(1, mid * 1.35),
        Math.min(1, high * 1.35),
      ] as [number, number, number],
    };
  }, [barLevels, isDictating, speakingBands, speakingLevel, voiceState]);

  const handleOrbTap = () => {
    void triggerHapticLight(reducedMotion);
    // Barge-in: interrupt assistant TTS & immediately listen to user
    if (voiceState === 'SPEAKING') {
      void startListeningSession();
      return;
    }
    if (voiceState === 'LISTENING') {
      if (liveTranscript.trim()) {
        stopToEdit();
      } else {
        cancelDictation();
        setVoiceState('PAUSED');
        setAssistantSpeech(
          activeLanguage === 'en' ? 'Voice session paused.' : 'Sesi NawakVoice dijeda.'
        );
      }
      return;
    }
    if (voiceState === 'THINKING' || voiceState === 'ROUTING' || voiceState === 'WORKING') {
      return;
    }
    void startListeningSession();
  };

  const handleCenterMicTap = () => {
    void triggerHapticLight(reducedMotion);
    if (voiceState === 'LISTENING') {
      if (liveTranscript.trim()) {
        stopToEdit();
      } else {
        cancelDictation();
        setVoiceState('PAUSED');
        setAssistantSpeech(
          activeLanguage === 'en' ? 'Voice session paused.' : 'Sesi NawakVoice dijeda.'
        );
      }
      return;
    }
    if (voiceState === 'SPEAKING') {
      clearTimers();
      void stopAssistantSpeech();
      setVoiceState('PAUSED');
      return;
    }
    void startListeningSession();
  };

  const handleCloseOrReset = () => {
    void triggerHapticLight(reducedMotion);
    if (keyboardOpen) {
      setKeyboardOpen(false);
      return;
    }
    if (voiceState !== 'IDLE') {
      clearTimers();
      cancelDictation();
      void stopAssistantSpeech();
      setVoiceState('IDLE');
      setTranscript('');
      setRoutedResult(null);
      setAssistantSpeech(t.voiceGreeting);
      return;
    }
    navigate('ngobrol');
  };

  const statusBadgeText: Record<VoiceState, string> = {
    IDLE: activeLanguage === 'en' ? 'Ready' : 'Siap',
    PERMISSION_EXPLAINER: 'Mikrofon',
    LISTENING: 'Listening',
    TRANSCRIBING: 'Listening',
    THINKING: 'Thinking',
    ROUTING: 'Thinking',
    WORKING: 'Thinking',
    SPEAKING: 'Speaking',
    PAUSED: activeLanguage === 'en' ? 'Paused' : 'Dijeda',
    CANCELLED: activeLanguage === 'en' ? 'Ended' : 'Selesai',
    ERROR: 'Error',
  };

  const activeAudioDevice =
    audioDevices.find((d) => d.id === selectedAudioDeviceId) ?? audioDevices[0];

  const displayUserTranscript =
    voiceState === 'LISTENING' ? liveTranscript.trim() : transcript.trim();

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px))',
      }}
      className="flex-1 min-h-0 flex flex-col justify-between px-4 sm:px-6 py-3.5 pt-safe relative overflow-y-auto overflow-x-clip nawak-scroll-160hz"
    >
      {/* Subtle atmospheric aura aligned to theme */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: 'var(--md-voice-orb-glow)' }}
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full blur-3xl opacity-30"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full max-w-2xl mx-auto flex items-center justify-between gap-2 shrink-0">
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
          className="w-11 h-11 rounded-full border inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)] shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Live Status + Compact Audio Output Picker */}
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            style={{
              backgroundColor:
                voiceState === 'LISTENING' || voiceState === 'SPEAKING' || voiceState === 'THINKING'
                  ? 'var(--md-primary-container)'
                  : 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color:
                voiceState === 'LISTENING' || voiceState === 'SPEAKING' || voiceState === 'THINKING'
                  ? 'var(--md-on-primary-container)'
                  : 'var(--md-on-surface)',
            }}
            className="px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <span
              style={{
                backgroundColor:
                  voiceState === 'ERROR'
                    ? 'var(--md-error)'
                    : voiceState === 'LISTENING' ||
                        voiceState === 'SPEAKING' ||
                        voiceState === 'THINKING'
                      ? 'var(--md-primary)'
                      : 'var(--md-outline)',
              }}
              className={`w-2 h-2 rounded-full ${
                voiceState === 'LISTENING' || voiceState === 'SPEAKING' ? 'animate-pulse' : ''
              }`}
            />
            <span>{statusBadgeText[voiceState]}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              void refreshAudioDevices();
              setAudioSheetOpen((prev) => !prev);
            }}
            aria-label="Pilih perangkat output audio"
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="h-9 px-3 rounded-full border text-xs font-medium flex items-center gap-1.5 m3-transition m3-pressable hover:bg-[var(--md-selected)] max-w-[160px] min-w-0"
          >
            {activeAudioDevice?.type === 'bluetooth' ? (
              <Bluetooth className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--md-primary)' }} />
            ) : activeAudioDevice?.type === 'wired' ? (
              <Headphones className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--md-primary)' }} />
            ) : (
              <Speaker className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--md-primary)' }} />
            )}
            <span className="truncate">{activeAudioDevice?.label || 'Audio'}</span>
          </button>
        </div>

        {/* PiP & Speaker Output Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={async () => {
              const res = await enterInteractiveVoicePip();
              if (res.active) {
                showToast('NawakVoice aktif di Interactive Picture-in-Picture.');
              } else {
                showToast('Mode Picture-in-Picture tersedia di Android atau browser desktop.');
              }
            }}
            aria-label="Masuk Picture-in-Picture"
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="hidden sm:inline-flex w-11 h-11 rounded-full border items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            <PictureInPicture2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !speakerOn;
              setSpeakerOn(next);
              if (!next && voiceState === 'SPEAKING') {
                void stopAssistantSpeech();
                setVoiceState('IDLE');
              }
              showToast(next ? 'Suara jawaban aktif' : 'Suara jawaban dimatikan');
            }}
            aria-label="Toggle suara jawaban"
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

      {/* Audio Output / Hands-free Sheet */}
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
              <span className="text-xs font-semibold">Output Audio & Mode Suara</span>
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

            <div className="space-y-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const next = !handsFreeMode;
                  setHandsFreeMode(next);
                  showToast(
                    next
                      ? 'Mode Hands-Free aktif: otomatis mendengarkan lagi setelah jawaban selesai.'
                      : 'Mode Hands-Free dimatikan.'
                  );
                }}
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  color: 'var(--md-on-surface-variant)',
                }}
                className="w-full px-3 py-2 rounded-xl text-[11px] flex items-center justify-between"
              >
                <span>Percakapan Hands-Free Berlanjut</span>
                <strong style={{ color: 'var(--md-primary)' }}>
                  {handsFreeMode ? 'Aktif' : 'Nonaktif'}
                </strong>
              </button>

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
                      ? 'Fokus audio asisten (SCO / BLE) diaktifkan.'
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spacious Center HD Orb & Live Subtitles */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto flex flex-col items-center justify-center py-4 space-y-5 text-center">
        <VoiceOrb
          state={voiceState}
          size={orbSize}
          audioLevel={orbAudioLevel}
          bands={orbBands}
          onPressOrb={handleOrbTap}
        />

        {/* Subtle 5-bar voice reactive indicator */}
        <div className="flex items-center justify-center gap-1.5 h-5" aria-hidden="true">
          {(voiceState === 'LISTENING' || voiceState === 'SPEAKING') &&
            [
              orbBands[0],
              (orbBands[0] + orbBands[1]) / 2,
              orbAudioLevel,
              orbBands[1],
              orbBands[2],
            ].map((val, i) => (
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

        {/* Clean Concise Transcript & Spoken Reply Subtitles */}
        <div className="space-y-3 max-w-md w-full px-3">
          {displayUserTranscript && (
            <p
              style={{
                backgroundColor: 'var(--md-primary-container)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-primary-container)',
              }}
              className="text-sm border rounded-2xl px-4 py-2 font-medium inline-block max-w-full break-words"
            >
              “{displayUserTranscript}”
            </p>
          )}

          <h1
            style={{ color: 'var(--md-on-surface)' }}
            className="font-display text-lg sm:text-xl font-medium leading-relaxed text-balance"
          >
            {voiceState === 'LISTENING' && statusHint && !displayUserTranscript
              ? statusHint
              : assistantSpeech}
          </h1>
        </div>

        {/* Compact Routed Workspace Action Pill */}
        <AnimatePresence>
          {routedResult && (
            <motion.div
              key="voice-routed-pill"
              initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.97 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center justify-center gap-2 max-w-md px-2"
            >
              {routedResult.routing.requiresApproval && (
                <div
                  style={{
                    backgroundColor: 'var(--md-warning-container)',
                    color: 'var(--md-on-warning-container)',
                  }}
                  className="px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Perlu konfirmasi</span>
                </div>
              )}

              {(routedResult.routing.destination === 'NGOBROL' ||
                routedResult.routing.destination === 'NEEDS_CLARIFICATION') && (
                <button
                  type="button"
                  onClick={() => {
                    cancelDictation();
                    void stopAssistantSpeech();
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
                  className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm m3-transition m3-pressable"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Buka di Ngobrol
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {(routedResult.routing.destination === 'STUDIO' ||
                routedResult.routing.destination === 'NEEDS_CLARIFICATION') && (
                <button
                  type="button"
                  onClick={() => {
                    cancelDictation();
                    void stopAssistantSpeech();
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
                  className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm m3-transition m3-pressable"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Buka di Studio
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Clean Bottom Action Bar */}
      <footer className="relative z-10 w-full max-w-md mx-auto pb-safe space-y-3 shrink-0">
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
                const val = keyboardInput.trim();
                setKeyboardInput('');
                setKeyboardOpen(false);
                cancelDictation();
                void stopAssistantSpeech();
                processVoiceQuery(val);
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
                placeholder={
                  activeLanguage === 'en'
                    ? 'Type a message for NawakVoice…'
                    : 'Ketik perintah untuk NawakVoice…'
                }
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

        <div className="flex items-center justify-center gap-8">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              if (!keyboardOpen) {
                cancelDictation();
                void stopAssistantSpeech();
              }
              setKeyboardOpen((k) => !k);
            }}
            aria-label="Input teks cepat"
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
            onClick={handleCenterMicTap}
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
            onClick={handleCloseOrReset}
            aria-label="Tutup atau reset sesi suara"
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
