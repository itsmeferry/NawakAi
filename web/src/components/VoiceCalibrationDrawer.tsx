import React, { useState } from 'react';
import { Activity, CheckCircle2, Gauge, Smartphone, Volume2, X } from 'lucide-react';
import { getBffBaseUrl } from '../services/bffClient';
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
  const [testing, setTesting] = useState(false);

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
    setTesting(true);
    const t0 = performance.now();
    try {
      const res = await fetch(`${getBffBaseUrl()}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'Ucapkan satu kalimat sapaan singkat.',
          comboTier: 'combo-fast',
        }),
      });
      const reader = res.body?.getReader();
      if (reader) {
        await reader.read();
        const elapsed = Math.round(performance.now() - t0);
        setTtfaMs(elapsed);
        reader.cancel().catch(() => {});
      } else {
        setTtfaMs(Math.round(performance.now() - t0));
      }
    } catch {
      setTtfaMs(null);
    } finally {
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
