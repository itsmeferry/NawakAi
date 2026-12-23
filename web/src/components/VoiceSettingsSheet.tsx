import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bluetooth,
  Brain,
  Check,
  Cpu,
  Gauge,
  Globe,
  Headphones,
  Mic,
  Moon,
  Radio,
  RefreshCw,
  Sparkles,
  Speaker,
  Terminal,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { VOICE_PERSONAS, VOICE_PRESETS } from '../services/voiceStreamEngine';
import { useApp } from '../state/AppContext';
import type {
  VoiceActivationMode,
  VoiceModelEngineId,
  VoicePersonaId,
  VoicePresetId,
  VoiceThinkingLevel,
} from '../types/nawakai';
import { triggerHapticLight } from '../utils/nativeBridge';
import { VoiceCalibrationDrawer } from './VoiceCalibrationDrawer';

interface VoiceSettingsContentProps {
  onOpenAudioSheet?: () => void;
  onOpenCalibration?: () => void;
  nightMode?: boolean;
}

const SPEED_DOTS = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4];

export const VoiceSettingsContent: React.FC<VoiceSettingsContentProps> = ({
  onOpenAudioSheet,
  onOpenCalibration,
  nightMode = false,
}) => {
  const {
    activeLanguage,
    reducedMotion,
    settings,
    updateSettings,
    audioDevices,
    selectedAudioDeviceId,
    refreshAudioDevices,
    selectAudioDevice,
  } = useApp();

  const isEn = activeLanguage === 'en';
  const [inlineAudioOpen, setInlineAudioOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [systemVoices, setSystemVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [inlineFeedback, setInlineFeedback] = useState<string | null>(null);
  const feedbackTimerRef = React.useRef<number | null>(null);
  const flashFeedback = React.useCallback((msg: string) => {
    setInlineFeedback(msg);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setInlineFeedback(null), 2200);
  }, []);
  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const raw = window.speechSynthesis.getVoices();
      const sorted = [...raw].sort((a, b) => {
        const aPref = a.lang.toLowerCase().startsWith('id') || a.lang.toLowerCase().startsWith('en') ? 0 : 1;
        const bPref = b.lang.toLowerCase().startsWith('id') || b.lang.toLowerCase().startsWith('en') ? 0 : 1;
        if (aPref !== bPref) return aPref - bPref;
        return a.name.localeCompare(b.name);
      });
      setSystemVoices(sorted.slice(0, 14));
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const activePresetId: VoicePresetId = settings.voicePreset ?? 'nadia';
  const activeActivation: VoiceActivationMode = settings.voiceActivationMode ?? 'default';
  const activeModelEngine: VoiceModelEngineId = settings.voiceModelEngine ?? 'auto';
  const activeThinkingLevel: VoiceThinkingLevel = settings.voiceThinkingLevel ?? 'minimal';
  const rate = Math.max(0.8, Math.min(1.4, settings.speechRate || 1.0));
  const ratePct = ((rate - 0.8) / 0.6) * 100;

  const activeAudioDev =
    audioDevices.find((d) => d.id === selectedAudioDeviceId) ?? audioDevices[0];

  const palette = nightMode
    ? {
        surface: '#161D2B',
        surfaceHigh: '#1F283B',
        border: 'rgba(148, 173, 224, 0.18)',
        activeBg: '#233559',
        activeBorder: '#7BA8FF',
        activeFg: '#DCE8FF',
        fg: '#E3EAF8',
        muted: '#9AA9C6',
      }
    : {
        surface: 'var(--md-surface-container)',
        surfaceHigh: 'var(--md-surface-container-high)',
        border: 'var(--md-outline-variant)',
        activeBg: 'color-mix(in srgb, var(--md-primary-container) 78%, var(--md-surface-container-low))',
        activeBorder: 'var(--md-primary)',
        activeFg: 'var(--md-on-primary-container)',
        fg: 'var(--md-on-surface)',
        muted: 'var(--md-on-surface-variant)',
      };

  const personalityCards: {
    id: VoicePersonaId;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'santai',
      label: VOICE_PERSONAS.santai.label,
      subtitle: isEn ? 'Warm & casual' : 'Ramah & santai',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'fokus',
      label: VOICE_PERSONAS.fokus.label,
      subtitle: isEn ? 'Crisp & direct' : 'Ringkas & tegas',
      icon: <Zap className="w-4 h-4" />,
    },
    {
      id: 'malam',
      label: VOICE_PERSONAS.malam.label,
      subtitle: isEn ? 'Soft & restful' : 'Lembut & tenang',
      icon: <Moon className="w-4 h-4" />,
    },
  ];

  const voicePresetCards: VoicePresetId[] = ['nadia', 'arga', 'sena'];

  const activationCards: {
    id: VoiceActivationMode;
    label: string;
    desc: string;
  }[] = [
    {
      id: 'default',
      label: 'Default',
      desc: isEn ? 'Best for normal environments.' : 'Cocok untuk lingkungan normal.',
    },
    {
      id: 'isolation',
      label: 'Isolation',
      desc: isEn ? 'Closer mic focus & noise rejection.' : 'Fokus jarak dekat & redam bising.',
    },
    {
      id: 'push_to_talk',
      label: 'Push-to-Talk',
      desc: isEn ? 'Tap orb or mic for manual control.' : 'Ketuk mikrofon untuk kendali penuh.',
    },
  ];

  const modelEngines: { id: VoiceModelEngineId; label: string; desc: string }[] = [
    { id: 'auto', label: 'Auto Smart Routing', desc: isEn ? 'Adaptive lowest latency' : 'Otomatis cepat & adaptif' },
    { id: 'combo-fast', label: 'Nawak Fast', desc: isEn ? 'Ultra-low TTFA response' : 'Respon suara super cepat' },
    { id: 'combo-structured', label: 'Nawak Pro', desc: isEn ? 'Richer reasoning & nuance' : 'Penalaran lebih mendalam' },
    { id: 'gemini-flash', label: 'Gemini Flash', desc: isEn ? 'Direct Flash streaming' : 'Aliran langsung Flash' },
  ];

  const thinkingLevels: { id: VoiceThinkingLevel; label: string }[] = [
    { id: 'minimal', label: 'Minimal' },
    { id: 'low', label: 'Low' },
    { id: 'medium', label: 'Medium' },
    { id: 'high', label: 'High' },
  ];

  return (
    <div className="space-y-5">
      {/* Section 0: Model Engine & System Instructions */}
      <div className="space-y-2.5">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5 flex items-center gap-1.5">
          <Cpu className="w-4 h-4 opacity-80" />
          <span>{isEn ? 'Model Engine' : 'Model & Mesin Suara'}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {modelEngines.map((engine) => {
            const active = activeModelEngine === engine.id;
            return (
              <button
                key={engine.id}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voiceModelEngine: engine.id });
                }}
                style={{
                  backgroundColor: active ? palette.activeBg : palette.surface,
                  borderColor: active ? palette.activeBorder : palette.border,
                  color: active ? palette.activeFg : palette.fg,
                }}
                className="rounded-2xl border p-2.5 text-left m3-transition m3-pressable touch-manipulation"
              >
                <div className="text-xs font-semibold truncate">{engine.label}</div>
                <div className="text-[10.5px] opacity-75 truncate mt-0.5">{engine.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* System Instructions */}
      <div className="space-y-2">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5 flex items-center gap-1.5">
          <Terminal className="w-4 h-4 opacity-80" />
          <span>System Instructions</span>
        </div>
        <textarea
          rows={2}
          enterKeyHint="enter"
          value={settings.voiceSystemInstructions || ''}
          onChange={(e) => updateSettings({ voiceSystemInstructions: e.target.value })}
          placeholder={
            isEn
              ? 'Custom persona rules (e.g. reply concisely in casual Indonesian)...'
              : 'Atur peran atau instruksi suara khusus (mis. jawab ringkas dan santai)...'
          }
          style={{
            backgroundColor: palette.surface,
            borderColor: palette.border,
            color: palette.fg,
          }}
          className="w-full rounded-2xl border px-3 py-2.5 text-xs leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]"
        />
      </div>

      {/* Thinking Level */}
      <div className="space-y-2">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5 flex items-center gap-1.5">
          <Brain className="w-4 h-4 opacity-80" />
          <span>Thinking Level</span>
        </div>
        <div
          style={{ backgroundColor: palette.surface, borderColor: palette.border }}
          className="grid grid-cols-4 gap-1 p-1 rounded-2xl border"
        >
          {thinkingLevels.map((lvl) => {
            const active = activeThinkingLevel === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voiceThinkingLevel: lvl.id });
                }}
                style={
                  active
                    ? {
                        backgroundColor: palette.activeBg,
                        color: palette.activeFg,
                      }
                    : { color: palette.muted }
                }
                className="min-h-[36px] rounded-xl text-xs font-semibold transition-colors m3-pressable touch-manipulation"
              >
                {lvl.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 1: Gaya Bicara (Personality) */}
      <div className="space-y-2">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5">
          {isEn ? 'Personality' : 'Gaya Bicara'}
        </div>
        <div
          data-no-drawer-swipe="true"
          className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1"
        >
          {personalityCards.map((item) => {
            const active = settings.voicePersona === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voicePersona: item.id });
                }}
                style={{
                  backgroundColor: active ? palette.activeBg : palette.surface,
                  borderColor: active ? palette.activeBorder : palette.border,
                  color: active ? palette.activeFg : palette.fg,
                }}
                className="min-w-[132px] shrink-0 rounded-2xl border p-3 text-left space-y-2 m3-transition m3-pressable touch-manipulation"
              >
                <span
                  style={{
                    color: active
                      ? nightMode
                        ? '#9EC0FF'
                        : 'var(--md-primary)'
                      : palette.muted,
                  }}
                  className="inline-flex items-center justify-center"
                >
                  {item.icon}
                </span>
                <div>
                  <div className="text-[13px] font-semibold leading-tight truncate">
                    {item.label}
                  </div>
                  <div className="text-[11px] opacity-75 truncate mt-0.5">{item.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 2: Suara (Voice Preset & System TTS Voices) */}
      <div className="space-y-2">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5">
          {isEn ? 'Voice Picker' : 'Pilihan Suara'}
        </div>
        <div
          data-no-drawer-swipe="true"
          className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1"
        >
          {voicePresetCards.map((id) => {
            const preset = VOICE_PRESETS[id];
            const active = activePresetId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voicePreset: id });
                }}
                style={{
                  backgroundColor: active ? palette.activeBg : palette.surface,
                  borderColor: active ? palette.activeBorder : palette.border,
                  color: active ? palette.activeFg : palette.fg,
                }}
                className="min-w-[126px] shrink-0 rounded-2xl border px-3.5 py-3 text-left m3-transition m3-pressable touch-manipulation"
              >
                <div
                  style={
                    active
                      ? { color: nightMode ? '#9EC0FF' : 'var(--md-primary)' }
                      : undefined
                  }
                  className="text-[13.5px] font-semibold leading-tight"
                >
                  {preset.label}
                </div>
                <div className="text-[11px] opacity-75 mt-0.5 truncate">
                  {isEn ? preset.descEn : preset.descId}
                </div>
              </button>
            );
          })}
        </div>

        {systemVoices.length > 0 && (
          <div className="pt-1">
            <select
              aria-label={isEn ? 'System TTS voice' : 'Suara perangkat TTS'}
              value={settings.voiceTtsVoiceUri || ''}
              onChange={(e) => updateSettings({ voiceTtsVoiceUri: e.target.value })}
              style={{
                backgroundColor: palette.surface,
                borderColor: palette.border,
                color: palette.fg,
              }}
              className="w-full min-h-[44px] rounded-2xl border px-3 text-xs font-medium focus:outline-none"
            >
              <option value="">Otomatis Sesuai Bahasa Perangkat</option>
              {systemVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Section 3: Aktivasi Suara (Voice Activation) */}
      <div className="space-y-2">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5">
          {isEn ? 'Voice Activation' : 'Aktivasi Suara'}
        </div>
        <div
          data-no-drawer-swipe="true"
          className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1"
        >
          {activationCards.map((mode) => {
            const active = activeActivation === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voiceActivationMode: mode.id });
                  flashFeedback(
                    isEn
                      ? `Voice activation: ${mode.label}`
                      : `Aktivasi suara: ${mode.label}`
                  );
                }}
                style={{
                  backgroundColor: active ? palette.activeBg : palette.surface,
                  borderColor: active ? palette.activeBorder : palette.border,
                  color: active ? palette.activeFg : palette.fg,
                }}
                className="min-w-[152px] max-w-[172px] shrink-0 rounded-2xl border px-3.5 py-3 text-left m3-transition m3-pressable touch-manipulation"
              >
                <div
                  style={
                    active
                      ? { color: nightMode ? '#9EC0FF' : 'var(--md-primary)' }
                      : undefined
                  }
                  className="text-[13.5px] font-semibold leading-tight"
                >
                  {mode.label}
                </div>
                <div className="text-[11px] opacity-75 mt-1 leading-snug line-clamp-2">
                  {mode.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 4: Kecepatan (Speed Slider with Dots + Floating Pill Badge) */}
      <div className="space-y-2">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5">
          {isEn ? 'Speed' : 'Kecepatan'}
        </div>
        <div className="pt-8 relative select-none">
          {/* Dynamic Floating Rate Pill */}
          <div
            style={{
              left: `calc(18px + (100% - 36px) * ${ratePct / 100})`,
              backgroundColor: palette.activeBg,
              borderColor: palette.activeBorder,
              color: nightMode ? '#9EC0FF' : 'var(--md-primary)',
            }}
            className="absolute top-0 -translate-x-1/2 px-2.5 py-0.5 rounded-full border text-xs font-bold tabular-nums shadow-xs pointer-events-none"
          >
            {rate.toFixed(1)}x
          </div>

          <div
            style={{ backgroundColor: palette.surface }}
            className="relative h-12 rounded-full overflow-hidden flex items-center"
          >
            {/* Active Soft Gradient Fill */}
            <div
              style={{
                width: `calc(18px + (100% - 36px) * ${ratePct / 100})`,
                background: nightMode
                  ? 'linear-gradient(90deg, rgba(123, 168, 255, 0.14), rgba(123, 168, 255, 0.36))'
                  : 'linear-gradient(90deg, color-mix(in srgb, var(--md-primary) 12%, transparent), color-mix(in srgb, var(--md-primary) 30%, transparent))',
              }}
              className="absolute inset-y-0 left-0 pointer-events-none"
            />

            {/* Discrete Track Dots */}
            <div className="relative z-10 w-full px-[18px] flex items-center justify-between pointer-events-none">
              {SPEED_DOTS.map((stepVal) => (
                <span
                  key={stepVal}
                  style={{ backgroundColor: palette.muted }}
                  className="w-1.5 h-1.5 rounded-full opacity-40"
                />
              ))}
            </div>

            {/* Active Thumb Bar */}
            <div
              style={{
                left: `calc(18px + (100% - 36px) * ${ratePct / 100})`,
                backgroundColor: nightMode ? '#7BA8FF' : 'var(--md-primary)',
              }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-7 rounded-full pointer-events-none z-10 shadow-xs"
            />

            <input
              type="range"
              min={0.8}
              max={1.4}
              step={0.1}
              value={rate}
              aria-label={isEn ? 'Voice playback speed' : 'Kecepatan bicara NawakVoice'}
              onChange={(e) => {
                const val = Number(parseFloat(e.target.value).toFixed(1));
                updateSettings({ speechRate: val });
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20 touch-manipulation"
            />
          </div>
        </div>
      </div>

      {/* Section 5: 3 Bottom Action Rows */}
      <div className="space-y-2.5 pt-1">
        {/* Row 1: Select Audio Device */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              if (onOpenAudioSheet) {
                onOpenAudioSheet();
              } else {
                void refreshAudioDevices();
                setInlineAudioOpen((prev) => !prev);
              }
            }}
            style={{
              backgroundColor: palette.surface,
              borderColor: palette.border,
              color: palette.fg,
            }}
            className="w-full min-h-[54px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left m3-transition m3-pressable nawak-row-interactive touch-manipulation"
          >
            <div className="min-w-0">
              <div className="text-[14px] font-medium truncate">
                {isEn ? 'Select Audio Device' : 'Pilih Perangkat Audio'}
              </div>
              {activeAudioDev && (
                <div style={{ color: palette.muted }} className="text-[11px] truncate">
                  {activeAudioDev.label}
                </div>
              )}
            </div>
            <Radio style={{ color: palette.muted }} className="w-[18px] h-[18px] shrink-0" />
          </button>

          {!onOpenAudioSheet && inlineAudioOpen && (
            <div
              style={{
                backgroundColor: palette.surfaceHigh,
                borderColor: palette.border,
              }}
              className="rounded-2xl border p-2.5 space-y-1.5"
            >
              <div className="flex items-center justify-between px-1 pb-1">
                <span style={{ color: palette.muted }} className="text-[11px] font-semibold">
                  {isEn ? 'Available Outputs' : 'Perangkat Audio Tersedia'}
                </span>
                <button
                  type="button"
                  onClick={() => void refreshAudioDevices()}
                  aria-label="Segarkan perangkat audio"
                  className="p-1 rounded-lg nawak-row-interactive"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              {audioDevices.map((dev) => {
                const selected = dev.id === selectedAudioDeviceId;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => {
                      void selectAudioDevice(dev.id);
                      setInlineAudioOpen(false);
                    }}
                    style={{
                      backgroundColor: selected ? palette.activeBg : palette.surface,
                      color: selected ? palette.activeFg : palette.fg,
                    }}
                    className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-medium m3-transition"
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
          )}
        </div>

        {/* Row 2: Calibration & Latency */}
        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            if (onOpenCalibration) {
              onOpenCalibration();
            } else {
              setCalibrationOpen(true);
            }
          }}
          style={{
            backgroundColor: palette.surface,
            borderColor: palette.border,
            color: palette.fg,
          }}
          className="w-full min-h-[54px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left m3-transition m3-pressable nawak-row-interactive touch-manipulation"
        >
          <div className="min-w-0">
            <div className="text-[14px] font-medium truncate">
              {isEn ? 'Microphone Calibration & Latency' : 'Kalibrasi Mikrofon & Latensi'}
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 shrink-0" style={{ color: palette.muted }}>
            <Gauge className="w-[18px] h-[18px]" />
            <Mic className="w-[16px] h-[16px]" />
          </span>
        </button>

        {/* Row 3: Open App in Voice Mode */}
        <div
          style={{
            backgroundColor: palette.surface,
            borderColor: palette.border,
            color: palette.fg,
          }}
          className="w-full min-h-[54px] px-4 py-2.5 rounded-2xl border flex items-center justify-between gap-3"
        >
          <span className="text-[14px] font-medium truncate">
            {isEn ? 'Open App in Voice Mode' : 'Buka Aplikasi di Mode Suara'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(settings.openAppInVoiceMode)}
            aria-label={isEn ? 'Open App in Voice Mode' : 'Buka Aplikasi di Mode Suara'}
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              const next = !settings.openAppInVoiceMode;
              updateSettings({ openAppInVoiceMode: next });
              flashFeedback(
                next
                  ? isEn
                    ? 'App will open directly in Voice Mode.'
                    : 'Aplikasi akan langsung terbuka di Mode Suara.'
                  : isEn
                    ? 'App will open at Home.'
                    : 'Aplikasi akan terbuka di Beranda.'
              );
            }}
            style={{
              backgroundColor: settings.openAppInVoiceMode
                ? nightMode
                  ? '#7BA8FF'
                  : 'var(--md-primary)'
                : palette.surfaceHigh,
              borderColor: settings.openAppInVoiceMode
                ? nightMode
                  ? '#7BA8FF'
                  : 'var(--md-primary)'
                : 'var(--md-outline)',
            }}
            className="relative w-[52px] h-[32px] rounded-full border inline-flex items-center shrink-0 m3-transition touch-manipulation"
          >
            <span
              style={{
                backgroundColor: settings.openAppInVoiceMode
                  ? nightMode
                    ? '#091747'
                    : 'var(--md-on-primary)'
                  : 'var(--md-outline)',
                color: nightMode ? '#7BA8FF' : 'var(--md-primary)',
                transform: settings.openAppInVoiceMode
                  ? 'translate3d(23px, 0, 0) scale(1)'
                  : 'translate3d(3px, 0, 0) scale(0.667)',
                transition: reducedMotion
                  ? 'none'
                  : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1), background-color 180ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="w-6 h-6 rounded-full inline-flex items-center justify-center shadow-xs nawak-m3-switch-thumb"
            >
              {settings.openAppInVoiceMode && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
          </button>
        </div>
        {inlineFeedback && (
          <div
            role="status"
            style={{
              backgroundColor: palette.activeBg,
              borderColor: palette.activeBorder,
              color: palette.activeFg,
            }}
            className="mt-2 px-3 py-2 rounded-xl border text-[12px] font-medium"
          >
            {inlineFeedback}
          </div>
        )}
      </div>

      {/* Section 6: Live Tools Toggles */}
      <div className="space-y-2">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5 flex items-center gap-1.5">
          <Wrench className="w-4 h-4 opacity-80" />
          <span>Tools</span>
        </div>
        <div
          style={{ backgroundColor: palette.surface, borderColor: palette.border }}
          className="rounded-2xl border divide-y divide-[var(--md-outline-variant)] overflow-hidden"
        >
          {[
            {
              key: 'voiceToolsFunctionCalling' as const,
              label: 'Function Calling',
              desc: isEn ? 'Run device actions & NawakStudio' : 'Jalankan aksi aplikasi & Studio',
              val: settings.voiceToolsFunctionCalling !== false,
            },
            {
              key: 'voiceToolsAutoResponse' as const,
              label: 'Auto Function Response',
              desc: isEn ? 'Summarize tool output naturally' : 'Ucapkan hasil aksi otomatis',
              val: settings.voiceToolsAutoResponse !== false,
            },
            {
              key: 'voiceToolsWebSearch' as const,
              label: isEn ? 'Web Search / Grounding' : 'Pencarian Web / Grounding',
              desc: isEn ? 'Include live factual context' : 'Sertakan konteks web terkini',
              val: Boolean(settings.voiceToolsWebSearch),
              icon: <Globe className="w-3.5 h-3.5 opacity-75" />,
            },
          ].map((tool) => (
            <button
              key={tool.key}
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                updateSettings({ [tool.key]: !tool.val });
              }}
              className="w-full min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-3 text-left nawak-row-interactive"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  {tool.icon}
                  <span>{tool.label}</span>
                </div>
                <div style={{ color: palette.muted }} className="text-[11px] truncate">
                  {tool.desc}
                </div>
              </div>
              <span
                style={{
                  backgroundColor: tool.val
                    ? nightMode
                      ? '#7BA8FF'
                      : 'var(--md-primary)'
                    : palette.surfaceHigh,
                  color: tool.val ? '#FFFFFF' : palette.muted,
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0"
              >
                {tool.val ? 'ON' : 'OFF'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {!onOpenCalibration && (
        <VoiceCalibrationDrawer
          open={calibrationOpen}
          onClose={() => setCalibrationOpen(false)}
        />
      )}
    </div>
  );
};

interface VoiceSettingsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAudioSheet: () => void;
  onOpenCalibration: () => void;
  nightMode?: boolean;
}

export const VoiceSettingsModal: React.FC<VoiceSettingsModalProps> = ({
  open,
  onClose,
  onOpenAudioSheet,
  onOpenCalibration,
  nightMode = false,
}) => {
  const { activeLanguage, reducedMotion } = useApp();
  const isEn = activeLanguage === 'en';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="voice-settings-backdrop"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.16 }}
          onClick={onClose}
          style={{ backgroundColor: 'var(--md-scrim)' }}
          className="fixed inset-0 z-[120] backdrop-blur-sm flex justify-end p-0"
        >
          <motion.div
            key="voice-settings-sheet"
            initial={reducedMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reducedMotion ? undefined : { x: '100%' }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: nightMode ? '#111724' : 'var(--md-surface-container-low)',
              borderColor: nightMode
                ? 'rgba(148, 173, 224, 0.2)'
                : 'var(--md-outline-variant)',
              color: nightMode ? '#E3EAF8' : 'var(--md-on-surface)',
              paddingTop:
                'calc(0.75rem + max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)))',
              paddingBottom:
                'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--kb-inset, 0px)))',
            }}
            className="w-full max-w-[400px] h-full rounded-l-[28px] border-l shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Right-Side Drawer Header */}
            <div className="pb-3 px-4 shrink-0 border-b border-[var(--md-outline-variant)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-base truncate">
                  {isEn ? 'Live Audio Settings' : 'Pengaturan Audio & Live'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    onClose();
                  }}
                  aria-label={isEn ? 'Close voice settings' : 'Tutup pengaturan suara'}
                  style={{
                    backgroundColor: nightMode ? '#1F283B' : 'var(--md-surface-container-high)',
                    color: nightMode ? '#E3EAF8' : 'var(--md-on-surface)',
                  }}
                  className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:brightness-95"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 nawak-scroll-160hz">
              <VoiceSettingsContent
                nightMode={nightMode}
                onOpenAudioSheet={() => {
                  onClose();
                  onOpenAudioSheet();
                }}
                onOpenCalibration={() => {
                  onClose();
                  onOpenCalibration();
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
