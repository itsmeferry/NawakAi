import React, { useEffect, useRef, useState } from 'react';
import { Activity, CheckCircle2, Gauge, Smartphone, Volume2, X } from 'lucide-react';
import { fetchBffStream } from '../services/bffClient';
import { resolveAgentRoute } from '../services/agentRoute';
import { VOICE_PERSONAS } from '../services/voiceStreamEngine';
import type { VoicePersonaId } from '../types/nawakai';
import { isNativeApp, speakSentenceChunk } from '../utils/nativeBridge';

const QA_STORAGE_KEY = 'nawakai_voice_android17_qa_v1';
const VAD_STORAGE_KEY = 'nawakai_voice_vad_threshold_v1';

interface QaItem {
  id: string;
  label: string;
  detail: string;
}

const ANDROID_17_QA_ITEMS: QaItem[] = [
  { id: 'audio_focus', label: 'AudioFocusRequest', detail: 'Audio musik/video meredup otomatis saat NawakVoice bicara.' },
  { id: 'bt_media', label: 'Tombol Headset Bluetooth (MediaSession)', detail: 'Tekan tombol play/mic di TWS untuk toggle mikrofon.' },
  { id: 'app_bubble', label: 'App Bubble NawakVoice', detail: 'Bubble mengambang membuka sesi suara instan.' },
  { id: 'qs_tile', label: 'Quick Settings Tile', detail: 'Ubin NawakVoiceTileService langsung memulai sesi suara.' },
  { id: 'personas', label: '3 Persona (Santai, Fokus, Malam)', detail: 'Tempo, pitch, dan volume berbeda sesuai persona.' },
];

function loadQaState(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(QA_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function loadVadThreshold(): number {
  try {
    const n = Number(localStorage.getItem(VAD_STORAGE_KEY));
    return Number.isFinite(n) && n >= 0.1 && n <= 0.9 ? n : 0.35;
  } catch {
    return 0.35;
  }
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export const VoiceCalibrationDrawer: React.FC<Props> = ({ open, onClose }) => {
  const [qaState, setQaState] = useState<Record<string, boolean>>(loadQaState);
  const [vadThreshold, setVadThreshold] = useState<number>(loadVadThreshold);
  const [ttfaMs, setTtfaMs] = useState<number | null>(null);
  const [ttfaError, setTtfaError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const benchmarkAbortRef = useRef<AbortController | null>(null);

  // Tutup panel / unmount membatalkan benchmark yang masih berjalan,
  // agar tidak ada hasil TTFA basi yang muncul belakangan.
  useEffect(() => {
    if (!open) benchmarkAbortRef.current?.abort();
  }, [open]);
  useEffect(() => () => benchmarkAbortRef.current?.abort(), []);

  if (!open) return null;

  const toggleQa = (id: string) => {
    setQaState((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(QA_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const handleVadChange = (value: number) => {
    setVadThreshold(value);
    try {
      localStorage.setItem(VAD_STORAGE_KEY, String(value));
    } catch {
      // Ignore storage error
    }
  };

  const runTtfaBenchmark = async () => {
    benchmarkAbortRef.current?.abort();
    const ctrl = new AbortController();
    benchmarkAbortRef.current = ctrl;
    setTesting(true);
    setTtfaMs(null);
    setTtfaError(null);
    const timeoutMs = 20_000;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, timeoutMs);
    const t0 = performance.now();
    try {
      // Jalur yang sama dengan NawakVoice asli: helper BFF ber-auth
      // (refresh proaktif single-flight) + route Voice Tier 1 Cepat.
      const res = await fetchBffStream(
        '/chat/stream',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
          body: JSON.stringify({
            prompt: 'Ucapkan satu kalimat sapaan singkat.',
            comboTier: 'combo-fast',
            route: resolveAgentRoute({ surface: 'Voice', tier: 'fast_agent', branch: 'voice' }),
          }),
          signal: ctrl.signal,
        },
        { timeoutMs }
      );
      if (!res.ok) {
        const detail = (await res.json().catch(() => null)) as
          | { message?: string; error?: string }
          | null;
        throw new Error(
          `Server menolak benchmark (HTTP ${res.status})${detail?.message ? `: ${detail.message}` : ''}.`
        );
      }
      if (!res.body) {
        throw new Error('Server tidak mengirim stream, TTFA tidak dapat diukur.');
      }
      // TTFA hanya sah saat delta teks pertama benar-benar tiba:
      // header 200 / byte pertama / event done tanpa delta bukan audio.
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let firstDeltaAt: number | null = null;
      try {
        while (firstDeltaAt === null) {
          const remainingMs = timeoutMs - (performance.now() - t0);
          if (remainingMs <= 0) {
            timedOut = true;
            throw new DOMException('Aborted', 'AbortError');
          }
          const { value, done } = await Promise.race([
            reader.read(),
            new Promise<never>((_, reject) => {
              const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
              if (ctrl.signal.aborted) onAbort();
              else ctrl.signal.addEventListener('abort', onAbort, { once: true });
              window.setTimeout(onAbort, remainingMs);
            }),
          ]);
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            let data: { delta?: unknown; error?: unknown };
            try {
              data = JSON.parse(payload) as { delta?: unknown; error?: unknown };
            } catch {
              continue;
            }
            if (typeof data.error === 'string' && data.error) {
              throw new Error(`Stream gagal: ${data.error}`);
            }
            if (typeof data.delta === 'string' && data.delta.length > 0) {
              firstDeltaAt = performance.now();
              break;
            }
          }
        }
      } finally {
        reader.cancel().catch(() => {});
      }
      if (firstDeltaAt === null) {
        throw new Error('Stream selesai tanpa delta teks, TTFA tidak dapat diukur.');
      }
      setTtfaMs(Math.round(firstDeltaAt - t0));
    } catch (err) {
      // Jujur: timeout/abort/error tidak menghasilkan angka TTFA.
      setTtfaMs(null);
      if (timedOut) {
        setTtfaError(`Timeout ${Math.round(timeoutMs / 1000)} detik: delta pertama belum tiba.`);
      } else if (err instanceof Error && err.name === 'AbortError') {
        setTtfaError('Benchmark dibatalkan sebelum delta pertama tiba.');
      } else if (err instanceof Error && err.name === 'TimeoutError') {
        setTtfaError(`Timeout ${Math.round(timeoutMs / 1000)} detik: server belum merespons.`);
      } else {
        setTtfaError(err instanceof Error ? err.message : 'Benchmark gagal: kesalahan tidak dikenal.');
      }
    } finally {
      window.clearTimeout(timer);
      if (benchmarkAbortRef.current === ctrl) benchmarkAbortRef.current = null;
      setTesting(false);
    }
  };

  const testPersona = (id: VoicePersonaId) => {
    const p = VOICE_PERSONAS[id];
    void speakSentenceChunk(
      `Halo, ini uji suara persona ${p.shortLabel}.`,
      'id-ID',
      { rate: p.ttsRate, pitch: p.ttsPitch, volume: p.ttsVolume }
    );
  };

  const doneCount = ANDROID_17_QA_ITEMS.filter((i) => qaState[i.id]).length;

  return (
    <div
      style={{ backgroundColor: 'var(--md-scrim)' }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-[28px] border p-5 space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />
            <h2 className="font-display font-bold text-base">Kalibrasi &amp; QA NawakVoice</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel kalibrasi"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Task #12: TTFA Latency & Barge-In */}
        <div
          style={{
            backgroundColor: 'var(--md-surface-container)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="rounded-2xl border p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Activity style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
              <span>Uji Latensi Streaming TTS (Target &lt;800 ms)</span>
            </div>
            {ttfaMs !== null && (
              <span
                style={{
                  backgroundColor: ttfaMs < 800 ? 'var(--md-success-container)' : 'var(--md-warning-container)',
                  color: ttfaMs < 800 ? 'var(--md-on-success-container)' : 'var(--md-on-warning-container)',
                }}
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-full tabular-nums"
              >
                {ttfaMs} ms
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void runTtfaBenchmark()}
            disabled={testing}
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="min-h-[38px] px-4 rounded-xl text-xs font-semibold disabled:opacity-50 m3-pressable"
          >
            {testing ? 'Mengukur TTFA...' : 'Uji Time-to-First-Audio'}
          </button>
          {ttfaError && (
            <p style={{ color: 'var(--md-error)' }} className="text-[11px]" role="alert">
              {ttfaError}
            </p>
          )}

          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Sensitivitas Barge-In (VAD Threshold)</span>
              <span className="font-mono tabular-nums">{vadThreshold.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.9}
              step={0.05}
              value={vadThreshold}
              onChange={(e) => handleVadChange(Number(e.target.value))}
              className="w-full accent-[var(--md-primary)]"
            />
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px]">
              Nilai lebih tinggi mencegah interupsi palsu di area bising.
            </p>
          </div>
        </div>

        {/* Persona Quick Test */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Volume2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
            <span>Uji Cepat 3 Persona</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(['santai', 'fokus', 'malam'] as VoicePersonaId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                onClick={() => testPersona(pid)}
                style={{
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[38px] px-3 rounded-xl border text-xs font-semibold nawak-row-interactive m3-pressable"
              >
                {VOICE_PERSONAS[pid].shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Task #11: Android 17 Physical Device QA Checklist */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Smartphone style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
              Checklist QA Android 17 ({doneCount}/{ANDROID_17_QA_ITEMS.length})
            </span>
            <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px]">
              {isNativeApp() ? 'Perangkat Native' : 'Web Preview'}
            </span>
          </div>
          <div className="space-y-1.5">
            {ANDROID_17_QA_ITEMS.map((item) => {
              const checked = Boolean(qaState[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleQa(item.id)}
                  style={{
                    backgroundColor: checked ? 'var(--md-success-container)' : 'var(--md-surface-container)',
                    borderColor: checked ? 'var(--md-success)' : 'var(--md-outline-variant)',
                    color: checked ? 'var(--md-on-success-container)' : 'var(--md-on-surface)',
                  }}
                  className="w-full text-left p-3 rounded-xl border flex items-start gap-2.5 text-xs m3-pressable"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 opacity-85" />
                  <div className="min-w-0">
                    <div className="font-semibold">{item.label}</div>
                    <div className="text-[11px] opacity-80">{item.detail}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
