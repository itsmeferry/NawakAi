import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bluetooth,
  Check,
  CheckCircle2,
  Copy,
  Gauge,
  Headphones,
  Keyboard,
  Layers,
  Loader2,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Speaker,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAndroid17System } from '../hooks/useAndroid17System';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import {
  VOICE_PERSONAS,
  VoiceBargeInMonitor,
  VoiceSpeechQueue,
  detectVoiceMcpAction,
  getVoicePersonaConfig,
  streamVoiceReply,
} from '../services/voiceStreamEngine';
import { useApp } from '../state/AppContext';
import type {
  NawakMascotExpression,
  VoiceActionCardData,
  VoicePersonaId,
  VoiceState,
  VoiceTranscriptTurn,
} from '../types/nawakai';
import { COPY, SPEECH_LOCALES } from '../utils/i18n';
import {
  abandonNativeVoiceAudioFocus,
  configureAssistantAudioRouting,
  copyTextSafely,
  isNativeApp,
  launchNativeVoiceBubble,
  openQuickChatBubble,
  requestNativeVoiceAudioFocus,
  setNativeVoiceSessionActive,
  stopAssistantSpeech,
  subscribeVoiceHardwareEvents,
  triggerHapticLight,
} from '../utils/nativeBridge';
import { VoiceCalibrationDrawer } from './VoiceCalibrationDrawer';
import { VoiceOrb } from './VoiceOrb';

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
    setThemeMode,
    setAppColorTheme,
    checkForAppUpdates,
    executeMcpTool,
    saveVoiceExchangeToHistory,
    handoffVoiceToNgobrol,
    handoffVoiceToStudio,
    draftComposerText,
    setDraftComposerText,
    showToast,
    audioDevices,
    selectedAudioDeviceId,
    refreshAudioDevices,
    selectAudioDevice,
  } = useApp();

  const { audioOutputDevice } = useAndroid17System();
  const activeAudioRoute = useMemo(() => {
    const selected = audioDevices.find((d) => d.id === selectedAudioDeviceId) ?? audioDevices[0];
    if (selected?.type === 'bluetooth' || audioOutputDevice === 'bluetooth') {
      return {
        type: 'bluetooth' as const,
        label: selected?.type === 'bluetooth' ? selected.label : 'Bluetooth',
      };
    }
    if (selected?.type === 'wired' || audioOutputDevice === 'wired') {
      return {
        type: 'wired' as const,
        label: selected?.type === 'wired' ? selected.label : 'Wired',
      };
    }
    return {
      type: 'speaker' as const,
      label: 'Speaker',
    };
  }, [audioDevices, selectedAudioDeviceId, audioOutputDevice]);

  const t = COPY[activeLanguage];
  const activePersona = getVoicePersonaConfig(settings.voicePersona);
  const isNightPersona = settings.voicePersona === 'malam';

  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [expressionOverride, setExpressionOverride] = useState<NawakMascotExpression | null>(null);
  const [transcript, setTranscript] = useState('');
  const [assistantSpeech, setAssistantSpeech] = useState<string>(t.voiceGreeting);
  const [transcriptTurns, setTranscriptTurns] = useState<VoiceTranscriptTurn[]>([]);
  const [actionCard, setActionCard] = useState<VoiceActionCardData | null>(null);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [handsFreeMode, setHandsFreeMode] = useState(false);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [keyboardInput, setKeyboardInput] = useState('');
  const [speakingLevel, setSpeakingLevel] = useState(0);
  const [speakingBands, setSpeakingBands] = useState<[number, number, number]>([0, 0, 0]);
  const [orbSize, setOrbSize] = useState(() => {
    if (typeof window === 'undefined') return 216;
    const h = window.innerHeight;
    const w = window.innerWidth;
    if (h < 680 || w < 360) return 172;
    if (h < 780) return 198;
    return 224;
  });

  const voiceStateRef = useRef<VoiceState>('IDLE');
  voiceStateRef.current = voiceState;
  const speakerOnRef = useRef(speakerOn);
  speakerOnRef.current = speakerOn;
  const handsFreeRef = useRef(handsFreeMode);
  handsFreeRef.current = handsFreeMode;
  const turnsRef = useRef<VoiceTranscriptTurn[]>([]);
  turnsRef.current = transcriptTurns;
  const voiceConvIdRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const streamAbortRef = useRef<AbortController | null>(null);
  const speechQueueRef = useRef<VoiceSpeechQueue>(new VoiceSpeechQueue());
  const bargeInMonitorRef = useRef<VoiceBargeInMonitor>(new VoiceBargeInMonitor());
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const flashExpression = useCallback((expr: NawakMascotExpression, durationMs = 520) => {
    setExpressionOverride(expr);
    const tid = window.setTimeout(() => {
      if (mountedRef.current) setExpressionOverride(null);
    }, durationMs);
    timersRef.current.push(tid);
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
    autoCommitSilenceMs: 1250,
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
    onErrorState: (errMsg) => {
      if (!mountedRef.current) return;
      clearTimers();
      bargeInMonitorRef.current.stop();
      setVoiceState('ERROR');
      setTranscript('');
      setAssistantSpeech(errMsg);
      showToast(errMsg);
    },
    onInfoToast: showToast,
  });

  const cancelDictationRef = useRef(cancelDictation);
  cancelDictationRef.current = cancelDictation;

  const stopAllSpeechAndStreams = useCallback(async () => {
    bargeInMonitorRef.current.stop();
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    await speechQueueRef.current.stopImmediately();
  }, []);

  const startListeningSession = useCallback(async () => {
    clearTimers();
    await stopAllSpeechAndStreams();
    if (!mountedRef.current) return;
    updateSettings({ micPermissionSimulated: true });
    setTranscript('');
    setKeyboardOpen(false);
    setVoiceState('LISTENING');
    setAssistantSpeech(t.voiceListening);
    if (settings.assistantAudioFocus) {
      await requestNativeVoiceAudioFocus(true);
      void configureAssistantAudioRouting({
        enabled: true,
        preferBluetooth: settings.bluetoothAutoRoute,
      });
    }
    await startDictation();
  }, [
    clearTimers,
    settings.assistantAudioFocus,
    settings.bluetoothAutoRoute,
    startDictation,
    stopAllSpeechAndStreams,
    t.voiceListening,
    updateSettings,
  ]);

  const startListeningSessionRef = useRef(startListeningSession);
  startListeningSessionRef.current = startListeningSession;

  const handleBargeInTriggered = useCallback(() => {
    if (!mountedRef.current || voiceStateRef.current !== 'SPEAKING') return;
    void triggerHapticLight(reducedMotion);
    flashExpression('barge_in_surprised', 520);
    setAssistantSpeech(t.voiceBargeInHint);
    void startListeningSessionRef.current();
  }, [flashExpression, reducedMotion, t.voiceBargeInHint]);

  const startWebBargeInIfSupported = useCallback(() => {
    if (isNativeApp()) return;
    void bargeInMonitorRef.current.start(() => {
      handleBargeInTriggered();
    });
  }, [handleBargeInTriggered]);

  const processVoiceQuery = useCallback(
    async (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;
      clearTimers();
      await stopAllSpeechAndStreams();
      if (!mountedRef.current) return;

      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userTurnId = `vt-u-${Date.now()}`;
      const assistantTurnId = `vt-ai-${Date.now() + 1}`;
      const priorHistory = turnsRef.current.slice(-6).map((turn) => ({
        role: turn.role,
        content: turn.text,
      }));

      setTranscript(clean);
      setActionCard(null);
      setVoiceState('THINKING');
      setAssistantSpeech(t.voiceThinking);
      setTranscriptTurns((prev) => [
        ...prev.slice(-16),
        { id: userTurnId, role: 'user', text: clean, createdAt: nowTime },
      ]);

      const persona = getVoicePersonaConfig(settings.voicePersona);
      const effectiveRate = Math.max(
        0.72,
        Math.min(1.5, persona.ttsRate * (settings.speechRate || 1.0))
      );
      const locale = SPEECH_LOCALES[activeLanguage] || 'id-ID';

      const abortCtrl = new AbortController();
      streamAbortRef.current = abortCtrl;

      const mcpMatch = detectVoiceMcpAction(clean, activeLanguage);
      if (mcpMatch) {
        const cardId = `act-${Date.now()}`;
        setVoiceState('WORKING');
        setActionCard({
          id: cardId,
          toolId: mcpMatch.tool.id,
          toolName: mcpMatch.tool.name,
          status: 'running',
          title: mcpMatch.title,
          summary: mcpMatch.summary,
          targetRoute: mcpMatch.targetRoute,
          actionLabel: mcpMatch.actionLabel,
          a2aStage: 'agent-itsmefsw · MCP',
        });

        try {
          if (mcpMatch.shouldCheckUpdates) {
            await checkForAppUpdates(true);
          }
          if (mcpMatch.themeModeSwitch) {
            setThemeMode(mcpMatch.themeModeSwitch);
          }
          if (mcpMatch.paletteSwitch) {
            setAppColorTheme(mcpMatch.paletteSwitch);
          }
          if (mcpMatch.shouldOpenAudioSheet) {
            await refreshAudioDevices();
            setAudioSheetOpen(true);
          }
          if (mcpMatch.shouldLaunchBubble) {
            const launched = isNativeApp()
              ? await launchNativeVoiceBubble('NawakVoice', clean)
              : await openQuickChatBubble('NawakVoice', clean);
            if (!launched && !isNativeApp()) {
              showToast('App Bubble aktif di Android 17 (simulasi Web berhasil).');
            }
          }
          await executeMcpTool(mcpMatch.tool.id, { query: clean, surface: 'Voice' });

          if (!mountedRef.current || abortCtrl.signal.aborted) return;

          setActionCard({
            id: cardId,
            toolId: mcpMatch.tool.id,
            toolName: mcpMatch.tool.name,
            status: 'completed',
            title: mcpMatch.title,
            summary: mcpMatch.summary,
            targetRoute: mcpMatch.targetRoute,
            actionLabel: mcpMatch.actionLabel,
            a2aStage: 'Completed',
          });

          const confirmText =
            activeLanguage === 'en' ? mcpMatch.spokenConfirmEn : mcpMatch.spokenConfirmId;
          setAssistantSpeech(confirmText);
          setTranscriptTurns((prev) => [
            ...prev,
            { id: assistantTurnId, role: 'assistant', text: confirmText, createdAt: nowTime },
          ]);

          voiceConvIdRef.current = saveVoiceExchangeToHistory({
            conversationId: voiceConvIdRef.current,
            userText: clean,
            assistantText: confirmText,
            personaLabel: persona.label,
            routeLabel: `Voice MCP · ${mcpMatch.tool.name}`,
          });

          if (mcpMatch.shouldScaffoldStudio) {
            handoffVoiceToStudio(
              [...turnsRef.current, { id: assistantTurnId, role: 'assistant', text: confirmText, createdAt: nowTime }],
              clean
            );
            return;
          }

          if (speakerOnRef.current) {
            speechQueueRef.current.reset();
            speechQueueRef.current.configure({
              lang: locale,
              rate: effectiveRate,
              pitch: persona.ttsPitch,
              volume: persona.ttsVolume,
              onStart: () => {
                if (mountedRef.current) {
                  setVoiceState('SPEAKING');
                  startWebBargeInIfSupported();
                }
              },
              onDrain: () => {
                bargeInMonitorRef.current.stop();
                if (!mountedRef.current) return;
                if (voiceStateRef.current === 'SPEAKING') {
                  setVoiceState('IDLE');
                  if (handsFreeRef.current) {
                    const tid = window.setTimeout(() => {
                      if (mountedRef.current && voiceStateRef.current === 'IDLE') {
                        void startListeningSessionRef.current();
                      }
                    }, 240);
                    timersRef.current.push(tid);
                  }
                }
              },
            });
            speechQueueRef.current.enqueue(confirmText);
            speechQueueRef.current.markStreamComplete();
          } else {
            setVoiceState('IDLE');
          }
          return;
        } catch {
          if (!mountedRef.current) return;
          setActionCard({
            id: cardId,
            toolId: mcpMatch.tool.id,
            toolName: mcpMatch.tool.name,
            status: 'error',
            title: mcpMatch.title,
            summary: 'Gagal menjalankan aksi sistem.',
            a2aStage: 'Error',
          });
          setVoiceState('ERROR');
          return;
        }
      }

      // Standard conversational / reasoning stream with sentence-chunked TTS
      let startedSpeaking = false;
      speechQueueRef.current.reset();
      speechQueueRef.current.configure({
        lang: locale,
        rate: effectiveRate,
        pitch: persona.ttsPitch,
        volume: persona.ttsVolume,
        onStart: () => {
          if (mountedRef.current && !abortCtrl.signal.aborted) {
            setVoiceState('SPEAKING');
            startWebBargeInIfSupported();
          }
        },
        onDrain: () => {
          bargeInMonitorRef.current.stop();
          if (!mountedRef.current || abortCtrl.signal.aborted) return;
          if (voiceStateRef.current === 'SPEAKING') {
            setVoiceState('IDLE');
            if (settings.assistantAudioFocus) {
              void abandonNativeVoiceAudioFocus();
            }
            if (handsFreeRef.current) {
              const tid = window.setTimeout(() => {
                if (mountedRef.current && voiceStateRef.current === 'IDLE') {
                  void startListeningSessionRef.current();
                }
              }, 260);
              timersRef.current.push(tid);
            }
          }
        },
      });

      setTranscriptTurns((prev) => [
        ...prev,
        { id: assistantTurnId, role: 'assistant', text: '...', createdAt: nowTime },
      ]);

      try {
        const result = await streamVoiceReply({
          prompt: clean,
          history: priorHistory,
          personaId: persona.id,
          settings,
          language: activeLanguage,
          nickname: onboarding.nickname,
          themeName: activeColorTheme.name,
          signal: abortCtrl.signal,
          onDelta: (fullText) => {
            if (!mountedRef.current || abortCtrl.signal.aborted) return;
            setAssistantSpeech(fullText);
            setTranscriptTurns((prev) =>
              prev.map((turn) => (turn.id === assistantTurnId ? { ...turn, text: fullText } : turn))
            );
          },
          onSentenceChunk: (chunk) => {
            if (!mountedRef.current || abortCtrl.signal.aborted) return;
            if (speakerOnRef.current) {
              if (!startedSpeaking) {
                startedSpeaking = true;
                setVoiceState('SPEAKING');
                startWebBargeInIfSupported();
              }
              speechQueueRef.current.enqueue(chunk);
            }
          },
        });

        if (!mountedRef.current || abortCtrl.signal.aborted) return;

        const finalReply = result.fullText || assistantSpeech;
        setAssistantSpeech(finalReply);
        setTranscriptTurns((prev) =>
          prev.map((turn) => (turn.id === assistantTurnId ? { ...turn, text: finalReply } : turn))
        );

        voiceConvIdRef.current = saveVoiceExchangeToHistory({
          conversationId: voiceConvIdRef.current,
          userText: clean,
          assistantText: finalReply,
          personaLabel: persona.label,
          routeLabel: result.routeLabel,
        });

        if (speakerOnRef.current) {
          speechQueueRef.current.markStreamComplete();
          if (!startedSpeaking && !speechQueueRef.current.isBusy()) {
            setVoiceState('IDLE');
          }
        } else {
          setVoiceState('IDLE');
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        if (!mountedRef.current) return;
        bargeInMonitorRef.current.stop();
        setVoiceState('ERROR');
        setAssistantSpeech(
          activeLanguage === 'en'
            ? 'Could not stream voice reply. Tap the orb to try again.'
            : 'Maaf, gagal terhubung ke aliran suara. Ketuk orb untuk coba lagi.'
        );
      }
    },
    [
      activeColorTheme.name,
      activeLanguage,
      assistantSpeech,
      checkForAppUpdates,
      clearTimers,
      executeMcpTool,
      handoffVoiceToStudio,
      onboarding.nickname,
      refreshAudioDevices,
      saveVoiceExchangeToHistory,
      setAppColorTheme,
      setThemeMode,
      settings,
      showToast,
      startWebBargeInIfSupported,
      stopAllSpeechAndStreams,
      t.voiceThinking,
    ]
  );

  processVoiceQueryRef.current = processVoiceQuery;

  // Auto-scroll compact live transcript as words stream in
  useEffect(() => {
    const el = transcriptBoxRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [transcriptTurns, liveTranscript]);

  // Register Android 17 active voice session + MediaSession headset button toggle
  useEffect(() => {
    void setNativeVoiceSessionActive(true, settings.voicePersona);
    const unsubHardware = subscribeVoiceHardwareEvents({
      onHeadsetMicToggle: () => {
        if (!mountedRef.current) return;
        if (voiceStateRef.current === 'SPEAKING') {
          handleBargeInTriggered();
        } else if (voiceStateRef.current === 'LISTENING') {
          stopToEdit();
        } else {
          void startListeningSessionRef.current();
        }
      },
    });
    return () => {
      unsubHardware();
      void setNativeVoiceSessionActive(false);
    };
  }, [handleBargeInTriggered, settings.voicePersona, stopToEdit]);

  // Keep orb sizing responsive & strictly clean up streams/audio/VAD on unmount
  useEffect(() => {
    mountedRef.current = true;
    const updateSize = () => {
      const h = window.innerHeight;
      const w = window.innerWidth;
      if (h < 680 || w < 360) setOrbSize(172);
      else if (h < 780) setOrbSize(198);
      else setOrbSize(224);
    };
    window.addEventListener('resize', updateSize);
    return () => {
      mountedRef.current = false;
      window.removeEventListener('resize', updateSize);
      clearTimers();
      cancelDictationRef.current();
      void stopAllSpeechAndStreams();
      void abandonNativeVoiceAudioFocus();
    };
  }, [clearTimers, stopAllSpeechAndStreams]);

  // Accept handoff draft text from other views
  useEffect(() => {
    if (draftComposerText.trim()) {
      setKeyboardInput(draftComposerText);
      setKeyboardOpen(true);
      setDraftComposerText('');
    }
  }, [draftComposerText, setDraftComposerText]);

  // Smooth 120Hz cadence modulation while assistant is SPEAKING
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
      if (now - lastEmit >= 48) {
        lastEmit = now;
        phase += 0.28;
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
    // Natural Barge-in on tap during SPEAKING
    if (voiceState === 'SPEAKING') {
      handleBargeInTriggered();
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
      void stopAllSpeechAndStreams();
      void abandonNativeVoiceAudioFocus();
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
      void stopAllSpeechAndStreams();
      void abandonNativeVoiceAudioFocus();
      setVoiceState('IDLE');
      setTranscript('');
      setActionCard(null);
      setAssistantSpeech(t.voiceGreeting);
      return;
    }
    navigate('ngobrol');
  };

  const handleCopyTranscript = async () => {
    const content =
      transcriptTurns.length > 0
        ? transcriptTurns
            .map((turn) => `${turn.role === 'user' ? 'Kamu' : activePersona.label}: ${turn.text}`)
            .join('\n')
        : assistantSpeech;
    const ok = await copyTextSafely(content);
    if (ok) {
      void triggerHapticLight(reducedMotion);
      showToast(t.voiceTranscriptCopied);
    }
  };

  const isLiveActive =
    voiceState === 'LISTENING' ||
    voiceState === 'TRANSCRIBING' ||
    voiceState === 'THINKING' ||
    voiceState === 'ROUTING' ||
    voiceState === 'WORKING' ||
    voiceState === 'SPEAKING';

  const displayUserTranscript =
    voiceState === 'LISTENING' ? liveTranscript.trim() : transcript.trim();

  const surfacePalette = isNightPersona
    ? {
        bg: '#0E131D',
        fg: '#E3EAF8',
        muted: '#9AA9C6',
        cardBg: '#161D2B',
        cardBorder: 'rgba(148, 173, 224, 0.18)',
        pillBg: '#1B2436',
        pillActiveBg: '#283550',
        pillActiveFg: '#DCE8FF',
      }
    : {
        bg: 'var(--md-background)',
        fg: 'var(--md-on-background)',
        muted: 'var(--md-on-surface-variant)',
        cardBg: 'var(--md-surface-container-low)',
        cardBorder: 'var(--md-outline-variant)',
        pillBg: 'var(--md-surface-container)',
        pillActiveBg: 'var(--md-primary-container)',
        pillActiveFg: 'var(--md-on-primary-container)',
      };

  return (
    <div
      style={{
        backgroundColor: surfacePalette.bg,
        color: surfacePalette.fg,
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px))',
      }}
      className="flex-1 min-h-0 flex flex-col justify-between px-4 sm:px-6 py-3 pt-safe relative overflow-y-auto overflow-x-clip nawak-scroll-160hz"
    >
      {/* Atmospheric background glow (static gradient layer, not inside animated children) */}
      <div
        aria-hidden="true"
        style={{
          backgroundColor: isNightPersona ? 'rgba(99, 140, 232, 0.22)' : 'var(--md-voice-orb-glow)',
        }}
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[520px] h-[240px] rounded-full blur-3xl opacity-25"
      />

      {/* Minimal Top Bar + 3-Persona Pill Switcher */}
      <div className="relative z-10 w-full max-w-2xl mx-auto space-y-2.5 shrink-0">
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setDrawerOpen(true);
            }}
            aria-label={t.openNavMenu}
            style={{
              backgroundColor: surfacePalette.cardBg,
              borderColor: surfacePalette.cardBorder,
              color: surfacePalette.fg,
            }}
            className="w-11 h-11 rounded-full border inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Center Title + Live Sublabel */}
          <div className="flex flex-col items-center justify-center text-center select-none">
            <span className="font-display font-bold text-base leading-tight tracking-tight">
              NawakVoice
            </span>
            <div className="flex items-center justify-center gap-1.5 mt-0.5">
              <span
                style={{
                  backgroundColor: isLiveActive
                    ? isNightPersona
                      ? '#7BA8FF'
                      : 'var(--md-primary)'
                    : surfacePalette.muted,
                  opacity: isLiveActive ? 1 : 0.45,
                }}
                className={`w-1.5 h-1.5 rounded-full m3-transition ${
                  isLiveActive && !reducedMotion ? 'animate-pulse' : ''
                }`}
              />
              <span
                style={{
                  color: isLiveActive
                    ? isNightPersona
                      ? '#9EC0FF'
                      : 'var(--md-primary)'
                    : surfacePalette.muted,
                  opacity: isLiveActive ? 1 : 0.72,
                }}
                className="text-[11px] font-medium leading-none"
              >
                {isLiveActive ? `Live · ${activePersona.shortLabel}` : `${t.voiceReady} · ${activePersona.shortLabel}`}
              </span>
            </div>
          </div>

          {/* Speaker Toggle (tap mute/unmute, right-click or audio button opens Audio Output sheet) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                void refreshAudioDevices();
                setAudioSheetOpen((prev) => !prev);
              }}
              aria-label="Pengaturan output audio & hands-free"
              style={{
                backgroundColor: audioSheetOpen ? surfacePalette.pillActiveBg : surfacePalette.cardBg,
                borderColor: surfacePalette.cardBorder,
                color: audioSheetOpen ? surfacePalette.pillActiveFg : surfacePalette.fg,
              }}
              className="w-10 h-10 rounded-full border inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive shrink-0"
            >
              <Bluetooth className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                const next = !speakerOn;
                setSpeakerOn(next);
                if (!next && voiceState === 'SPEAKING') {
                  void stopAllSpeechAndStreams();
                  setVoiceState('IDLE');
                }
                showToast(next ? 'Suara jawaban aktif' : 'Suara jawaban dimatikan');
              }}
              aria-label="Toggle suara jawaban"
              style={{
                backgroundColor: surfacePalette.cardBg,
                borderColor: surfacePalette.cardBorder,
                color: speakerOn ? surfacePalette.fg : surfacePalette.muted,
              }}
              className="w-10 h-10 rounded-full border inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive shrink-0"
            >
              {speakerOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* 3 Voice Persona Segmented Switcher */}
        <div className="flex justify-center nawak-hide-in-pip">
          <div
            style={{
              backgroundColor: surfacePalette.pillBg,
              borderColor: surfacePalette.cardBorder,
            }}
            className="inline-flex items-center p-1 rounded-full border gap-1"
            role="radiogroup"
            aria-label="Pilih Persona NawakVoice"
          >
            {(['santai', 'fokus', 'malam'] as VoicePersonaId[]).map((pid) => {
              const p = VOICE_PERSONAS[pid];
              const selected = settings.voicePersona === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    updateSettings({ voicePersona: pid });
                    showToast(
                      `${p.label}: ${activeLanguage === 'en' ? p.descriptionEn : p.descriptionId}`
                    );
                  }}
                  style={
                    selected
                      ? {
                          backgroundColor: surfacePalette.pillActiveBg,
                          color: surfacePalette.pillActiveFg,
                        }
                      : { color: surfacePalette.muted }
                  }
                  className={`min-h-[32px] px-3 rounded-full text-xs inline-flex items-center gap-1.5 m3-transition m3-pressable ${
                    selected ? 'font-semibold shadow-xs' : 'font-medium'
                  }`}
                >
                  {pid === 'santai' && <Sparkles className="w-3 h-3" />}
                  {pid === 'fokus' && <Zap className="w-3 h-3" />}
                  {pid === 'malam' && <Moon className="w-3 h-3" />}
                  <span>{p.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Audio Output / Hands-free Sheet */}
      <AnimatePresence>
        {audioSheetOpen && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            style={{
              backgroundColor: surfacePalette.cardBg,
              borderColor: surfacePalette.cardBorder,
              color: surfacePalette.fg,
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
                  className="p-1.5 rounded-lg nawak-row-interactive"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAudioSheetOpen(false)}
                  aria-label="Tutup pemilih audio"
                  className="p-1.5 rounded-lg nawak-row-interactive"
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
                        ? surfacePalette.pillActiveBg
                        : surfacePalette.pillBg,
                      color: selected ? surfacePalette.pillActiveFg : surfacePalette.fg,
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
                  backgroundColor: surfacePalette.pillBg,
                  color: surfacePalette.muted,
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
                  backgroundColor: surfacePalette.pillBg,
                  color: surfacePalette.muted,
                }}
                className="w-full px-3 py-2 rounded-xl text-[11px] flex items-center justify-between"
              >
                <span>Mode Audio Asisten (SCO / BLE)</span>
                <strong style={{ color: 'var(--md-primary)' }}>
                  {settings.assistantAudioFocus ? 'Aktif' : 'Nonaktif'}
                </strong>
              </button>

              {isNativeApp() && (
                <button
                  type="button"
                  onClick={() => {
                    void launchNativeVoiceBubble('NawakVoice', 'Ketuk untuk mulai berbicara');
                    setAudioSheetOpen(false);
                  }}
                  style={{
                    backgroundColor: surfacePalette.pillBg,
                    color: surfacePalette.fg,
                  }}
                  className="w-full px-3 py-2 rounded-xl text-[11px] font-medium flex items-center justify-between"
                >
                  <span>Buka App Bubble Android 17</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Pastel Plasma Orb, 8 Mascot Expressions, Action Card & Compact Live Transcript */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto flex flex-col items-center justify-center py-2.5 space-y-3.5 text-center">
        {/* Android 17 Audio / Bluetooth Output Status Badge */}
        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            void refreshAudioDevices();
            setAudioSheetOpen((prev) => !prev);
          }}
          aria-label={`Output audio aktif: ${activeAudioRoute.label}`}
          style={{
            backgroundColor:
              activeAudioRoute.type === 'bluetooth'
                ? surfacePalette.pillActiveBg
                : surfacePalette.pillBg,
            borderColor: surfacePalette.cardBorder,
            color:
              activeAudioRoute.type === 'bluetooth'
                ? surfacePalette.pillActiveFg
                : surfacePalette.muted,
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold tracking-tight m3-transition m3-pressable touch-manipulation"
        >
          {activeAudioRoute.type === 'bluetooth' ? (
            <Bluetooth className="w-3.5 h-3.5 shrink-0" />
          ) : activeAudioRoute.type === 'wired' ? (
            <Headphones className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Speaker className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="truncate max-w-[180px]">{activeAudioRoute.label}</span>
        </button>

        <VoiceOrb
          state={voiceState}
          personaId={settings.voicePersona}
          expressionOverride={expressionOverride}
          nightMode={isNightPersona}
          size={orbSize}
          audioLevel={orbAudioLevel}
          bands={orbBands}
          onPressOrb={handleOrbTap}
        />

        {/* Subtle 5-bar voice reactive indicator (GPU transform: scaleY only) */}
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
                className="w-1 h-5 rounded-full origin-bottom nawak-gpu-layer"
                style={{
                  background: isNightPersona
                    ? 'linear-gradient(to top, #5B83D9, #A4C2FF)'
                    : 'linear-gradient(to top, var(--md-voice-orb-base), var(--md-voice-orb-highlight))',
                  transform: `scaleY(${Math.max(0.22, reducedMotion ? 0.45 : val)})`,
                  transition: reducedMotion ? 'none' : 'transform 70ms linear',
                }}
              />
            ))}
        </div>

        {/* Interactive Voice-to-Action MCP Card */}
        <AnimatePresence>
          {actionCard && (
            <motion.div
              key={actionCard.id}
              initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.97 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: surfacePalette.cardBg,
                borderColor: surfacePalette.cardBorder,
                color: surfacePalette.fg,
              }}
              className="w-full max-w-md rounded-2xl border p-3 text-left flex items-center justify-between gap-3 shadow-xs"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  style={{
                    backgroundColor: surfacePalette.pillActiveBg,
                    color: surfacePalette.pillActiveFg,
                  }}
                  className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 mt-0.5"
                >
                  {actionCard.status === 'running' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : actionCard.status === 'error' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono opacity-75 truncate">
                    {actionCard.a2aStage} · {actionCard.toolName}
                  </div>
                  <div className="text-xs font-semibold truncate">{actionCard.title}</div>
                  <div
                    style={{ color: surfacePalette.muted }}
                    className="text-[11px] line-clamp-1 mt-0.5"
                  >
                    {actionCard.summary}
                  </div>
                </div>
              </div>
              {actionCard.targetRoute && (
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    navigate(actionCard.targetRoute!);
                  }}
                  style={{
                    backgroundColor: surfacePalette.pillActiveBg,
                    color: surfacePalette.pillActiveFg,
                  }}
                  className="min-h-[32px] px-3 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 m3-pressable"
                >
                  <span>{actionCard.actionLabel || t.voiceOpenResult}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Subtitle & 2-3 Line Auto-Scrolling Interactive Transcript */}
        <div className="space-y-2.5 max-w-md w-full px-1">
          {displayUserTranscript && (
            <p
              style={{
                backgroundColor: surfacePalette.pillActiveBg,
                borderColor: surfacePalette.cardBorder,
                color: surfacePalette.pillActiveFg,
              }}
              className="text-xs sm:text-sm border rounded-2xl px-3.5 py-1.5 font-medium inline-block max-w-full break-words"
            >
              “{displayUserTranscript}”
            </p>
          )}

          {transcriptTurns.length > 0 ? (
            <div
              style={{
                backgroundColor: surfacePalette.cardBg,
                borderColor: surfacePalette.cardBorder,
              }}
              className="rounded-2xl border p-2.5 text-left space-y-2"
            >
              <div
                ref={transcriptBoxRef}
                onClick={() => void handleCopyTranscript()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void handleCopyTranscript();
                  }
                }}
                aria-label="Salin transkrip percakapan suara"
                className="max-h-[78px] overflow-y-auto space-y-1.5 pr-1 cursor-pointer nawak-scroll-160hz"
              >
                {transcriptTurns.slice(-6).map((turn) => (
                  <div key={turn.id} className="text-xs leading-relaxed">
                    <span
                      style={{
                        color:
                          turn.role === 'user'
                            ? isNightPersona
                              ? '#8FB5FF'
                              : 'var(--md-primary)'
                            : surfacePalette.muted,
                      }}
                      className="font-semibold mr-1.5"
                    >
                      {turn.role === 'user' ? 'Kamu:' : `${activePersona.shortLabel}:`}
                    </span>
                    <span style={{ color: surfacePalette.fg }}>{turn.text}</span>
                  </div>
                ))}
              </div>

              <div
                style={{ borderColor: surfacePalette.cardBorder }}
                className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t"
              >
                <button
                  type="button"
                  onClick={() => void handleCopyTranscript()}
                  style={{ color: surfacePalette.muted }}
                  className="min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 nawak-row-interactive"
                >
                  <Copy className="w-3 h-3" />
                  <span>{t.copyContent}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      cancelDictation();
                      void stopAllSpeechAndStreams();
                      handoffVoiceToNgobrol(voiceConvIdRef.current, transcriptTurns);
                    }}
                    style={{
                      backgroundColor: surfacePalette.pillActiveBg,
                      color: surfacePalette.pillActiveFg,
                    }}
                    className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 m3-pressable"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>{t.voiceContinueNgobrol}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      cancelDictation();
                      void stopAllSpeechAndStreams();
                      handoffVoiceToStudio(transcriptTurns, transcript);
                    }}
                    style={{
                      backgroundColor: surfacePalette.pillBg,
                      color: surfacePalette.fg,
                    }}
                    className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 m3-pressable"
                  >
                    <Layers className="w-3 h-3" />
                    <span>{t.voiceSendStudio}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <h1
              style={{ color: surfacePalette.fg }}
              className="font-display text-base sm:text-lg font-medium leading-relaxed text-balance px-2"
            >
              {voiceState === 'LISTENING' && statusHint && !displayUserTranscript
                ? statusHint
                : assistantSpeech}
            </h1>
          )}

          {isNightPersona && (
            <p
              style={{ color: surfacePalette.muted }}
              className="text-[11px] opacity-80 nawak-hide-in-pip"
            >
              {t.voiceNightModeHint}
            </p>
          )}
        </div>
      </main>

      {/* Clean Bottom Action Bar */}
      <footer className="relative z-10 w-full max-w-md mx-auto pb-safe space-y-2.5 shrink-0">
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
                void processVoiceQuery(val);
              }}
              style={{
                backgroundColor: surfacePalette.cardBg,
                borderColor: surfacePalette.cardBorder,
              }}
              className="flex items-center gap-2 p-2 rounded-2xl border shadow-md"
            >
              <div className="relative flex-1 min-w-0">
                {!keyboardInput && (
                  <span
                    aria-hidden="true"
                    style={{ color: surfacePalette.muted, opacity: 0.65 }}
                    className="pointer-events-none absolute inset-y-0 left-2.5 right-2.5 flex items-center text-sm"
                  >
                    <span className="block w-full whitespace-nowrap overflow-hidden text-ellipsis">
                      {t.voicePlaceholder}
                    </span>
                  </span>
                )}
                <input
                  type="text"
                  autoFocus
                  value={keyboardInput}
                  onChange={(e) => setKeyboardInput(e.target.value)}
                  aria-label={t.voicePlaceholder}
                  style={{ color: surfacePalette.fg }}
                  className="relative z-10 w-full bg-transparent px-2.5 py-1.5 text-sm focus:outline-none"
                />
              </div>
              <button
                type="submit"
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[40px] px-4 rounded-xl text-xs font-medium m3-transition m3-pressable shrink-0"
              >
                {t.sendLabel}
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
                void stopAllSpeechAndStreams();
              }
              setKeyboardOpen((k) => !k);
            }}
            aria-label="Input teks cepat"
            style={{
              backgroundColor: surfacePalette.pillBg,
              color: surfacePalette.fg,
            }}
            className="w-12 h-12 rounded-full inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive"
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
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setCalibrationOpen(true);
            }}
            aria-label="Kalibrasi dan QA NawakVoice"
            style={{
              backgroundColor: surfacePalette.pillBg,
              color: surfacePalette.fg,
            }}
            className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive"
          >
            <Gauge className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleCloseOrReset}
            aria-label="Tutup atau reset sesi suara"
            style={{
              backgroundColor: surfacePalette.pillBg,
              color: surfacePalette.fg,
            }}
            className="w-12 h-12 rounded-full inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </footer>

      <VoiceCalibrationDrawer
        open={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
      />
    </div>
  );
};
