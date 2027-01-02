import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  autoResizeComposerTextarea,
  handleComposerKeyDown,
  resetComposerTextareaHeight,
} from '../utils/composerKeyHandler';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Bluetooth,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Headphones,
  Keyboard,
  Layers,
  Loader2,
  Menu,
  MessageSquare,
  Mic,
  MoreVertical,
  Pause,
  Play,
  RefreshCw,
  Settings,
  Speaker,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import {
  VoiceBargeInMonitor,
  VoiceSpeechQueue,
  detectVoiceMcpAction,
  getVoicePersonaConfig,
  getVoicePresetConfig,
  streamVoiceReply,
  summarizeForSpeech,
  voiceAutoCommitSilenceMs,
} from '../services/voiceStreamEngine';
import { detectVoiceTask } from '../services/voiceTaskEngine';
import { warmUpServer } from '../services/bffClient';
import { routeIntent } from '../services/intentRouter';
import {
  buildVoiceInterviewInstruction,
  detectVoiceInterviewSignal,
} from '../services/voiceInterview';
import { sendChatViaOmniRoute } from '../services/omnirouteService';
import { useApp } from '../state/AppContext';
import type {
  NawakMascotExpression,
  VoiceActionCardData,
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
  speakAssistantText,
  stopAssistantSpeech,
  subscribeTtsStateEvents,
  subscribeVoiceHardwareEvents,
  triggerHapticLight,
} from '../utils/nativeBridge';
import { CameraCaptureModal } from './CameraCaptureModal';
import { LiveCameraSheet } from './LiveCameraSheet';
import { MediaLightboxViewer, type LightboxMediaPayload } from './MediaLightboxViewer';
import { VoiceCalibrationDrawer } from './VoiceCalibrationDrawer';
import { VoiceOrb } from './VoiceOrb';
import { chunkSubtitle, deriveVoiceThemeVars, detectVoiceIntent, resolveVoicePalette, stageWordDelayMs, subtitleChunkIndexForWord, subtitleHeadlineSizeClass, thinkingChain, voiceGreeting, type ThinkingStep } from '../services/voiceExpression';
import { voiceCombo } from '../services/voiceCharacters';
import { VoiceSettingsModal } from './VoiceSettingsSheet';

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function estimateSpeechSeconds(text: string, rate: number): number {
  const cleanLen = text.replace(/```[\s\S]*?```/g, ' ').trim().length;
  return Math.max(2, Math.round(cleanLen / (12.5 * Math.max(0.7, rate))));
}

export const VoiceView: React.FC = () => {
  const {
    activeLanguage,
    activeColorTheme,
    onboarding,
    reducedMotion,
    navigate,
    setDrawerOpen,
    registerBackInterceptor,
    settings,
    updateSettings,
    setThemeMode,
    setAppColorTheme,
    checkForAppUpdates,
    executeMcpTool,
    saveVoiceExchangeToHistory,
    addLibraryItem,
    handoffVoiceToNgobrol,
    handoffVoiceToStudio,
    draftComposerText,
    setDraftComposerText,
    audioDevices,
    selectedAudioDeviceId,
    refreshAudioDevices,
    selectAudioDevice,
    startAgentTask,
    createStudioProject,
    reportAgentTaskEvent,
    registerAgentTaskAbort,
  } = useApp();

  const t = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';
  const activePersona = getVoicePersonaConfig(settings.voicePersona);
  const isNightPersona = settings.voicePersona === 'malam';

  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [livePhase, setLivePhase] = useState<'idle' | 'connecting' | 'connected'>('idle');
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [expressionOverride, setExpressionOverride] = useState<NawakMascotExpression | null>(null);
  const [transcript, setTranscript] = useState('');
  const [assistantSpeech, setAssistantSpeech] = useState<string>(t.voiceGreeting);
  const [transcriptTurns, setTranscriptTurns] = useState<VoiceTranscriptTurn[]>([]);
  const [actionCard, setActionCard] = useState<VoiceActionCardData | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<LightboxMediaPayload | null>(null);
  // Mode interview NawakVoice: aktif sesudah perintah latihan wawancara,
  // satu pertanyaan suara sekali jalan + umpan balik/skor tiap jawaban.
  const [interviewActive, setInterviewActive] = useState(false);
  const interviewActiveRef = useRef(false);
  const interviewQuestionRef = useRef(0);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [handsFreeMode, setHandsFreeMode] = useState(false);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [liveCameraOpen, setLiveCameraOpen] = useState(false);
  const [cameraAttachment, setCameraAttachment] = useState<{
    name: string;
    previewUrl: string;
    summary: string;
  } | null>(null);
  const [inlineFeedback, setInlineFeedback] = useState<string | null>(null);
  const [voiceFallbackNotice, setVoiceFallbackNotice] = useState<string | null>(null);
  const inlineFeedbackTimerRef = useRef<number | null>(null);
  const flashInlineFeedback = useCallback((msg: string) => {
    setInlineFeedback(msg);
    if (inlineFeedbackTimerRef.current) window.clearTimeout(inlineFeedbackTimerRef.current);
    inlineFeedbackTimerRef.current = window.setTimeout(() => setInlineFeedback(null), 2400);
  }, []);
  useEffect(() => {
    return () => {
      if (inlineFeedbackTimerRef.current) window.clearTimeout(inlineFeedbackTimerRef.current);
    };
  }, []);
  // Fallback suara wajib jujur di semua jalur (sapaan, tugas, jawaban):
  // kuota habis disebut apa adanya, giliran berikut dicoba lagi.
  const notifyVoiceFallback = useCallback(
    (_mode: string, reason?: 'quota' | 'unavailable') => {
      setVoiceFallbackNotice(
        reason === 'quota'
          ? isEn ? 'Official voice quota exhausted — device voice in use, retrying each turn.' : 'Kuota suara resmi habis — memakai suara perangkat, dicoba lagi tiap giliran.'
          : isEn ? 'Generated voice unavailable — device voice in use, retrying each turn.' : 'Suara generated tidak tersedia — memakai suara perangkat, dicoba lagi tiap giliran.'
      );
      flashInlineFeedback(
        reason === 'quota'
          ? isEn
            ? 'Official voice quota is exhausted, using the device voice for this turn. It will retry next turn.'
            : 'Kuota suara resmi sedang habis, giliran ini memakai suara perangkat. Giliran berikut dicoba lagi.'
          : isEn
            ? 'Generated voice unavailable, using the device voice for this turn. It will retry next turn.'
            : 'Suara generated tidak tersedia, giliran ini memakai suara perangkat. Giliran berikut dicoba lagi.'
      );
    },
    [flashInlineFeedback, isEn]
  );
  const [composerInput, setComposerInput] = useState('');
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [speakingLevel, setSpeakingLevel] = useState(0);
  const [speakingBands, setSpeakingBands] = useState<[number, number, number]>([0, 0, 0]);
  const [playingTurnId, setPlayingTurnId] = useState<string | null>(null);
  const [playElapsedSec, setPlayElapsedSec] = useState(0);
  const [playTotalSec, setPlayTotalSec] = useState(4);
  const [menuOpenTurnId, setMenuOpenTurnId] = useState<string | null>(null);
  const [transcriptExpanded, setTranscriptExpanded] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [thinkingStep, setThinkingStep] = useState<ThinkingStep | null>(null);
  const [thinkingSide, setThinkingSide] = useState<'left' | 'right'>('right');
  const [orbSize, setOrbSize] = useState(() => {
    if (typeof window === 'undefined') return 320;
    return Math.max(220, Math.min(window.innerWidth * 0.8, window.innerHeight * 0.44, 360));
  });

  const voiceStateRef = useRef<VoiceState>('IDLE');
  voiceStateRef.current = voiceState;
  const speakerOnRef = useRef(speakerOn);
  speakerOnRef.current = speakerOn;
  const handsFreeRef = useRef(handsFreeMode);
  handsFreeRef.current = handsFreeMode;
  const turnsRef = useRef<VoiceTranscriptTurn[]>([]);
  turnsRef.current = transcriptTurns;
  const cameraAttachmentRef = useRef(cameraAttachment);
  cameraAttachmentRef.current = cameraAttachment;
  const voiceConvIdRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const streamAbortRef = useRef<AbortController | null>(null);
  const speechQueueRef = useRef<VoiceSpeechQueue>(new VoiceSpeechQueue());
  const bargeInMonitorRef = useRef<VoiceBargeInMonitor>(new VoiceBargeInMonitor());
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);
  const actionCardRef = useRef<HTMLDivElement | null>(null);
  const entryGreetingStartedRef = useRef(false);
  const cameraFallbackInputRef = useRef<HTMLInputElement | null>(null);
  const playingTurnIdRef = useRef<string | null>(null);
  playingTurnIdRef.current = playingTurnId;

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

  const processVoiceQueryRef = useRef<(text: string, cameraOverride?: string) => void>(() => {});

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
    autoCommitSilenceMs: voiceAutoCommitSilenceMs(settings.voiceActivationMode),
    activationMode: settings.voiceActivationMode ?? 'default',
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
      setLivePhase('idle');
      setTranscript('');
      setAssistantSpeech(errMsg);
      flashInlineFeedback(errMsg);
    },
    onInfoToast: flashInlineFeedback,
  });

  const cancelDictationRef = useRef(cancelDictation);
  cancelDictationRef.current = cancelDictation;

  const stopAllSpeechAndStreams = useCallback(async () => {
    bargeInMonitorRef.current.stop();
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    setPlayingTurnId(null);
    await speechQueueRef.current.stopImmediately();
  }, []);

  const startListeningSession = useCallback(async () => {
    // Jaga server tetap hangat antar-giliran (cooldown warmUpServer
    // mencegah ping berlebihan); cold start tetap batas hosting.
    void warmUpServer();
    clearTimers();
    await stopAllSpeechAndStreams();
    if (!mountedRef.current) return;
    updateSettings({ micPermissionSimulated: true });
    setTranscript('');
    setVoiceState('LISTENING');
    setLivePhase((prev) => (prev === 'connected' ? 'connected' : 'connecting'));
    const connTid = window.setTimeout(() => {
      if (mountedRef.current) {
        setLivePhase('connected');
      }
    }, 420);
    timersRef.current.push(connTid);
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

  const computeEffectiveSpeechParams = useCallback(() => {
    const persona = getVoicePersonaConfig(settings.voicePersona);
    const preset = getVoicePresetConfig(settings.voicePreset);
    const combo = voiceCombo(settings.voicePreset, settings.voicePersona);
    const effectiveRate = Math.max(
      0.72,
      Math.min(1.5, combo.rate * (settings.speechRate || 1.0))
    );
    const effectivePitch = Math.max(0.75, Math.min(1.35, combo.pitch));
    const locale = SPEECH_LOCALES[activeLanguage] || 'id-ID';
    return { persona, preset, combo, effectiveRate, effectivePitch, locale };
  }, [activeLanguage, settings.speechRate, settings.voicePersona, settings.voicePreset]);

  const processVoiceQuery = useCallback(
    async (spokenText: string, cameraOverride?: string) => {
      const clean = spokenText.trim();
      if (!clean) return;
      clearTimers();
      await stopAllSpeechAndStreams();
      if (!mountedRef.current) return;

      const activeCamContext = cameraOverride ?? cameraAttachmentRef.current?.summary;
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userTurnId = `vt-u-${Date.now()}`;
      const assistantTurnId = `vt-ai-${Date.now() + 1}`;
      const interviewSignal = detectVoiceInterviewSignal(clean);
      const interviewEnding = interviewActiveRef.current && interviewSignal === 'end';
      const interviewStarting = !interviewActiveRef.current && interviewSignal === 'start';
      if (interviewStarting) {
        interviewActiveRef.current = true;
        interviewQuestionRef.current = 1;
        setInterviewActive(true);
      }
      const interviewTurn = interviewActiveRef.current;
      const interviewInstruction = interviewTurn
        ? buildVoiceInterviewInstruction({
            questionNumber: interviewQuestionRef.current,
            ending: interviewEnding,
          })
        : undefined;
      if (interviewTurn && !interviewEnding) interviewQuestionRef.current += 1;
      // Interview butuh konteks lebih panjang agar penilaian nyambung.
      const priorHistory = turnsRef.current
        .slice(interviewTurn ? -16 : -6)
        .map((turn) => ({
          role: turn.role,
          content: turn.text,
        }));

      setTranscript(clean);
      setActionCard(null);
      setVoiceState('THINKING');
      setLivePhase((prev) => (prev === 'idle' ? 'connected' : prev));
      const intent = detectVoiceIntent(clean);
      setThinkingSide((prev) => (prev === 'right' ? 'left' : 'right'));
      const chain = thinkingChain(settings.voiceThinkingLevel, intent);
      setThinkingStep(chain[0]);
      setAssistantSpeech(chain[0].label);
      let chainDelay = 0;
      chain.slice(1).forEach((step) => {
        chainDelay += step.holdMs;
        const tid = window.setTimeout(() => {
          if (mountedRef.current && voiceStateRef.current === 'THINKING') {
            setThinkingStep(step);
            setAssistantSpeech(step.label);
          }
        }, chainDelay);
        timersRef.current.push(tid);
      });
      setTranscriptTurns((prev) => [
        ...prev.slice(-16),
        { id: userTurnId, role: 'user', text: clean, createdAt: nowTime },
      ]);

      const { persona, effectiveRate, effectivePitch, locale } = computeEffectiveSpeechParams();

      const abortCtrl = new AbortController();
      streamAbortRef.current = abortCtrl;

      // ── Eksekusi tugas NawakVoice ──────────────────────────────────
      // Perintah kerja (buat gambar/video/PDF, ringkas, rencana tugas,
      // riset, Studio, buka menu) benar-benar dijalankan lewat pipeline
      // NawakNgobrol yang sama, bukan dijawab teks. Toggle Function
      // Calling OFF = tidak ada eksekusi; Auto Function Response OFF =
      // hasil tampil di layar tanpa dibacakan.
      const speakTaskText = (text: string) => {
        if (!speakerOnRef.current || settings.voiceToolsAutoResponse === false) {
          setThinkingStep(null);
          setVoiceState('IDLE');
          return;
        }
        speechQueueRef.current.reset();
        speechQueueRef.current.configure({
          lang: locale,
          rate: effectiveRate,
          pitch: effectivePitch,
          volume: voiceCombo(settings.voicePreset, settings.voicePersona).volume,
          voiceUri: settings.voiceTtsVoiceUri,
          characterVoice: settings.voicePreset ?? 'nadia',
          characterStyle: settings.voicePersona,
          playbackRate: settings.speechRate || 1,
          onProviderSwitch: notifyVoiceFallback,
          onChunkStart: (chunk) => { if (mountedRef.current) setAssistantSpeech(chunk); },
          onStart: () => {
            if (mountedRef.current) {
              setThinkingStep(null);
              setVoiceState('SPEAKING');
              startWebBargeInIfSupported();
            }
          },
          onDrain: () => {
            bargeInMonitorRef.current.stop();
            if (mountedRef.current && voiceStateRef.current === 'SPEAKING') setVoiceState('IDLE');
          },
        });
        speechQueueRef.current.enqueue(summarizeForSpeech(text));
        speechQueueRef.current.markStreamComplete();
      };

      // Gerbang approval universal Voice: perintah berdampak tinggi
      // ditahan sebagai tugas menunggu persetujuan, tidak dieksekusi.
      const approvalRoute = interviewTurn
        ? null
        : routeIntent({ text: clean, originSurface: 'Voice', channel: 'voice' });
      if (approvalRoute?.requiresApproval) {
        const notice =
          'Perintah ini berdampak tinggi, jadi saya tahan dulu. Setujui di NawakAgent kalau mau saya jalankan.';
        voiceConvIdRef.current = saveVoiceExchangeToHistory({
          conversationId: voiceConvIdRef.current,
          userText: clean,
          assistantText: notice,
          personaLabel: persona.label,
          routeLabel: 'NawakVoice · Menunggu persetujuan',
        });
        startAgentTask({
          title: clean.replace(/\s+/g, ' ').slice(0, 44) || 'Tugas NawakVoice',
          prompt: clean,
          originSurface: 'Voice',
          destination: approvalRoute.destination,
          executionMode: approvalRoute.executionMode,
          conversationId: voiceConvIdRef.current ?? undefined,
          planSteps: approvalRoute.taskPlan,
          requiresApproval: true,
          approvalReason: approvalRoute.approvalReason,
        });
        setTranscriptTurns((prev) => [
          ...prev,
          { id: assistantTurnId, role: 'assistant', text: notice, createdAt: nowTime, routeLabel: 'NawakVoice · Menunggu persetujuan' },
        ]);
        setAssistantSpeech(notice);
        speakTaskText(notice);
        return;
      }

      const cameraAtt = cameraAttachmentRef.current;
      const voiceTask = interviewTurn
        ? null
        : detectVoiceTask(clean, {
            hasImageAttachment: Boolean(cameraAtt?.previewUrl),
          });
      if (voiceTask) {
        const cardId = `task-${Date.now()}`;
        const agentTaskId = startAgentTask({
          title: voiceTask.title,
          prompt: clean,
          originSurface: 'Voice',
          destination: voiceTask.kind === 'studio' ? 'STUDIO' : 'NGOBROL',
          toolMode: voiceTask.toolMode ?? null,
          executionMode:
            voiceTask.kind === 'research' || voiceTask.kind === 'video' || voiceTask.kind === 'studio'
              ? 'agentic_full'
              : voiceTask.kind === 'pdf' || voiceTask.kind === 'summarize'
                ? 'thinking_agent'
                : 'fast_agent',
        });
        registerAgentTaskAbort(agentTaskId, abortCtrl);
        reportAgentTaskEvent(agentTaskId, {
          status: 'Planning',
          stage: 'Voice Interface Agent',
          action: 'Perintah suara diterima NawakAgent.',
        });
        const finishWithText = (text: string, status: 'completed' | 'error', summary: string) => {
          setAssistantSpeech(text);
          setActionCard({
            id: cardId,
            toolId: `voice-task-${voiceTask.kind}`,
            toolName: voiceTask.title,
            status,
            title: voiceTask.title,
            summary,
            targetRoute: voiceTask.targetRoute,
            actionLabel: voiceTask.actionLabel,
            a2aStage: status === 'completed' ? 'Completed' : 'Error',
            detailText: text,
          });
          setTranscriptTurns((prev) => [
            ...prev,
            { id: assistantTurnId, role: 'assistant', text, createdAt: nowTime, routeLabel: `NawakVoice · ${voiceTask.title}` },
          ]);
          voiceConvIdRef.current = saveVoiceExchangeToHistory({
            conversationId: voiceConvIdRef.current,
            userText: clean,
            assistantText: text,
            personaLabel: persona.label,
            routeLabel: `NawakVoice · ${voiceTask.title}`,
          });
          reportAgentTaskEvent(agentTaskId, {
            status: status === 'completed' ? 'Completed' : 'Failed',
            stage: 'QA Reviewer',
            action: summary,
            conversationId: voiceConvIdRef.current ?? undefined,
            errorMessage: status === 'error' ? summary : undefined,
          });
          registerAgentTaskAbort(agentTaskId, null);
          speakTaskText(text);
        };

        if (settings.voiceToolsFunctionCalling === false) {
          finishWithText(
            'Perintah tugas belum saya jalankan karena Function Calling sedang mati di Pengaturan Audio & Live. Aktifkan dulu ya, lalu ulangi perintahnya.',
            'error',
            'Function Calling mati — tugas tidak dieksekusi.'
          );
          return;
        }
        if (voiceTask.kind === 'research' && settings.voiceToolsWebSearch === false) {
          finishWithText(
            'Riset web belum saya jalankan karena Pencarian Web sedang mati di Pengaturan Audio & Live. Aktifkan dulu ya.',
            'error',
            'Pencarian Web mati — riset tidak dieksekusi.'
          );
          return;
        }
        if (!voiceTask.toolMode) {
          // Aksi lokal: buka menu / butuh lampiran / konfirmasi destruktif.
          if (voiceTask.kind === 'open_menu' && voiceTask.targetRoute) {
            finishWithText(voiceTask.spokenStart, 'completed', voiceTask.spokenStart);
            navigate(voiceTask.targetRoute);
            return;
          }
          finishWithText(voiceTask.spokenStart, 'completed', voiceTask.title);
          return;
        }

        setVoiceState('WORKING');
        reportAgentTaskEvent(agentTaskId, {
          status: 'Running',
          stage: 'Ngobrol Specialist',
          action: voiceTask.spokenStart,
        });
        setAssistantSpeech(voiceTask.spokenStart);
        setActionCard({
          id: cardId,
          toolId: `voice-task-${voiceTask.kind}`,
          toolName: voiceTask.title,
          status: 'running',
          title: voiceTask.title,
          summary: voiceTask.spokenStart,
          a2aStage: 'Menjalankan tugas',
        });
        if (voiceTask.kind === 'studio') {
          // Voice -> Studio membuat proyek nyata (bukan hanya kartu
          // "Buka Studio" tanpa proyek): proyek aktif disiapkan, kartu
          // membuka workspace proyek itu.
          const projectType = /android|apk|kotlin/i.test(clean)
            ? 'android'
            : /game|platformer/i.test(clean)
              ? 'game'
              : 'web';
          const projectId = createStudioProject({
            name: clean.replace(/\s+/g, ' ').slice(0, 34),
            type: projectType,
            goal: clean,
            template: projectType === 'android' ? 'Material 3 Expressive Starter' : 'Responsive App Starter',
            planSteps: [
              'Tinjau brief dari NawakVoice',
              'Rancang struktur komponen & alur utama',
              'Bangun kode awal dan uji pratinjau',
            ],
            originSurface: 'Voice',
            openWorkspace: false,
          });
          const content = 'Proyek Studio-nya sudah saya buat dari perintah suara ini. Ketuk Buka Studio untuk melihat workspace-nya ya.';
          setAssistantSpeech(content);
          setActionCard({
            id: cardId,
            toolId: 'voice-task-studio',
            toolName: voiceTask.title,
            status: 'completed',
            title: voiceTask.title,
            summary: 'Proyek Studio dibuat dari NawakVoice',
            targetRoute: 'studio',
            actionLabel: 'Buka Studio',
            a2aStage: 'Completed',
            detailText: content,
          });
          setTranscriptTurns((prev) => [
            ...prev,
            { id: assistantTurnId, role: 'assistant', text: content, createdAt: nowTime, routeLabel: 'NawakVoice · Studio Builder' },
          ]);
          voiceConvIdRef.current = saveVoiceExchangeToHistory({
            conversationId: voiceConvIdRef.current,
            userText: clean,
            assistantText: content,
            personaLabel: persona.label,
            routeLabel: 'NawakVoice · Studio Builder',
          });
          reportAgentTaskEvent(agentTaskId, {
            status: 'Completed',
            stage: 'QA Reviewer',
            action: 'Proyek Studio dibuat dari perintah suara.',
            executionMode: 'agentic_full',
            conversationId: voiceConvIdRef.current ?? undefined,
            projectId,
          });
          registerAgentTaskAbort(agentTaskId, null);
          speakTaskText(content);
          return;
        }

        try {
          const attachments = cameraAtt?.previewUrl
            ? [{
                id: `voice-cam-${Date.now()}`,
                name: cameraAtt.name || 'foto-suara.jpg',
                type: 'image' as const,
                sizeLabel: 'Foto',
                previewSummary: cameraAtt.summary || 'Foto dari sesi NawakVoice',
                previewDataUrl: cameraAtt.previewUrl,
                mimeType: 'image/jpeg',
              }]
            : [];
          const result = await sendChatViaOmniRoute({
            prompt: clean,
            history: priorHistory,
            attachments,
            toolMode: voiceTask.toolMode,
            // Media/dokumen/riset/video/chat dari suara: asal Voice,
            // bukan Ngobrol walau pipeline eksekusinya sama.
            originSurface: 'Voice',
            settings,
            language: activeLanguage,
            nickname: onboarding.nickname,
            themeName: activeColorTheme.name,
            signal: abortCtrl.signal,
            onStepProgress: (_step, customTitle) => {
              if (!mountedRef.current || abortCtrl.signal.aborted || !customTitle) return;
              reportAgentTaskEvent(agentTaskId, {
                status: 'Running',
                stage: /riset|mencari|sumber/i.test(customTitle)
                  ? 'Research Agent'
                  : 'Ngobrol Specialist',
                action: customTitle,
              });
              setAssistantSpeech(customTitle);
              setActionCard((prev) => (prev && prev.id === cardId ? { ...prev, summary: customTitle, a2aStage: customTitle } : prev));
            },
          });
          if (!mountedRef.current || abortCtrl.signal.aborted) return;
          const content = (result.content || '').trim() || 'Tugas selesai.';
          const imageUrl = result.generatedImagePreviewDataUrl || result.generatedImageUrl;
          const downloadUrl =
            result.generatedImageDownloadUrl || result.generatedVideoDownloadUrl || result.artifact?.downloadUrl;
          // Simpan hasil ke Pustaka agar bisa dibuka lagi di luar sesi suara.
          if (imageUrl) {
            addLibraryItem({
              title: result.imagePreviewLabel || `${voiceTask.title} dari NawakVoice`,
              kind: 'image',
              sourceSurface: 'Voice',
              sizeLabel: result.mediaAspectRatio || 'Gambar',
              content: clean,
              previewUrl: imageUrl,
              downloadUrl,
            });
          } else if (result.generatedVideoUrl) {
            addLibraryItem({
              title: `${voiceTask.title} dari NawakVoice`,
              kind: 'video',
              sourceSurface: 'Voice',
              sizeLabel: result.mediaAspectRatio || 'Video',
              content: clean,
              previewUrl: result.generatedVideoPosterUrl,
              downloadUrl,
            });
          } else if (result.artifact || result.cinematicPromptCard) {
            addLibraryItem({
              title: result.artifact?.title || result.cinematicPromptCard?.title || voiceTask.title,
              kind: 'document',
              sourceSurface: 'Voice',
              sizeLabel: result.artifact?.sizeLabel || 'Dokumen',
              content: result.cinematicPromptCard?.promptText || result.artifact?.previewContent || content,
              downloadUrl,
              mimeType: result.artifact?.mimeType,
            });
          }
          setAssistantSpeech(content);
          setActionCard({
            id: cardId,
            toolId: `voice-task-${voiceTask.kind}`,
            toolName: voiceTask.title,
            status: result.isError ? 'error' : 'completed',
            title: voiceTask.title,
            summary: result.routeLabel || voiceTask.title,
            a2aStage: result.isError ? 'Error' : 'Completed',
            imageUrl,
            videoUrl: result.generatedVideoUrl,
            downloadUrl,
            detailText: content,
          });
          setTranscriptTurns((prev) => [
            ...prev,
            { id: assistantTurnId, role: 'assistant', text: content, createdAt: nowTime, routeLabel: result.routeLabel },
          ]);
          voiceConvIdRef.current = saveVoiceExchangeToHistory({
            conversationId: voiceConvIdRef.current,
            userText: clean,
            assistantText: content,
            personaLabel: persona.label,
            routeLabel: result.routeLabel,
          });
          reportAgentTaskEvent(agentTaskId, {
            status: result.isError ? 'Failed' : 'Completed',
            stage: 'QA Reviewer',
            action: result.isError ? 'Tugas suara gagal.' : 'Tugas suara selesai.',
            executionMode: result.executionMode,
            conversationId: voiceConvIdRef.current ?? undefined,
            artifactId: result.artifact?.id,
            errorMessage: result.isError ? 'Generasi mengembalikan error.' : undefined,
          });
          registerAgentTaskAbort(agentTaskId, null);
          speakTaskText(content);
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            reportAgentTaskEvent(agentTaskId, {
              status: 'Cancelled',
              stage: 'Orchestrator',
              action: 'Tugas suara dibatalkan sebelum selesai.',
            });
            registerAgentTaskAbort(agentTaskId, null);
            return;
          }
          if (!mountedRef.current) return;
          finishWithText(
            'Maaf, tugasnya gagal dijalankan barusan. Coba ulangi perintahnya sebentar lagi ya.',
            'error',
            'Tugas gagal dijalankan.'
          );
          return;
        }
      }

      const mcpMatch =
        !interviewTurn && settings.voiceToolsFunctionCalling !== false
          ? detectVoiceMcpAction(clean, activeLanguage)
          : null;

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
          a2aStage: 'Menjalankan aksi',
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
              flashInlineFeedback('App Bubble aktif di Android 17 (simulasi Web berhasil).');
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
            routeLabel: `Audio Live · ${mcpMatch.tool.name}`,
          });

          if (mcpMatch.shouldScaffoldStudio) {
            handoffVoiceToStudio(
              [...turnsRef.current, { id: assistantTurnId, role: 'assistant', text: confirmText, createdAt: nowTime }],
              clean
            );
            return;
          }

          if (speakerOnRef.current && settings.voiceToolsAutoResponse !== false) {
            speechQueueRef.current.reset();
            speechQueueRef.current.configure({
              lang: locale,
              rate: effectiveRate,
              pitch: effectivePitch,
              volume: voiceCombo(settings.voicePreset, settings.voicePersona).volume,
              voiceUri: settings.voiceTtsVoiceUri,
              characterVoice: settings.voicePreset ?? 'nadia',
              characterStyle: settings.voicePersona,
              playbackRate: settings.speechRate || 1,
              onChunkStart: (chunk) => { if (mountedRef.current) setAssistantSpeech(chunk); },
          onStart: () => {
                if (mountedRef.current) {
                  setThinkingStep(null); setVoiceState('SPEAKING');
                  startWebBargeInIfSupported();
                }
              },
              onDrain: () => {
                bargeInMonitorRef.current.stop();
                if (!mountedRef.current) return;
                if (voiceStateRef.current === 'SPEAKING') {
                  setVoiceState('IDLE');
                  if (handsFreeRef.current && settings.voiceActivationMode !== 'push_to_talk') {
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
        pitch: effectivePitch,
        volume: voiceCombo(settings.voicePreset, settings.voicePersona).volume,
        voiceUri: settings.voiceTtsVoiceUri,
        characterVoice: settings.voicePreset ?? 'nadia',
        characterStyle: settings.voicePersona,
        playbackRate: settings.speechRate || 1,
        // Interview: kunci suara terpilih selama sesi; pindah provider
        // (generated -> perangkat) diumumkan, tidak diam-diam bergantian.
        lockSession: interviewStarting,
        // Subtitle mengikuti chunk audio yang benar-benar mulai diputar.
        onChunkStart: (chunk) => { if (mountedRef.current && !abortCtrl.signal.aborted) setAssistantSpeech(chunk); },
        onProviderSwitch: notifyVoiceFallback,
        onStart: () => {
          if (mountedRef.current && !abortCtrl.signal.aborted) {
            setThinkingStep(null); setVoiceState('SPEAKING');
            startWebBargeInIfSupported();
          }
        },
        onDrain: () => {
          bargeInMonitorRef.current.stop();
          if (interviewEnding) speechQueueRef.current.unlockVoiceSession();
          if (!mountedRef.current || abortCtrl.signal.aborted) return;
          if (voiceStateRef.current === 'SPEAKING') {
            setVoiceState('IDLE');
            if (settings.assistantAudioFocus) {
              void abandonNativeVoiceAudioFocus();
            }
            if (handsFreeRef.current && settings.voiceActivationMode !== 'push_to_talk') {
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
          cameraContext: activeCamContext,
          extraSystemInstruction: interviewInstruction,
          signal: abortCtrl.signal,
          onDelta: (fullText) => {
            if (!mountedRef.current || abortCtrl.signal.aborted) return;
            // Subtitle mengikuti audio (onChunkStart), bukan teks yang
            // datang lebih dulu; speaker mati = teks tampil langsung.
            if (!speakerOnRef.current) setAssistantSpeech(fullText);
            setTranscriptTurns((prev) =>
              prev.map((turn) => (turn.id === assistantTurnId ? { ...turn, text: fullText } : turn))
            );
          },
          onSentenceChunk: (chunk) => {
            if (!mountedRef.current || abortCtrl.signal.aborted) return;
            if (speakerOnRef.current) {
              if (!startedSpeaking) {
                startedSpeaking = true;
                setThinkingStep(null); setVoiceState('SPEAKING');
                startWebBargeInIfSupported();
              }
              speechQueueRef.current.enqueue(chunk);
            }
          },
        });

        if (!mountedRef.current || abortCtrl.signal.aborted) return;

        const finalReply = result.fullText || assistantSpeech;
        if (interviewEnding) {
          interviewActiveRef.current = false;
          interviewQuestionRef.current = 0;
          setInterviewActive(false);
        }
        const transcriptReply = result.transcriptNote
          ? `${finalReply}\n\n${result.transcriptNote}`
          : finalReply;
        if (!speakerOnRef.current || !speechQueueRef.current.isBusy()) setAssistantSpeech(finalReply);
        setTranscriptTurns((prev) =>
          prev.map((turn) =>
            turn.id === assistantTurnId
              ? {
                  ...turn,
                  text: transcriptReply,
                  routeLabel: interviewTurn
                    ? 'NawakVoice · Interview'
                    : result.routeLabel,
                }
              : turn
          )
        );

        voiceConvIdRef.current = saveVoiceExchangeToHistory({
          conversationId: voiceConvIdRef.current,
          userText: clean,
          assistantText: finalReply,
          personaLabel: persona.label,
          routeLabel: interviewTurn ? 'NawakVoice · Interview' : result.routeLabel,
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
      computeEffectiveSpeechParams,
      executeMcpTool,
      addLibraryItem,
      navigate,
      handoffVoiceToStudio,
      onboarding.nickname,
      refreshAudioDevices,
      saveVoiceExchangeToHistory,
      setAppColorTheme,
      setThemeMode,
      settings,
      flashInlineFeedback,
      startWebBargeInIfSupported,
      stopAllSpeechAndStreams,
      t.voiceThinking,
    ]
  );

  processVoiceQueryRef.current = processVoiceQuery;

  // Hardware / Android Back Button interceptor
  useEffect(() => {
    return registerBackInterceptor(() => {
      if (cameraModalOpen) {
        setCameraModalOpen(false);
        return true;
      }
      if (audioSheetOpen) {
        setAudioSheetOpen(false);
        return true;
      }
      if (voiceSettingsOpen) {
        setVoiceSettingsOpen(false);
        return true;
      }
      if (calibrationOpen) {
        setCalibrationOpen(false);
        return true;
      }
      if (menuOpenTurnId) {
        setMenuOpenTurnId(null);
        return true;
      }
      return false;
    });
  }, [
    audioSheetOpen,
    calibrationOpen,
    cameraModalOpen,
    menuOpenTurnId,
    registerBackInterceptor,
    voiceSettingsOpen,
  ]);

  const isLiveActive =
    voiceState === 'LISTENING' ||
    voiceState === 'TRANSCRIBING' ||
    voiceState === 'THINKING' ||
    voiceState === 'ROUTING' ||
    voiceState === 'WORKING' ||
    voiceState === 'SPEAKING';

  const sessionActive = isLiveActive || livePhase !== 'idle' || handsFreeMode;
  useEffect(() => {
    if (!sessionActive || composerOpen) return;
    setControlsVisible(true);
    const tid = window.setTimeout(() => setControlsVisible(false), 3500);
    return () => window.clearTimeout(tid);
  }, [sessionActive, composerOpen, voiceState]);
  useEffect(() => {
    if (!sessionActive || composerOpen || !controlsVisible) return;
    const tid = window.setTimeout(() => setControlsVisible(false), 3500);
    return () => window.clearTimeout(tid);
  }, [sessionActive, composerOpen, controlsVisible]);

  // Live session timer (mm:ss) active while live session or connecting is active
  useEffect(() => {
    if (!isLiveActive && livePhase === 'idle') return;
    const id = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isLiveActive, livePhase]);

  // Inline turn audio player progress timer + TTS end subscription
  useEffect(() => {
    if (!playingTurnId) return;
    const tick = window.setInterval(() => {
      setPlayElapsedSec((prev) => {
        if (prev + 0.25 >= playTotalSec) {
          return playTotalSec;
        }
        return prev + 0.25;
      });
    }, 250);
    const unsubTts = subscribeTtsStateEvents((st) => {
      if (st === 'IDLE' && playingTurnIdRef.current) {
        setPlayingTurnId(null);
        setPlayElapsedSec(0);
      }
    });
    return () => {
      window.clearInterval(tick);
      unsubTts();
    };
  }, [playingTurnId, playTotalSec]);

  // Auto-scroll live transcript as words stream in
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

  // Keep orb sizing responsive & clean up on unmount
  useEffect(() => {
    mountedRef.current = true;
    const updateSize = () => {
      const h = window.innerHeight;
      const w = window.innerWidth;
      if (h < 680 || w < 360) setOrbSize(148);
      else if (h < 780) setOrbSize(168);
      else setOrbSize(188);
    };
    window.addEventListener('resize', updateSize);
    return () => {
      mountedRef.current = false;
      window.removeEventListener('resize', updateSize);
      clearTimers();
      cancelDictationRef.current();
      void stopAllSpeechAndStreams();
      void abandonNativeVoiceAudioFocus();
      if (cameraAttachmentRef.current?.previewUrl) {
        URL.revokeObjectURL(cameraAttachmentRef.current.previewUrl);
      }
    };
  }, [clearTimers, stopAllSpeechAndStreams]);

  // Tahap 3 latensi: Voice dibuka = bangunkan BFF sekarang (health +
  // /warmup pemuat cache sapaan), jangan menunggu ketukan orb pertama
  // menanggung cold start Render sendirian.
  useEffect(() => {
    void warmUpServer(true);
  }, []);

  useEffect(() => {
    if (!actionCard?.imageUrl && !actionCard?.videoUrl) return;
    const tid = window.setTimeout(() => {
      actionCardRef.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    }, 80);
    return () => window.clearTimeout(tid);
  }, [actionCard?.id, actionCard?.imageUrl, actionCard?.videoUrl, reducedMotion]);

  // Accept handoff draft text from other views
  useEffect(() => {
    if (draftComposerText.trim()) {
      setComposerInput(draftComposerText);
      setDraftComposerText('');
    }
  }, [draftComposerText, setDraftComposerText]);

  // Smooth 120Hz cadence modulation while assistant is SPEAKING or inline audio playing
  useEffect(() => {
    if (voiceState !== 'SPEAKING' && !playingTurnId) {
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
  }, [voiceState, playingTurnId, reducedMotion]);

  const { orbAudioLevel, orbBands } = useMemo(() => {
    if (voiceState === 'SPEAKING' || playingTurnId) {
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
  }, [barLevels, isDictating, playingTurnId, speakingBands, speakingLevel, voiceState]);

  const handleToggleTurnAudio = async (turn: VoiceTranscriptTurn) => {
    void triggerHapticLight(reducedMotion);
    if (playingTurnId === turn.id) {
      setPlayingTurnId(null);
      setPlayElapsedSec(0);
      await stopAssistantSpeech();
      return;
    }

    await stopAllSpeechAndStreams();
    const { persona, effectiveRate, effectivePitch, locale } = computeEffectiveSpeechParams();
    const est = estimateSpeechSeconds(turn.text, effectiveRate);
    setPlayTotalSec(est);
    setPlayElapsedSec(0);
    setPlayingTurnId(turn.id);

    const res = await speakAssistantText(turn.text, locale, {
      rate: effectiveRate,
      pitch: effectivePitch,
      volume: persona.ttsVolume,
      voiceUri: settings.voiceTtsVoiceUri,
    });
    if (!res.speaking && mountedRef.current) {
      setPlayingTurnId(null);
      flashInlineFeedback(isEn ? 'Speech playback unavailable on this device.' : 'Pemutar suara perangkat tidak tersedia.');
    }
  };

  const handleOrbTap = () => {
    void triggerHapticLight(reducedMotion);
    setControlsVisible(true);
    if (voiceState === 'SPEAKING') { handleBargeInTriggered(); return; }
    if (voiceState === 'LISTENING' || voiceState === 'THINKING' || voiceState === 'ROUTING' || voiceState === 'WORKING') return;
    handleStartLiveCall();
  };

  const handleMicButtonTap = () => {
    void triggerHapticLight(reducedMotion);
    setControlsVisible(true);
    if (voiceState === 'SPEAKING') { handleBargeInTriggered(); return; }
    if (voiceState === 'LISTENING' || voiceState === 'THINKING' || voiceState === 'ROUTING' || voiceState === 'WORKING') return;
    handleStartLiveCall();
  };

  const speakVoiceGreeting = useCallback(
    (thenListen: boolean) => {
      if (!speakerOnRef.current) {
        if (thenListen) void startListeningSession();
        return;
      }
      const { effectiveRate, effectivePitch, locale, combo } = computeEffectiveSpeechParams();
      setAssistantSpeech(combo.greeting);
      setVoiceState('SPEAKING');
      speechQueueRef.current.reset();
      speechQueueRef.current.configure({
        lang: locale,
        rate: effectiveRate,
        pitch: effectivePitch,
        volume: combo.volume,
        voiceUri: settings.voiceTtsVoiceUri,
        characterVoice: settings.voicePreset ?? 'nadia',
        characterStyle: settings.voicePersona,
        playbackRate: settings.speechRate || 1,
        onProviderSwitch: notifyVoiceFallback,
        onChunkStart: (chunk) => { if (mountedRef.current) setAssistantSpeech(chunk); },
        onDrain: () => {
          if (!mountedRef.current || voiceStateRef.current !== 'SPEAKING') return;
          if (thenListen) {
            void startListeningSessionRef.current();
          } else {
            setVoiceState('IDLE');
            setLivePhase('idle');
          }
        },
      });
      speechQueueRef.current.enqueue(combo.greeting);
      speechQueueRef.current.markStreamComplete();
    },
    [
      computeEffectiveSpeechParams,
      notifyVoiceFallback,
      settings.speechRate,
      settings.voicePersona,
      settings.voicePreset,
      settings.voiceTtsVoiceUri,
      startListeningSession,
    ]
  );

  // Sapaan masuk NawakVoice: sekali per kunjungan, langsung bersuara
  // (cache/ElevenLabs, fallback perangkat diumumkan), tanpa membuka mic
  // otomatis. Ketuk mic saat sapaan = menyela lalu mendengarkan.
  useEffect(() => {
    if (entryGreetingStartedRef.current) return;
    if (draftComposerText.trim()) {
      entryGreetingStartedRef.current = true;
      return;
    }
    const tid = window.setTimeout(() => {
      if (entryGreetingStartedRef.current || !mountedRef.current) return;
      entryGreetingStartedRef.current = true;
      if (speakerOnRef.current && voiceStateRef.current === 'IDLE') {
        speakVoiceGreeting(false);
      }
    }, 320);
    return () => window.clearTimeout(tid);
  }, [draftComposerText, speakVoiceGreeting]);

  const handleStartLiveCall = () => {
    void triggerHapticLight(reducedMotion);
    composerTextareaRef.current?.blur();
    setComposerOpen(false);
    setSessionSeconds(0);
    setLivePhase('connecting');
    setHandsFreeMode(true);
    // Speaker mati = langsung dengar; speaker hidup = sapaan lalu dengar.
    speakVoiceGreeting(true);
  };

  const handleEndSession = () => {
    void triggerHapticLight(reducedMotion);
    clearTimers();
    cancelDictation();
    void stopAllSpeechAndStreams();
    void abandonNativeVoiceAudioFocus();
    setVoiceState('IDLE');
    setLivePhase('idle');
    setSessionSeconds(0);
    setTranscript('');
    setActionCard(null);
    setThinkingStep(null);
    setHandsFreeMode(false);
    setControlsVisible(false);
    interviewActiveRef.current = false;
    interviewQuestionRef.current = 0;
    setInterviewActive(false);
    speechQueueRef.current.unlockVoiceSession();
    setAssistantSpeech(t.voiceGreeting);
  };

  const handleAttachCameraFile = (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    if (cameraAttachment?.previewUrl) {
      URL.revokeObjectURL(cameraAttachment.previewUrl);
    }
    const summary = `Frame kamera terpasang (${file.name}, ${Math.max(1, Math.round(file.size / 1024))} KB). Jawab dengan konteks visual kamera pengguna secara alami.`;
    setCameraAttachment({ name: file.name, previewUrl, summary });
    setCameraModalOpen(false);
    if ((voiceState === 'IDLE' || voiceState === 'ERROR') && !sessionActive) {
      setComposerOpen(true);
    }
    flashInlineFeedback(isEn ? 'Camera frame ready for Live Audio.' : 'Frame kamera siap dibahas di Audio Live.');
  };

  const handleSendComposer = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = composerInput.trim();
    if (!trimmed && !cameraAttachment) return;
    const promptToSend =
      trimmed ||
      (isEn
        ? 'Look at the camera frame I just shared and give quick feedback.'
        : 'Lihat frame kamera yang baru saya bagikan dan berikan tanggapan singkat.');
    setComposerInput('');
    resetComposerTextareaHeight(composerTextareaRef.current);
    composerTextareaRef.current?.blur();
    setComposerOpen(false);
    cancelDictation();
    void triggerHapticLight(reducedMotion);
    void processVoiceQuery(promptToSend, cameraAttachment?.summary);
  };

  const handlePreviewVoiceText = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    clearTimers();
    await stopAllSpeechAndStreams();
    if (!mountedRef.current) return;
    const { effectiveRate, effectivePitch, locale, combo } = computeEffectiveSpeechParams();
    setAssistantSpeech(clean);
    setVoiceState('SPEAKING');
    speechQueueRef.current.reset();
    speechQueueRef.current.configure({
      lang: locale,
      rate: effectiveRate,
      pitch: effectivePitch,
      volume: combo.volume,
      voiceUri: settings.voiceTtsVoiceUri,
      characterVoice: settings.voicePreset ?? 'nadia',
      characterStyle: settings.voicePersona,
      onProviderSwitch: notifyVoiceFallback,
      onChunkStart: (chunk) => { if (mountedRef.current) setAssistantSpeech(chunk); },
      onDrain: () => {
        if (mountedRef.current && voiceStateRef.current === 'SPEAKING') {
          setVoiceState('IDLE');
        }
      },
    });
    speechQueueRef.current.enqueue(clean);
    speechQueueRef.current.markStreamComplete();
  }, [clearTimers, computeEffectiveSpeechParams, settings.voicePersona, settings.voicePreset, settings.voiceTtsVoiceUri, stopAllSpeechAndStreams]);

  const handleCopyText = async (text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      void triggerHapticLight(reducedMotion);
      flashInlineFeedback(t.voiceTranscriptCopied);
    }
  };

  const displayUserTranscript =
    voiceState === 'LISTENING' ? liveTranscript.trim() : transcript.trim();

  const showIdleHero =
    transcriptTurns.length === 0 &&
    !isLiveActive &&
    voiceState === 'IDLE' &&
    livePhase === 'idle';

  // Satu panggung teks di atas mata: kata pengguna dan jawaban NawakAi
  // bergantian di tempat yang sama, font + efek karaoke yang sama.
  const stageIsUser =
    voiceState === 'LISTENING' ||
    ((voiceState === 'THINKING' || voiceState === 'WORKING' || voiceState === 'ROUTING') &&
      Boolean(displayUserTranscript));
  const stageText = showIdleHero
    ? voiceGreeting(onboarding.nickname).headline
    : stageIsUser
      ? displayUserTranscript || assistantSpeech
      : assistantSpeech;
  const stageDimmed = stageIsUser && voiceState !== 'LISTENING';
  // Palet v14 (tersimpan di settings.voicePalette / localStorage) + sinkron dark mode.
  const activeVoicePalette = resolveVoicePalette(undefined, activeColorTheme.id);
  const activeThinkingLevel = settings.voiceThinkingLevel || 'minimal';
  const v14RootState: 'idle' | 'listening' | 'thinking' | 'speaking' =
    voiceState === 'LISTENING' || voiceState === 'TRANSCRIBING'
      ? 'listening'
      : voiceState === 'THINKING' || voiceState === 'ROUTING' || voiceState === 'WORKING'
        ? 'thinking'
        : voiceState === 'SPEAKING' || Boolean(playingTurnId)
          ? 'speaking'
          : 'idle';
  const isDarkSurface =
    isNightPersona ||
    onboarding.themeMode === 'dark' ||
    (onboarding.themeMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches) ||
    (typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));
  const voiceThemeVars = useMemo(
    () => deriveVoiceThemeVars(activeColorTheme, isDarkSurface),
    [activeColorTheme, isDarkSurface]
  );

  // Subtitle pendek bergantian (v14 exact): maks 7 kata, sentence-aware, rebalance orphan.
  const stageChunks = useMemo(() => chunkSubtitle(stageText), [stageText]);
  const stageAllWords = useMemo(
    () => stageText.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean),
    [stageText]
  );
  const [stageChunkIdx, setStageChunkIdx] = useState(0);
  const [stageWordIdx, setStageWordIdx] = useState(-1);

  useEffect(() => {
    setStageChunkIdx(0);
    if (reducedMotion || v14RootState === 'idle') {
      setStageWordIdx(stageAllWords.length);
      return;
    }
    setStageWordIdx(v14RootState === 'listening' ? stageAllWords.length - 1 : -1);
  }, [stageText, reducedMotion, v14RootState, stageAllWords.length]);

  useEffect(() => {
    if (reducedMotion) return;
    if (v14RootState === 'idle') {
      if (stageChunks.length <= 1) return;
      const timer = window.setTimeout(() => {
        setStageChunkIdx((i) => (i + 1) % stageChunks.length);
      }, 3000);
      return () => window.clearTimeout(timer);
    }
    if (v14RootState === 'listening') {
      setStageChunkIdx(Math.max(0, stageChunks.length - 1));
      setStageWordIdx(Math.max(0, stageAllWords.length - 1));
      return;
    }
    if (v14RootState === 'speaking') {
      if (stageWordIdx >= stageAllWords.length - 1) return;
      const nextIdx = stageWordIdx + 1;
      const word = stageAllWords[nextIdx] || '';
      const comboRate = voiceCombo(settings.voicePreset, settings.voicePersona).rate;
      const playbackRate = Math.max(0.8, Math.min(1.4, settings.speechRate || 1));
      const delay = nextIdx === 0 ? 0 : stageWordDelayMs(word, 'speak', comboRate) / playbackRate;
      const timer = window.setTimeout(() => {
        setStageWordIdx(nextIdx);
        setStageChunkIdx(subtitleChunkIndexForWord(stageChunks, nextIdx));
      }, delay);
      return () => window.clearTimeout(timer);
    }
  }, [
    reducedMotion,
    v14RootState,
    stageChunks,
    stageAllWords,
    stageChunkIdx,
    stageWordIdx,
    settings.voicePreset,
    settings.voicePersona,
    settings.speechRate,
  ]);

  const safeChunkIdx = Math.min(stageChunkIdx, Math.max(0, stageChunks.length - 1));
  const stageChunk = stageChunks[safeChunkIdx] || stageText;
  const stageChunkWords = stageChunk.split(/\s+/).filter(Boolean);
  let stageChunkWordOffset = 0;
  for (let k = 0; k < safeChunkIdx; k++) {
    stageChunkWordOffset += stageChunks[k].split(/\s+/).filter(Boolean).length;
  }
  const speakerBadgeLabel = stageIsUser
    ? v14RootState === 'thinking' && thinkingStep
      ? thinkingStep.label.toUpperCase()
      : 'KAMU'
    : 'NAWAKAI';
  // Vertical teleprompter rolling cue history (NawakAi <-> User)
  const activeCueKey = `${stageIsUser ? 'user' : 'nawak'}|${safeChunkIdx}|${stageChunk}`;
  const [teleHistory, setTeleHistory] = useState<{
    current: { key: string; speaker: string; text: string; turn: 'nawak' | 'user' } | null;
    prev: { key: string; speaker: string; text: string; turn: 'nawak' | 'user' } | null;
  }>({ current: null, prev: null });
  useEffect(() => {
    const cleanText = stageChunk.trim();
    if (!cleanText) return;
    const nextCue = {
      key: activeCueKey,
      speaker: stageIsUser ? 'KAMU' : 'NAWAKAI',
      text: cleanText,
      turn: (stageIsUser ? 'user' : 'nawak') as 'nawak' | 'user',
    };
    setTeleHistory((state) => {
      if (state.current?.text === nextCue.text && state.current?.turn === nextCue.turn) {
        return state;
      }
      return {
        prev: state.current,
        current: nextCue,
      };
    });
  }, [activeCueKey, stageChunk, stageIsUser]);
  const telePrevCue =
    !showIdleHero && teleHistory.prev && teleHistory.prev.text !== stageChunk.trim()
      ? teleHistory.prev
      : null;
  // Patched Spec §5.2: .nv14-text-row auto-hides whenever mic/session is active or state !== idle
  const isTextRowOpen = composerOpen && v14RootState === 'idle' && !sessionActive;
  useEffect(() => {
    if (v14RootState !== 'idle' || sessionActive) {
      composerTextareaRef.current?.blur();
      setComposerOpen(false);
    }
  }, [v14RootState, sessionActive]);
  const thinkingLevelLabel = { minimal: 'Minimal', low: 'Low', medium: 'Medium', high: 'High' }[activeThinkingLevel];

  useLayoutEffect(() => {
    autoResizeComposerTextarea(composerTextareaRef.current);
  }, [composerInput]);

  const surfacePalette = isNightPersona
    ? {
        bg: '#000000',
        fg: '#E6E8EC',
        muted: 'rgba(230, 232, 236, 0.56)',
        cardBg: '#121417',
        cardBorder: 'rgba(255, 255, 255, 0.08)',
        pillBg: '#1E1F20',
        pillActiveBg: '#1E1F20',
        pillActiveFg: '#E6E8EC',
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
      data-palette={activeVoicePalette}
      data-state={v14RootState}
      data-session={sessionActive ? 'on' : 'off'}
      data-thinking={activeThinkingLevel}
      data-theme-mode={isDarkSurface ? 'dark' : 'light'}
      style={{
        ...(voiceThemeVars as React.CSSProperties),
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px))',
      }}
      className={`nv14-root flex-1 min-h-0 flex flex-col justify-between relative overflow-hidden${isTextRowOpen ? ' text-open' : ''}`}
    >
      {/* Mockup v14 ambient dome & lighten layers */}
      <div className="nv14-dome" aria-hidden="true" />
      <div className="nv14-lighten" aria-hidden="true" />

      {/* Hidden gallery fallback for camera modal */}
      <input
        ref={cameraFallbackInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleAttachCameraFile(f);
          e.target.value = '';
        }}
      />

      {/* Mockup v14 symmetric header: menu left, metaChip center, gear right */}
      <header className="relative z-20 w-full px-4 sm:px-6 pt-safe shrink-0">
        <div className="nv14-top max-w-3xl mx-auto py-2">
          <button
            type="button"
            onClick={() => { void triggerHapticLight(reducedMotion); setDrawerOpen(true); }}
            aria-label={t.openNavMenu}
            className="nv14-icon-btn touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => { void triggerHapticLight(reducedMotion); setVoiceSettingsOpen(true); }}
            aria-label={isEn ? 'Active configuration — tap to open Audio & Live settings' : 'Konfigurasi aktif — ketuk untuk membuka Pengaturan Audio dan Live'}
            title="Pengaturan Audio & Live"
            className="nv14-meta-chip touch-manipulation"
          >
            <span className="nv14-dot" aria-hidden="true" />
            <span className="truncate">{activePersona.shortLabel} · {thinkingLevelLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => { void triggerHapticLight(reducedMotion); setVoiceSettingsOpen(true); }}
            aria-label={isEn ? 'Live Audio Settings' : 'Pengaturan Audio & Live'}
            title="Pengaturan Audio & Live"
            className="nv14-icon-btn gear touch-manipulation"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
        {interviewActive && (
          <div role="status" className="mx-auto mt-1 w-fit rounded-full px-3 py-1 nk-text-label font-semibold text-white/90" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
            {isEn ? 'Interview practice · say "end interview" to finish' : 'Latihan wawancara · ucapkan "selesai wawancara" untuk mengakhiri'}
          </div>
        )}
        {inlineFeedback && (
          <div role="status" className="mx-auto max-w-[92%] mt-0.5 text-center nk-text-label font-semibold text-white/85">
            {inlineFeedback}
          </div>
        )}
        {voiceFallbackNotice && (
          <div role="status" className="mx-auto max-w-[92%] mt-1 text-center nk-text-caption font-semibold text-white/70">
            {voiceFallbackNotice}
          </div>
        )}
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
              backgroundColor: surfacePalette.cardBg,
              borderColor: surfacePalette.cardBorder,
              color: surfacePalette.fg,
            }}
            className="relative z-30 w-[calc(100%-2rem)] max-w-md mx-auto mt-1 p-3.5 rounded-2xl border shadow-lg space-y-2.5 shrink-0"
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
                  flashInlineFeedback(
                    next
                      ? 'Mode Hands-Free aktif: otomatis mendengarkan lagi setelah jawaban selesai.'
                      : 'Mode Hands-Free dimatikan.'
                  );
                }}
                style={{
                  backgroundColor: surfacePalette.pillBg,
                  color: surfacePalette.muted,
                }}
                className="w-full px-3 py-2 rounded-xl nk-text-caption flex items-center justify-between"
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
                  flashInlineFeedback(
                    next
                      ? 'Fokus audio asisten (SCO / BLE) diaktifkan.'
                      : 'Fokus audio asisten dimatikan.'
                  );
                }}
                style={{
                  backgroundColor: surfacePalette.pillBg,
                  color: surfacePalette.muted,
                }}
                className="w-full px-3 py-2 rounded-xl nk-text-caption flex items-center justify-between"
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
                  className="w-full px-3 py-2 rounded-xl nk-text-caption font-medium flex items-center justify-between"
                >
                  <span>Buka App Bubble Android 17</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Scrollable Stage: Idle Hero OR Live Orb + Real-Time Transcript */}
      <main
        ref={transcriptBoxRef}
        className="nv14-stage-scroll relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-clip px-4 sm:px-6 py-3 nawak-scroll-160hz"
      >
        <div className="max-w-2xl mx-auto min-h-full flex flex-col justify-start items-center pt-1 sm:pt-3 pb-2 space-y-2" onPointerDown={() => sessionActive && setControlsVisible(true)}>
          <div className="w-full flex flex-col items-center gap-3 sm:gap-5 pt-1">
            <div className="flex flex-col items-center text-center shrink-0 px-2 w-full">
              <section
                className={`nv14-copy${stageDimmed ? ' opacity-80' : ''}`}
                data-turn={stageIsUser ? 'user' : 'nawak'}
                aria-live="polite"
              >
                <p key={speakerBadgeLabel} className="nv14-speaker-label">{speakerBadgeLabel}</p>
                <button
                  type="button"
                  onClick={() => transcriptTurns.length > 0 && setTranscriptExpanded((v) => !v)}
                  aria-label={isEn ? 'Toggle full transcript' : 'Tampilkan atau sembunyikan transkrip lengkap'}
                  className="touch-manipulation block w-full bg-transparent border-0 p-0 cursor-pointer"
                >
                  <div className="nv14-teleprompter" data-has-prev={telePrevCue ? 'yes' : 'no'}>
                    {telePrevCue && (
                      <p key={`prev-${telePrevCue.key}`} className="nv14-cue-prev" aria-hidden="true">
                        <span className="nv14-cue-prev-tag">{telePrevCue.speaker}</span>
                        <span>{telePrevCue.text}</span>
                      </p>
                    )}
                    <h1
                      key={`${safeChunkIdx}-${stageChunk}`}
                      className={`nv14-headline chunk-in ${subtitleHeadlineSizeClass(stageChunk)}`}
                    >
                      {stageChunkWords.map((word, j) => {
                        const gIdx = stageChunkWordOffset + j;
                        const wordState =
                          v14RootState === 'idle' || reducedMotion
                            ? 'said'
                            : v14RootState === 'thinking'
                              ? 'said'
                              : gIdx < stageWordIdx
                                ? 'said'
                                : gIdx === stageWordIdx
                                  ? 'now'
                                  : 'pending';
                        return (
                          <span key={`${gIdx}-${word}`} className={`nv14-word ${wordState}`}>
                            {word}
                          </span>
                        );
                      })}
                    </h1>
                  </div>
                </button>
              </section>
              <VoiceOrb
                state={playingTurnId ? 'SPEAKING' : voiceState}
                personaId={settings.voicePersona}
                nightMode={isDarkSurface}
                size={actionCard?.imageUrl || actionCard?.videoUrl ? 168 : Math.max(240, orbSize + 60)}
                audioLevel={orbAudioLevel}
                bands={orbBands}
                onPressOrb={handleOrbTap}
                expression={thinkingStep?.expression}
                thinkingStep={voiceState === 'THINKING' || voiceState === 'WORKING' ? thinkingStep : null}
                thinkingSide={thinkingSide}
                thinkingLevel={activeThinkingLevel}
                isError={voiceState === 'ERROR'}
              />
            </div>
              {/* Action Card if triggered */}
              <AnimatePresence>
                {actionCard && (
                  <motion.div
                    ref={actionCardRef}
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
                    className="nv14-action-card w-full max-w-lg shrink-0 rounded-2xl border p-3 text-left flex items-start justify-between gap-3 shadow-xs"
                  >
                    <div className="flex flex-1 items-start gap-2.5 min-w-0">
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
                      <div className="min-w-0 flex-1">
                        <div className="nk-text-caption font-medium opacity-75">
                          Audio Live · Aksi Cepat
                        </div>
                        <div className="text-xs font-semibold">{actionCard.title}</div>
                        <div style={{ color: surfacePalette.muted }} className="nk-text-caption line-clamp-2 mt-0.5">
                          {actionCard.summary}
                        </div>
                        {actionCard.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxMedia({
                                name: actionCard.title,
                                url: actionCard.imageUrl!,
                                downloadUrl: actionCard.downloadUrl,
                                type: 'image',
                              })
                            }
                            className="nv14-action-media-btn block w-full mt-2 touch-manipulation"
                            aria-label={isEn ? 'Open image and zoom' : 'Buka gambar dan perbesar'}
                          >
                            <img src={actionCard.imageUrl} alt={actionCard.title} className="nv14-action-image w-full rounded-xl" />
                          </button>
                        )}
                        {actionCard.videoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxMedia({
                                name: actionCard.title,
                                url: actionCard.videoUrl!,
                                downloadUrl: actionCard.downloadUrl,
                                type: 'video',
                              })
                            }
                            className="nv14-action-media-btn block w-full mt-2 touch-manipulation"
                            aria-label={isEn ? 'Open video' : 'Buka video'}
                          >
                            <video src={actionCard.videoUrl} muted playsInline preload="metadata" className="nv14-action-image w-full rounded-xl" />
                          </button>
                        )}
                        {(actionCard.downloadUrl || actionCard.detailText) && actionCard.status === 'completed' && (
                          <div className="flex gap-2 mt-2">
                            {actionCard.downloadUrl && (
                              <a href={actionCard.downloadUrl} download target="_blank" rel="noreferrer" className="min-h-[30px] px-2.5 rounded-lg nk-text-caption font-semibold inline-flex items-center" style={{ backgroundColor: surfacePalette.pillActiveBg, color: surfacePalette.pillActiveFg }}>
                                Unduh hasil
                              </a>
                            )}
                            {actionCard.detailText && (
                              <button type="button" onClick={() => setTranscriptExpanded(true)} className="min-h-[30px] px-2.5 rounded-lg nk-text-caption font-semibold inline-flex items-center touch-manipulation" style={{ backgroundColor: surfacePalette.pillBg, color: surfacePalette.fg }}>
                                Lihat detail
                              </button>
                            )}
                          </div>
                        )}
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
                        className="min-h-[34px] px-3 rounded-xl nk-text-caption font-semibold inline-flex items-center gap-1 shrink-0 m3-pressable"
                      >
                        <span>{actionCard.actionLabel || t.voiceOpenResult}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {transcriptExpanded && transcriptTurns.length > 0 ? (
                <div className="w-full max-w-lg space-y-2.5">
                  <div className="flex justify-center">
                    <button type="button" onClick={() => setTranscriptExpanded(false)} style={{ color: surfacePalette.muted }} className="nk-text-caption font-medium px-3 py-1 touch-manipulation">
                      {isEn ? 'Hide transcript' : 'Sembunyikan transkrip'}
                    </button>
                    <button type="button" aria-label={speakerOn ? 'Bisukan suara' : 'Aktifkan suara'}
                      onClick={() => { const next = !speakerOn; setSpeakerOn(next); if (!next && voiceState === 'SPEAKING') { void stopAllSpeechAndStreams(); setVoiceState('IDLE'); } }}
                      style={{ color: speakerOn ? surfacePalette.muted : 'var(--md-error)' }}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center touch-manipulation">
                      {speakerOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                  </div>
                  {transcriptTurns.slice(-8).map((turn) => {
                    if (turn.role === 'user') {
                      return (
                        <div key={turn.id} className="flex justify-end">
                          <div
                            style={{
                              backgroundColor: 'var(--nawak-user-bubble-bg)',
                              color: 'var(--nawak-user-bubble-fg)',
                              border: 'none',
                            }}
                            className="max-w-[86%] rounded-[24px] px-[18px] py-[14px] border-0 text-sm leading-relaxed"
                          >
                            {turn.text}
                          </div>
                        </div>
                      );
                    }

                    const isStreamingPlaceholder = turn.text === '...';
                    const isPlayingThis = playingTurnId === turn.id;
                    const { effectiveRate } = computeEffectiveSpeechParams();
                    const estDur = estimateSpeechSeconds(turn.text, effectiveRate);
                    const totalSec = isPlayingThis ? playTotalSec : estDur;
                    const elapsedSec = isPlayingThis ? playElapsedSec : 0;
                    const progressRatio = totalSec > 0 ? Math.min(1, elapsedSec / totalSec) : 0;

                    return (
                      <div key={turn.id} className="flex justify-start">
                        <div
                          style={{
                            backgroundColor: surfacePalette.cardBg,
                            borderColor: surfacePalette.cardBorder,
                          }}
                          className="w-full rounded-[22px] rounded-tl-md border p-3.5 space-y-2.5 relative"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              style={{ color: surfacePalette.muted }}
                              className="nk-text-caption font-semibold"
                            >
                              {activePersona.label}
                              {turn.routeLabel ? ` · ${turn.routeLabel}` : ''}
                            </span>
                            <span
                              style={{ color: surfacePalette.muted }}
                              className="nk-text-caption"
                            >
                              {turn.createdAt}
                            </span>
                          </div>

                          <p className="text-sm leading-relaxed whitespace-pre-wrap">
                            {isStreamingPlaceholder
                              ? statusHint || (isEn ? 'Thinking...' : 'Menyusun jawaban...')
                              : turn.text}
                          </p>

                          {/* Compact Inline Audio Player */}
                          {!isStreamingPlaceholder && (
                            <div
                              style={{
                                backgroundColor: surfacePalette.pillBg,
                                borderColor: surfacePalette.cardBorder,
                              }}
                              className="rounded-xl border px-2.5 py-1.5 flex items-center gap-2"
                            >
                              <button
                                type="button"
                                onClick={() => void handleToggleTurnAudio(turn)}
                                aria-label={isPlayingThis ? 'Jeda audio' : 'Putar audio'}
                                style={{
                                  backgroundColor: 'var(--md-primary)',
                                  color: 'var(--md-on-primary)',
                                }}
                                className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 m3-pressable touch-manipulation"
                              >
                                {isPlayingThis ? (
                                  <Pause className="w-3.5 h-3.5" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 translate-x-[0.5px]" />
                                )}
                              </button>

                              <span
                                style={{ color: surfacePalette.muted }}
                                className="nk-text-caption font-mono tabular-nums shrink-0"
                              >
                                {formatTimer(elapsedSec)} / {formatTimer(totalSec)}
                              </span>

                              <div
                                style={{ backgroundColor: surfacePalette.cardBg }}
                                className="flex-1 h-1.5 rounded-full overflow-hidden"
                              >
                                <div
                                  style={{
                                    backgroundColor: 'var(--md-primary)',
                                    transform: `scaleX(${progressRatio})`,
                                    transformOrigin: 'left',
                                  }}
                                  className="w-full h-full rounded-full transition-transform duration-200"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  void triggerHapticLight(reducedMotion);
                                  const next = !speakerOn;
                                  setSpeakerOn(next);
                                  if (!next && isPlayingThis) {
                                    setPlayingTurnId(null);
                                    void stopAssistantSpeech();
                                  }
                                }}
                                aria-label={speakerOn ? 'Bisukan audio' : 'Aktifkan audio'}
                                style={{ color: speakerOn ? surfacePalette.fg : 'var(--md-error)' }}
                                className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0"
                              >
                                {speakerOn ? (
                                  <Volume2 className="w-3.5 h-3.5" />
                                ) : (
                                  <VolumeX className="w-3.5 h-3.5" />
                                )}
                              </button>

                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMenuOpenTurnId((prev) => (prev === turn.id ? null : turn.id))
                                  }
                                  aria-label={isEn ? 'Audio options' : 'Menu opsi audio'}
                                  style={{ color: surfacePalette.muted }}
                                  className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0"
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </button>

                                {menuOpenTurnId === turn.id && (
                                  <div
                                    style={{
                                      backgroundColor: surfacePalette.cardBg,
                                      borderColor: surfacePalette.cardBorder,
                                      color: surfacePalette.fg,
                                    }}
                                    className="absolute right-0 bottom-9 z-30 w-44 rounded-2xl border shadow-xl p-1 space-y-0.5 text-xs"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMenuOpenTurnId(null);
                                        void handleCopyText(turn.text);
                                      }}
                                      className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-left nawak-row-interactive"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>{t.copyContent}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMenuOpenTurnId(null);
                                        cancelDictation();
                                        void stopAllSpeechAndStreams();
                                        handoffVoiceToNgobrol(voiceConvIdRef.current, transcriptTurns);
                                      }}
                                      className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-left nawak-row-interactive"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                      <span>{t.voiceContinueNgobrol}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMenuOpenTurnId(null);
                                        cancelDictation();
                                        void stopAllSpeechAndStreams();
                                        handoffVoiceToStudio(transcriptTurns, turn.text);
                                      }}
                                      className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-left nawak-row-interactive"
                                    >
                                      <Layers className="w-3.5 h-3.5" />
                                      <span>{t.voiceSendStudio}</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : transcriptExpanded ? (
                <button
                  type="button"
                  onClick={() => setTranscriptExpanded(false)}
                  style={{ color: surfacePalette.muted }}
                  className="nk-text-caption font-medium px-3 py-1.5 touch-manipulation"
                >
                  {isEn ? 'Hide transcript' : 'Sembunyikan transkrip'}
                </button>
              ) : null}
          </div>
        </div>
      </main>

      {/* Fullscreen-minimal controls: X bottom-left, mic bottom-right */}
      <footer
        style={{
          paddingBottom:
            'calc(max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--kb-inset, 0px)) + 1rem)',
        }}
        className="nv14-footer z-20 w-full px-6 sm:px-8"
      >
        <div className="max-w-2xl mx-auto space-y-3">
          {cameraAttachment && (
            <div className="flex items-center">
              <div
                style={{
                  backgroundColor: surfacePalette.cardBg,
                  borderColor: surfacePalette.cardBorder,
                }}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border text-xs"
              >
                <img
                  src={cameraAttachment.previewUrl}
                  alt={cameraAttachment.name}
                  className="w-6 h-6 rounded-full object-cover"
                />
                <span className="max-w-[180px] truncate font-medium">
                  {isEn ? 'Camera frame' : 'Frame kamera'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(cameraAttachment.previewUrl);
                    setCameraAttachment(null);
                  }}
                  aria-label="Hapus frame kamera"
                  className="w-5 h-5 rounded-full inline-flex items-center justify-center opacity-75 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSendComposer}
            className={`nv14-text-row${isTextRowOpen ? '' : ' is-hidden'}`}
            aria-hidden={!isTextRowOpen}
          >
            <button
              type="button"
              tabIndex={isTextRowOpen ? 0 : -1}
              onClick={() => setLiveCameraOpen(true)}
              aria-label={isEn ? 'Share camera frame' : 'Bagikan frame kamera'}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 text-white/75 hover:text-white touch-manipulation"
            >
              <Camera className="w-[18px] h-[18px]" />
            </button>
            <textarea
              ref={composerTextareaRef}
              rows={1}
              tabIndex={isTextRowOpen ? 0 : -1}
              enterKeyHint="enter"
              value={composerInput}
              onChange={(e) => setComposerInput(e.target.value)}
              onKeyDown={(e) =>
                handleComposerKeyDown(e, () => handleSendComposer(), settings.enterToSend)
              }
              placeholder={
                isEn
                  ? 'Write a message for NawakVoice…'
                  : 'Tulis pesan untuk NawakVoice…'
              }
              aria-label={t.voicePlaceholder}
              style={{ height: '38px' }}
              className="resize-none min-h-[38px] max-h-[120px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere]"
            />
            <button
              type="submit"
              tabIndex={isTextRowOpen ? 0 : -1}
              disabled={!composerInput.trim() && !cameraAttachment}
              aria-label={t.sendLabel}
              className="nv14-send-btn touch-manipulation"
            >
              <ArrowUp className="w-[18px] h-[18px]" />
            </button>
          </form>
          <div className="nv14-voice-wrap">
            <div
              className="nv14-voice-dock"
              data-session={sessionActive ? 'on' : 'off'}
              data-controls={sessionActive && controlsVisible ? 'show' : 'hide'}
            >
              <button
                type="button"
                className="nv14-dock-btn kb touch-manipulation"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  if (sessionActive || v14RootState !== 'idle') {
                    handleEndSession();
                    setComposerOpen(true);
                    window.setTimeout(() => composerTextareaRef.current?.focus(), 140);
                    return;
                  }
                  setComposerOpen((prev) => {
                    const next = !prev;
                    if (next) {
                      window.setTimeout(() => composerTextareaRef.current?.focus(), 120);
                    } else {
                      composerTextareaRef.current?.blur();
                    }
                    return next;
                  });
                }}
                aria-label={isEn ? 'Type message' : 'Ketik pesan'}
                aria-pressed={isTextRowOpen}
                title={isEn ? 'Type message' : 'Ketik pesan'}
                tabIndex={sessionActive && controlsVisible ? 0 : -1}
                aria-hidden={!(sessionActive && controlsVisible)}
              >
                <Keyboard className="w-5 h-5" />
              </button>
              <div className="nv14-voice-center">
                <span className="nv14-voice-ring" aria-hidden="true" />
                <span className="nv14-voice-ring r2" aria-hidden="true" />
                <button
                  type="button"
                  onClick={handleMicButtonTap}
                  aria-label={
                    v14RootState === 'speaking'
                      ? 'NawakVoice berbicara — ketuk untuk menyela'
                      : v14RootState === 'listening'
                        ? 'Mendengarkan — ketuk kalau selesai bicara'
                        : v14RootState === 'thinking'
                          ? 'NawakVoice berpikir'
                          : 'Bicara langsung dengan NawakVoice — ketuk untuk mulai'
                  }
                  className="nv14-voice-btn touch-manipulation"
                  style={{
                    transform: `scale(${(1 + orbAudioLevel * 0.07).toFixed(4)})`,
                  }}
                >
                  <Mic className="w-[27px] h-[27px]" />
                </button>
              </div>
              <button
                type="button"
                className="nv14-dock-btn close touch-manipulation"
                onClick={handleEndSession}
                aria-label={isEn ? 'End voice session' : 'Akhiri sesi bicara'}
                title={isEn ? 'End session' : 'Akhiri sesi'}
                tabIndex={sessionActive && controlsVisible ? 0 : -1}
                aria-hidden={!(sessionActive && controlsVisible)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      <MediaLightboxViewer media={lightboxMedia} onClose={() => setLightboxMedia(null)} />

      <CameraCaptureModal
        open={cameraModalOpen}
        reducedMotion={reducedMotion}
        labels={{
          title: isEn ? 'Stream Camera Frame' : 'Ambil Frame Kamera',
          capture: isEn ? 'Capture frame' : 'Ambil foto',
          switchCamera: isEn ? 'Switch camera' : 'Putar kamera',
          chooseGallery: isEn ? 'Choose photo' : 'Pilih foto',
          unavailable: isEn
            ? 'Camera preview unavailable. Pick an image from gallery instead.'
            : 'Kamera tidak tersedia. Pilih gambar dari galeri sebagai gantinya.',
          close: isEn ? 'Close camera' : 'Tutup kamera',
        }}
        onClose={() => setCameraModalOpen(false)}
        onCaptureFile={handleAttachCameraFile}
        onFallbackInput={() => cameraFallbackInputRef.current?.click()}
      />

      <LiveCameraSheet open={liveCameraOpen} isEn={isEn} onClose={() => setLiveCameraOpen(false)} onFrame={(file) => { handleAttachCameraFile(file); setLiveCameraOpen(false); }} />

      <VoiceCalibrationDrawer
        open={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
      />

      <VoiceSettingsModal
        open={voiceSettingsOpen}
        onClose={() => setVoiceSettingsOpen(false)}
        nightMode={isDarkSurface}
        palette={activeVoicePalette}
        onPreviewVoice={(text) => { void handlePreviewVoiceText(text); }}
        onOpenAudioSheet={() => {
          void refreshAudioDevices();
          setAudioSheetOpen(true);
        }}
        onOpenCalibration={() => setCalibrationOpen(true)}
      />
    </div>
  );
};
