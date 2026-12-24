import { useCallback, useEffect, useRef, useState } from 'react';
import type { ResolvedLanguageCode } from '../types/nawakai';
import { SPEECH_LOCALES } from '../utils/i18n';
import {
  isNativeApp,
  startNativeSpeechDictation,
  stopNativeSpeechDictation,
  subscribeSpeechDictationEvents,
} from '../utils/nativeBridge';

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResultItem {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: ArrayLike<SpeechRecognitionResultItem>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

export interface UseSpeechDictationOptions {
  language: ResolvedLanguageCode;
  reducedMotion: boolean;
  onStopCommit: (transcript: string) => void;
  onSendCommit: (transcript: string) => void;
  onInfoToast?: (message: string) => void;
  onErrorState?: (message: string) => void;
  autoCommitSilenceMs?: number;
  activationMode?: 'default'|'isolation'|'push_to_talk';
}

const BAR_COUNT = 15;
const ENVELOPE_WEIGHTS = [
  0.18, 0.24, 0.34, 0.44, 0.58, 0.78, 0.94, 1.0, 0.94, 0.78, 0.58, 0.44, 0.34, 0.24, 0.18,
];

function buildInitialBars(): number[] {
  return Array.from({ length: BAR_COUNT }, (_, idx) => Math.max(0.14, ENVELOPE_WEIGHTS[idx] * 0.25));
}

const INITIAL_BARS = buildInitialBars();

export function useSpeechDictation({
  language,
  reducedMotion,
  onStopCommit,
  onSendCommit,
  onInfoToast,
  onErrorState,
  autoCommitSilenceMs,
  activationMode = 'default',
}: UseSpeechDictationOptions) {
  const [isDictating, setIsDictating] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [statusHint, setStatusHint] = useState('');
  const [barLevels, setBarLevels] = useState<number[]>(INITIAL_BARS);

  const onStopCommitRef = useRef(onStopCommit);
  onStopCommitRef.current = onStopCommit;
  const onSendCommitRef = useRef(onSendCommit);
  onSendCommitRef.current = onSendCommit;
  const onInfoToastRef = useRef(onInfoToast);
  onInfoToastRef.current = onInfoToast;
  const onErrorStateRef = useRef(onErrorState);
  onErrorStateRef.current = onErrorState;

  const isDictatingRef = useRef(false);
  const transcriptRef = useRef('');
  const finalSegmentsRef = useRef('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const nativeUnlistenRef = useRef<(() => void) | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const nativeLevelRef = useRef(0);
  const hasRealAudioRef = useRef(false);
  const isNativeSessionRef = useRef(false);

  const cleanupResources = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      recognitionRef.current = null;
    }
    if (isNativeSessionRef.current) {
      isNativeSessionRef.current = false;
      void stopNativeSpeechDictation();
    }
    if (nativeUnlistenRef.current) {
      nativeUnlistenRef.current();
      nativeUnlistenRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    hasRealAudioRef.current = false;
    nativeLevelRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  const startWaveformLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (reducedMotion) {
      setBarLevels(
        Array.from({ length: BAR_COUNT }, (_, i) => Math.max(0.18, ENVELOPE_WEIGHTS[i] * 0.72))
      );
      return;
    }

    let phase = 0;
    let lastEmit = 0;
    const freqData = new Uint8Array(64);

    const tick = (now: number) => {
      if (!isDictatingRef.current) return;
      if (now - lastEmit >= 65) {
        lastEmit = now;
        phase += 0.28;

        let energy = nativeLevelRef.current;
        if (analyserRef.current) {
          analyserRef.current.getByteFrequencyData(freqData);
          let sum = 0;
          const bins = Math.min(24, freqData.length);
          for (let i = 0; i < bins; i++) sum += freqData[i];
          energy = Math.min(1, (sum / (bins * 255)) * 2.2);
          hasRealAudioRef.current = true;
        }

        const next = Array.from({ length: BAR_COUNT }, (_, idx) => {
          const weight = ENVELOPE_WEIGHTS[idx];
          const wave =
            0.35 +
            0.35 * Math.sin(phase + idx * 0.55) +
            0.3 * Math.cos(phase * 1.35 - idx * 0.42);
          const dynamicEnergy = hasRealAudioRef.current
            ? Math.max(0.16, energy * 0.88 + wave * 0.22)
            : 0.28 + wave * 0.48;
          return Math.min(1, Math.max(0.14, weight * dynamicEnergy));
        });
        setBarLevels(next);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [reducedMotion]);

  const startMicAnalyser = async () => {
    // Never open WebView getUserMedia concurrently on native Android so SpeechRecognizer keeps exclusive mic access
    if (isNativeApp()) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: activationMode==='isolation', autoGainControl: activationMode!=='isolation' } });
      if (!isDictatingRef.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.7;
      source.connect(analyser);
      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      hasRealAudioRef.current = true;
    } catch {
      // Fall back to organic listening wave when mic stream is busy or blocked
    }
  };

  const stopAndCommit = useCallback(
    (mode: 'edit' | 'send' | 'cancel') => {
      const wasActive =
        isDictatingRef.current ||
        transcriptRef.current.length > 0 ||
        finalSegmentsRef.current.length > 0;
      const text = transcriptRef.current.trim();
      isDictatingRef.current = false;
      cleanupResources();

      if (mode === 'cancel') {
        transcriptRef.current = '';
        finalSegmentsRef.current = '';
        if (wasActive) {
          setIsDictating(false);
          setBarLevels(INITIAL_BARS);
          setStatusHint('');
          setLiveTranscript('');
        }
        return;
      }

      setIsDictating(false);
      setBarLevels(INITIAL_BARS);
      setStatusHint('');

      if (mode === 'send') {
        transcriptRef.current = '';
        finalSegmentsRef.current = '';
        setLiveTranscript('');
        if (text) {
          onSendCommitRef.current(text);
        } else {
          onInfoToastRef.current?.(
            language === 'en'
              ? 'No speech captured yet. Please speak or type your message.'
              : 'Belum ada suara yang tertangkap. Silakan bicara atau ketik pesan.'
          );
        }
        return;
      }

      // mode === 'edit'
      transcriptRef.current = '';
      finalSegmentsRef.current = '';
      setLiveTranscript('');
      if (text) {
        onStopCommitRef.current(text);
      }
    },
    [cleanupResources, language]
  );

  const startDictation = useCallback(async () => {
    if (isDictatingRef.current) {
      stopAndCommit('edit');
      return;
    }

    transcriptRef.current = '';
    finalSegmentsRef.current = '';
    setLiveTranscript('');
    setStatusHint(language === 'en' ? 'Listening...' : 'Mendengarkan suara...');
    isDictatingRef.current = true;
    setIsDictating(true);
    startWaveformLoop();

    const locale = SPEECH_LOCALES[language] || 'id-ID';

    if (isNativeApp()) {
      isNativeSessionRef.current = true;
      let nativeErrorHandled = false;
      nativeUnlistenRef.current = subscribeSpeechDictationEvents({
        onResult: (evt) => {
          if (!isDictatingRef.current) return;
          const clean = evt.transcript.trim();
          if (!clean) return;
          transcriptRef.current = clean;
          setLiveTranscript(clean);
          setStatusHint('');
          // Endpointing klien: jalur native sebelumnya TIDAK punya timer
          // silence, jadi commit menunggu onResults Android (endpointing
          // default lambat, bisa 2-3 dtk). Interim yang stabil selama
          // autoCommitSilenceMs langsung commit dari teks interim terakhir.
          if (autoCommitSilenceMs && autoCommitSilenceMs > 0) {
            if (silenceTimerRef.current !== null) window.clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = window.setTimeout(() => {
              if (isDictatingRef.current && transcriptRef.current.trim()) stopAndCommit('edit');
            }, autoCommitSilenceMs);
          }
        },
        onLevel: (level) => {
          nativeLevelRef.current = level;
          hasRealAudioRef.current = true;
        },
        onState: (evt) => {
          if (!isDictatingRef.current) return;
          if (evt.state === 'error') {
            nativeErrorHandled = true;
            const errMsg =
              evt.message ||
              (language === 'en'
                ? 'Speech service unavailable on this device'
                : 'Layanan pengenalan suara belum tersedia');
            isDictatingRef.current = false;
            setIsDictating(false);
            cleanupResources();
            setBarLevels(INITIAL_BARS);
            setStatusHint('');
            if (onErrorStateRef.current) {
              onErrorStateRef.current(errMsg);
            } else {
              onInfoToastRef.current?.(errMsg);
            }
          } else if (evt.state === 'stopped' && isDictatingRef.current) {
            stopAndCommit('edit');
          }
        },
      });

      const started = await startNativeSpeechDictation(locale);
      if (started.started) {
        return;
      }
      isNativeSessionRef.current = false;
      isDictatingRef.current = false;
      setIsDictating(false);
      cleanupResources();
      setBarLevels(INITIAL_BARS);
      setStatusHint('');
      if (!nativeErrorHandled) {
        const fallbackMsg =
          started.reason === 'permission_required'
            ? language === 'en'
              ? 'Microphone permission required — allow access and tap mic again.'
              : 'Izin mikrofon diperlukan — izinkan lalu ketuk ikon mikrofon lagi.'
            : language === 'en'
              ? 'Speech recognition unavailable on this device — use keyboard input.'
              : 'Layanan pengenalan suara Google belum tersedia — gunakan input teks.';
        if (onErrorStateRef.current) {
          onErrorStateRef.current(fallbackMsg);
        } else {
          onInfoToastRef.current?.(fallbackMsg);
        }
      }
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    void startMicAnalyser();

    if (!SpeechRec) {
      setStatusHint(
        language === 'en'
          ? 'Browser speech-to-text unavailable — audio monitor active'
          : 'Dikte browser tidak aktif — ketuk stop untuk kembali mengetik'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = locale;
      rec.interimResults = true;
      rec.continuous = true;

      rec.onresult = (event) => {
        if (!isDictatingRef.current) return;
        let interim = '';
        let finals = '';
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item[0]?.transcript ?? '';
          if (item.isFinal) {
            finals += `${text} `;
          } else {
            interim += text;
          }
        }
        const combined = `${finals}${interim}`.replace(/\s+/g, ' ').trim();
        finalSegmentsRef.current = finals.trim();
        transcriptRef.current = combined;
        setLiveTranscript(combined);
        if (combined) {
          setStatusHint('');
          if (autoCommitSilenceMs && autoCommitSilenceMs > 0) {
            if (silenceTimerRef.current !== null) {
              window.clearTimeout(silenceTimerRef.current);
            }
            silenceTimerRef.current = window.setTimeout(() => {
              if (isDictatingRef.current && transcriptRef.current.trim()) {
                stopAndCommit('edit');
              }
            }, autoCommitSilenceMs);
          }
        }
      };

      rec.onerror = (err) => {
        if (!isDictatingRef.current) return;
        if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
          setStatusHint(
            language === 'en'
              ? 'Microphone permission needed'
              : 'Izin mikrofon diperlukan untuk dikte suara'
          );
        }
      };

      rec.onend = () => {
        if (isDictatingRef.current) {
          stopAndCommit('edit');
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setStatusHint(
        language === 'en'
          ? 'Could not start speech recognition'
          : 'Gagal memulai pengenalan suara'
      );
    }
  }, [autoCommitSilenceMs, cleanupResources, language, startWaveformLoop, stopAndCommit]);

  const stopToEdit = useCallback(() => stopAndCommit('edit'), [stopAndCommit]);
  const stopAndSend = useCallback(() => stopAndCommit('send'), [stopAndCommit]);
  const cancelDictation = useCallback(() => stopAndCommit('cancel'), [stopAndCommit]);

  return {
    isDictating,
    liveTranscript,
    statusHint,
    barLevels,
    startDictation,
    stopToEdit,
    stopAndSend,
    cancelDictation,
  };
}
