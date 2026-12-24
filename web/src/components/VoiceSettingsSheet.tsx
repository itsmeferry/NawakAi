import React, { useEffect, useRef, useState } from 'react';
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
  Volume2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { VOICE_PERSONAS, VOICE_PRESETS } from '../services/voiceStreamEngine';
import {
  VOICE_PRESET_LABELS,
  voiceCombo,
} from '../services/voiceCharacters';
import {
  THINKING_DESCRIPTIONS,
  resolveVoicePalette,
} from '../services/voiceExpression';
import { useApp } from '../state/AppContext';
import type {
  VoiceActivationMode,
  VoiceModelEngineId,
  VoicePaletteId,
  VoicePersonaId,
  VoicePresetId,
  VoiceThinkingLevel,
} from '../types/nawakai';
import { triggerHapticLight } from '../utils/nativeBridge';
import { VoiceCalibrationDrawer } from './VoiceCalibrationDrawer';

interface VoiceSettingsContentProps {
  onOpenAudioSheet?: () => void;
  onOpenCalibration?: () => void;
  onPreviewVoice?: (text: string) => void;
  nightMode?: boolean;
  paletteOverride?: VoicePaletteId;
}

const SPEED_DOTS = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4];

export const VoiceSettingsContent: React.FC<VoiceSettingsContentProps> = ({
  onOpenAudioSheet,
  onOpenCalibration,
  onPreviewVoice,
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
  const [testingVoice, setTestingVoice] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const testTimerRef = useRef<number | null>(null);

  const flashFeedback = React.useCallback((msg: string) => {
    setInlineFeedback(msg);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setInlineFeedback(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      if (testTimerRef.current) window.clearTimeout(testTimerRef.current);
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
  const activeStyleId: VoicePersonaId = settings.voicePersona ?? 'santai';
  const activeActivation: VoiceActivationMode =
    settings.voiceActivationMode === 'isolation' ? 'isolation' : 'default';
  const activeModelEngine: VoiceModelEngineId = settings.voiceModelEngine ?? 'auto';
  const activeThinkingLevel: VoiceThinkingLevel = settings.voiceThinkingLevel ?? 'minimal';
  const activeCombo = voiceCombo(activePresetId, activeStyleId);
  const rate = Math.max(0.8, Math.min(1.4, settings.speechRate || 1.0));
  const ratePct = ((rate - 0.8) / 0.6) * 100;
  const activeAudioDev =
    audioDevices.find((d) => d.id === selectedAudioDeviceId) ?? audioDevices[0];

  const hasIdDeviceVoice = systemVoices.some(
    (v) => /^id([-_]|$)/i.test(v.lang || '') || /indonesia/i.test(v.name || '')
  );
  const detectedIdVoice = systemVoices.find(
    (v) => /^id([-_]|$)/i.test(v.lang || '') || /indonesia/i.test(v.name || '')
  );

  const modelLabels: Record<VoiceModelEngineId, string> = {
    auto: 'Auto Smart Routing',
    'combo-fast': 'Nawak Fast',
    'combo-structured': 'Nawak Pro',
    'gemini-flash': 'Gemini Flash',
    'gemini-pro': 'Gemini Pro',
  };

  const thinkingLabels: Record<VoiceThinkingLevel, string> = {
    minimal: 'Minimal',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
  };

  const activationLabel = activeActivation === 'isolation' ? 'Isolation' : 'Default';

  const handleTestVoice = () => {
    void triggerHapticLight(reducedMotion);
    const sample = `${activeCombo.greeting} ${activeCombo.response}`;
    setTestingVoice(true);
    if (testTimerRef.current) window.clearTimeout(testTimerRef.current);
    testTimerRef.current = window.setTimeout(() => setTestingVoice(false), 1800);
    if (onPreviewVoice) {
      onPreviewVoice(sample);
      flashFeedback(
        isEn
          ? `Playing ${VOICE_PRESET_LABELS[activePresetId].name} · ${VOICE_PERSONAS[activeStyleId].label}`
          : `Memutar contoh ${VOICE_PRESET_LABELS[activePresetId].name} · ${VOICE_PERSONAS[activeStyleId].label}`
      );
      return;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(sample);
        utter.lang = 'id-ID';
        utter.rate = activeCombo.rate;
        utter.pitch = activeCombo.pitch;
        utter.volume = activeCombo.volume;
        const selectedVoice = settings.voiceTtsVoiceUri
          ? systemVoices.find((v) => v.voiceURI === settings.voiceTtsVoiceUri)
          : detectedIdVoice;
        if (selectedVoice) utter.voice = selectedVoice;
        window.speechSynthesis.speak(utter);
        flashFeedback(
          `Memutar ${VOICE_PRESET_LABELS[activePresetId].name} · ${VOICE_PERSONAS[activeStyleId].label}`
        );
      } catch {
        flashFeedback('Pemutar suara perangkat tidak tersedia.');
      }
    } else {
      flashFeedback('Suara perangkat tidak tersedia di browser ini.');
    }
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
      icon: <Sparkles className="w-5 h-5" />,
    },
    {
      id: 'fokus',
      label: VOICE_PERSONAS.fokus.label,
      subtitle: isEn ? 'Crisp & direct' : 'Ringkas & tegas',
      icon: <Zap className="w-5 h-5" />,
    },
    {
      id: 'malam',
      label: VOICE_PERSONAS.malam.label,
      subtitle: isEn ? 'Soft & restful' : 'Lembut & tenang',
      icon: <Moon className="w-5 h-5" />,
    },
  ];

  const voicePresetCards: VoicePresetId[] = ['nadia', 'arga', 'sena'];

  const activationCards: { id: VoiceActivationMode; label: string; desc: string }[] = [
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

  const sectionTitleStyle: React.CSSProperties = { color: 'var(--md-on-surface)' };
  const mutedTextStyle: React.CSSProperties = { color: 'var(--md-on-surface-variant)' };
  const tonalCardStyle: React.CSSProperties = {
    backgroundColor: 'var(--md-surface-container)',
    color: 'var(--md-on-surface)',
  };

  return (
    <div className="space-y-6" style={{ color: 'var(--md-on-surface)' }}>
      {/* Model & Mesin Suara */}
      <section className="space-y-2.5">
        <div
          className="text-[15px] font-bold tracking-[-0.01em] flex items-center gap-2 px-0.5"
          style={sectionTitleStyle}
        >
          <Cpu className="w-[18px] h-[18px]" style={{ color: 'var(--md-primary)' }} />
          <span>{isEn ? 'Model Engine' : 'Model & Mesin Suara'}</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Model dan mesin suara">
          {modelEngines.map((engine) => {
            const active = activeModelEngine === engine.id;
            return (
              <button
                key={engine.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voiceModelEngine: engine.id });
                }}
                className="nv14-set-card rounded-2xl touch-manipulation active:scale-[0.98]"
              >
                <strong className="block text-[13.5px] font-bold leading-tight">{engine.label}</strong>
                <span className="nv14-set-card-sub block mt-1 text-[11.5px] leading-snug">
                  {engine.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Thinking Level */}
      <section className="space-y-2.5">
        <div
          className="text-[15px] font-bold tracking-[-0.01em] flex items-center gap-2 px-0.5"
          style={sectionTitleStyle}
        >
          <Brain className="w-[18px] h-[18px]" style={{ color: 'var(--md-primary)' }} />
          <span>Thinking Level</span>
        </div>
        <div className="nv14-segmented rounded-full" role="group" aria-label="Thinking Level">
          {thinkingLevels.map((lvl) => {
            const active = activeThinkingLevel === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voiceThinkingLevel: lvl.id });
                }}
                className="touch-manipulation active:scale-[0.97]"
              >
                {lvl.label}
              </button>
            );
          })}
        </div>
        <p className="text-[12.5px] leading-relaxed px-1" style={mutedTextStyle} aria-live="polite">
          <strong style={sectionTitleStyle}>{THINKING_DESCRIPTIONS[activeThinkingLevel].title}</strong>{' '}
          {THINKING_DESCRIPTIONS[activeThinkingLevel].body}
        </p>
      </section>

      {/* Gaya Bicara */}
      <section className="space-y-2.5">
        <div
          className="text-[15px] font-bold tracking-[-0.01em] px-0.5"
          style={sectionTitleStyle}
        >
          {isEn ? 'Speaking Style' : 'Gaya Bicara'}
        </div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Gaya bicara">
          {personalityCards.map((item) => {
            const active = activeStyleId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voicePersona: item.id });
                }}
                className="nv14-set-card rounded-3xl touch-manipulation active:scale-[0.98]"
              >
                <span
                  className="inline-flex mb-2"
                  style={{ color: active ? 'var(--md-primary)' : 'var(--md-on-surface-variant)' }}
                >
                  {item.icon}
                </span>
                <strong className="block text-[13px] font-bold leading-tight">{item.label}</strong>
                <span className="nv14-set-card-sub block mt-1 text-[11px] leading-snug">
                  {item.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pilihan Suara */}
      <section className="space-y-2.5">
        <div
          className="text-[15px] font-bold tracking-[-0.01em] px-0.5"
          style={sectionTitleStyle}
        >
          {isEn ? 'Voice Picker' : 'Pilihan Suara'}
        </div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pilihan suara">
          {voicePresetCards.map((id) => {
            const meta = VOICE_PRESET_LABELS[id];
            const preset = VOICE_PRESETS[id];
            const active = activePresetId === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voicePreset: id });
                }}
                className="nv14-set-card rounded-3xl touch-manipulation active:scale-[0.98]"
              >
                <strong className="block text-[13.5px] font-bold leading-tight">{preset.label}</strong>
                <span className="nv14-set-card-sub block mt-1 text-[11px] leading-snug">
                  {meta.elevenLabsLabel}
                </span>
              </button>
            );
          })}
        </div>

        <button
          id="voiceTestBtn"
          type="button"
          onClick={handleTestVoice}
          className="nv14-voice-test rounded-full touch-manipulation active:scale-[0.98]"
        >
          <Volume2 className="w-[18px] h-[18px] shrink-0" />
          <span>
            {testingVoice
              ? isEn
                ? 'Playing sample…'
                : 'Memutar contoh…'
              : isEn
                ? 'Play voice sample'
                : 'Dengarkan contoh suara'}
          </span>
        </button>

        <p id="voiceNote" className="text-[12px] leading-relaxed px-1" style={mutedTextStyle} aria-live="polite">
          Karakter{' '}
          <strong style={sectionTitleStyle}>
            {VOICE_PRESET_LABELS[activePresetId].name} · {VOICE_PERSONAS[activeStyleId].label}
          </strong>
          : tempo {activeCombo.rate.toFixed(2)}×, pitch{' '}
          {activeCombo.pitchSemitones >= 0 ? '+' : ''}
          {activeCombo.pitchSemitones.toFixed(1)} st, volume {activeCombo.volume.toFixed(2)}.{' '}
          Suara natural (ElevenLabs server-side) aktif otomatis bila dikonfigurasi di server.{' '}
          {hasIdDeviceVoice
            ? `Fallback suara Bahasa Indonesia terdeteksi${detectedIdVoice ? ` (${detectedIdVoice.name})` : ''}.`
            : 'Fallback memakai suara perangkat saat offline.'}
        </p>

        {systemVoices.length > 0 && (
          <select
            aria-label={isEn ? 'System TTS voice' : 'Suara perangkat TTS'}
            value={settings.voiceTtsVoiceUri || ''}
            onChange={(e) => updateSettings({ voiceTtsVoiceUri: e.target.value })}
            style={{
              backgroundColor: 'var(--md-surface-container)',
              color: 'var(--md-on-surface)',
              borderColor: 'color-mix(in srgb, var(--md-outline-variant) 55%, transparent)',
            }}
            className="w-full min-h-[48px] rounded-2xl border px-3.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]"
          >
            <option value="">Otomatis Sesuai Bahasa Perangkat</option>
            {systemVoices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        )}
      </section>

      {/* Aktivasi Suara */}
      <section className="space-y-2.5">
        <div
          className="text-[15px] font-bold tracking-[-0.01em] px-0.5"
          style={sectionTitleStyle}
        >
          {isEn ? 'Voice Activation' : 'Aktivasi Suara'}
        </div>
        <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Aktivasi suara">
          {activationCards.map((mode) => {
            const active = activeActivation === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ voiceActivationMode: mode.id });
                  flashFeedback(`Aktivasi suara: ${mode.label}`);
                }}
                className="nv14-set-card rounded-2xl touch-manipulation active:scale-[0.98]"
              >
                <strong className="block text-[13.5px] font-bold leading-tight">{mode.label}</strong>
                <span className="nv14-set-card-sub block mt-1 text-[11.5px] leading-snug">
                  {mode.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Ringkasan Konfigurasi Aktif */}
      <p id="settingsSummary" className="nv14-sheet-summary rounded-2xl" aria-live="polite">
        Aktif: <strong style={sectionTitleStyle}>{modelLabels[activeModelEngine]}</strong> · Thinking{' '}
        <strong style={sectionTitleStyle}>{thinkingLabels[activeThinkingLevel]}</strong> ·{' '}
        <strong style={sectionTitleStyle}>{VOICE_PERSONAS[activeStyleId].label}</strong> · Suara{' '}
        <strong style={sectionTitleStyle}>{VOICE_PRESET_LABELS[activePresetId].name}</strong> (tempo{' '}
        {activeCombo.rate.toFixed(2)}× · {activeCombo.pitchSemitones >= 0 ? '+' : ''}
        {activeCombo.pitchSemitones.toFixed(1)} st · volume {activeCombo.volume.toFixed(2)}) · Aktivasi{' '}
        <strong style={sectionTitleStyle}>{activationLabel}</strong>
      </p>

      {/* Pengali Kecepatan */}
      <section className="space-y-2">
        <div className="text-[14px] font-bold px-0.5" style={sectionTitleStyle}>
          {isEn ? 'Speed Multiplier' : 'Pengali Kecepatan'}
        </div>
        <div className="pt-8 relative select-none">
          <div
            style={{
              left: `calc(18px + (100% - 36px) * ${ratePct / 100})`,
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className="absolute top-0 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums pointer-events-none"
          >
            {rate.toFixed(1)}x
          </div>
          <div
            style={{ backgroundColor: 'var(--md-surface-container-high)' }}
            className="relative h-12 rounded-full overflow-hidden flex items-center"
          >
            <div
              style={{
                width: `calc(18px + (100% - 36px) * ${ratePct / 100})`,
                backgroundColor: 'var(--md-primary-container)',
              }}
              className="absolute inset-y-0 left-0 pointer-events-none"
            />
            <div className="relative z-10 w-full px-[18px] flex items-center justify-between pointer-events-none">
              {SPEED_DOTS.map((stepVal) => (
                <span
                  key={stepVal}
                  style={{ backgroundColor: 'var(--md-on-surface-variant)', opacity: 0.35 }}
                  className="w-1.5 h-1.5 rounded-full"
                />
              ))}
            </div>
            <div
              style={{
                left: `calc(18px + (100% - 36px) * ${ratePct / 100})`,
                backgroundColor: 'var(--md-primary)',
              }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-7 rounded-full pointer-events-none z-10"
            />
            <input
              type="range"
              min={0.8}
              max={1.4}
              step={0.1}
              value={rate}
              aria-label={isEn ? 'Voice playback speed' : 'Kecepatan bicara NawakVoice'}
              onChange={(e) => updateSettings({ speechRate: Number(parseFloat(e.target.value).toFixed(1)) })}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20 touch-manipulation"
            />
          </div>
        </div>
      </section>

      {/* Kontrol Perangkat NawakAi */}
      <section className="space-y-2.5">
        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            if (onOpenAudioSheet) onOpenAudioSheet();
            else {
              void refreshAudioDevices();
              setInlineAudioOpen((prev) => !prev);
            }
          }}
          style={tonalCardStyle}
          className="w-full min-h-[56px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-left touch-manipulation transition-transform active:scale-[0.98]"
        >
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold truncate">
              {isEn ? 'Select Audio Device' : 'Pilih Perangkat Audio'}
            </div>
            {activeAudioDev && (
              <div className="text-[11.5px] truncate" style={mutedTextStyle}>
                {activeAudioDev.label}
              </div>
            )}
          </div>
          <Radio className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--md-primary)' }} />
        </button>

        {!onOpenAudioSheet && inlineAudioOpen && (
          <div
            style={{ backgroundColor: 'var(--md-surface-container-high)' }}
            className="rounded-2xl p-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-[11px] font-semibold" style={mutedTextStyle}>
                {isEn ? 'Available Outputs' : 'Perangkat Audio Tersedia'}
              </span>
              <button
                type="button"
                onClick={() => void refreshAudioDevices()}
                aria-label="Segarkan perangkat audio"
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="p-1.5 rounded-full active:scale-[0.94]"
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
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--md-primary-container)',
                          color: 'var(--md-on-primary-container)',
                        }
                      : {
                          backgroundColor: 'var(--md-surface-container)',
                          color: 'var(--md-on-surface)',
                        }
                  }
                  className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold transition-transform active:scale-[0.98]"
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

        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            if (onOpenCalibration) onOpenCalibration();
            else setCalibrationOpen(true);
          }}
          style={tonalCardStyle}
          className="w-full min-h-[56px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-left touch-manipulation transition-transform active:scale-[0.98]"
        >
          <div className="text-[13.5px] font-semibold truncate">
            {isEn ? 'Microphone Calibration & Latency' : 'Kalibrasi Mikrofon & Latensi'}
          </div>
          <span
            className="inline-flex items-center gap-1.5 shrink-0"
            style={{ color: 'var(--md-primary)' }}
          >
            <Gauge className="w-[18px] h-[18px]" />
            <Mic className="w-[16px] h-[16px]" />
          </span>
        </button>

        <div
          style={tonalCardStyle}
          className="w-full min-h-[56px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3"
        >
          <span className="text-[13.5px] font-semibold truncate">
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
                  ? 'Aplikasi akan langsung terbuka di Mode Suara.'
                  : 'Aplikasi akan terbuka di Beranda.'
              );
            }}
            style={{
              backgroundColor: settings.openAppInVoiceMode
                ? 'var(--md-primary)'
                : 'var(--md-surface-container-highest)',
              borderColor: settings.openAppInVoiceMode
                ? 'var(--md-primary)'
                : 'var(--md-outline)',
            }}
            className="relative w-[52px] h-[32px] rounded-full border inline-flex items-center shrink-0 touch-manipulation transition-colors active:scale-[0.96]"
          >
            <span
              style={{
                backgroundColor: settings.openAppInVoiceMode
                  ? 'var(--md-on-primary)'
                  : 'var(--md-outline)',
                color: settings.openAppInVoiceMode
                  ? 'var(--md-primary)'
                  : 'transparent',
                transform: settings.openAppInVoiceMode
                  ? 'translate3d(23px, 0, 0) scale(1)'
                  : 'translate3d(3px, 0, 0) scale(0.75)',
                transition: reducedMotion ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="w-6 h-6 rounded-full inline-flex items-center justify-center shadow-xs"
            >
              {settings.openAppInVoiceMode && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
          </button>
        </div>

        {inlineFeedback && (
          <div role="status" className="nv14-sheet-summary rounded-2xl py-2.5 text-[12px] font-semibold">
            {inlineFeedback}
          </div>
        )}
      </section>

      {/* Live Tools Toggles */}
      <section className="space-y-2.5">
        <div
          className="text-[14.5px] font-bold px-0.5 flex items-center gap-2"
          style={sectionTitleStyle}
        >
          <Wrench className="w-4 h-4" style={{ color: 'var(--md-primary)' }} />
          <span>Tools</span>
        </div>
        <div className="space-y-2">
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
              icon: <Globe className="w-3.5 h-3.5" style={{ color: 'var(--md-primary)' }} />,
            },
          ].map((tool) => (
            <button
              key={tool.key}
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                updateSettings({ [tool.key]: !tool.val });
              }}
              style={tonalCardStyle}
              className="w-full min-h-[56px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-left touch-manipulation transition-transform active:scale-[0.98]"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-semibold flex items-center gap-1.5">
                  {tool.icon}
                  <span>{tool.label}</span>
                </div>
                <div className="text-[11.5px] truncate" style={mutedTextStyle}>
                  {tool.desc}
                </div>
              </div>
              <span
                style={
                  tool.val
                    ? {
                        backgroundColor: 'var(--md-primary-container)',
                        color: 'var(--md-on-primary-container)',
                      }
                    : {
                        backgroundColor: 'var(--md-surface-container-highest)',
                        color: 'var(--md-on-surface-variant)',
                      }
                }
                className="px-3 py-1 rounded-full text-[11px] font-bold shrink-0"
              >
                {tool.val ? 'ON' : 'OFF'}
              </span>
            </button>
          ))}
        </div>
      </section>

      {!onOpenCalibration && (
        <VoiceCalibrationDrawer open={calibrationOpen} onClose={() => setCalibrationOpen(false)} />
      )}
    </div>
  );
};

interface VoiceSettingsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAudioSheet: () => void;
  onOpenCalibration: () => void;
  onPreviewVoice?: (text: string) => void;
  nightMode?: boolean;
  palette?: VoicePaletteId;
}

export const VoiceSettingsModal: React.FC<VoiceSettingsModalProps> = ({
  open,
  onClose,
  onOpenAudioSheet,
  onOpenCalibration,
  onPreviewVoice,
  nightMode = false,
  palette,
}) => {
  const { activeLanguage, activeColorTheme, reducedMotion } = useApp();
  const isEn = activeLanguage === 'en';
  const dragStartY = useRef<number | null>(null);
  const [dragDy, setDragDy] = useState(0);
  const [dragging, setDragging] = useState(false);

  const activePaletteId =
    palette ?? resolveVoicePalette(undefined, activeColorTheme.id);

  useEffect(() => {
    if (!open) {
      setDragDy(0);
      setDragging(false);
    }
  }, [open]);

  if (typeof document === 'undefined') return null;

  const onHeadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartY.current = e.clientY;
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onHeadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    setDragDy(Math.max(0, e.clientY - dragStartY.current));
  };
  const onHeadPointerEnd = () => {
    if (dragStartY.current === null) return;
    dragStartY.current = null;
    setDragging(false);
    if (dragDy > 90) onClose();
    setDragDy(0);
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="voice-settings-backdrop"
          data-palette={activePaletteId}
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.22 }}
          onClick={onClose}
          className="nv14-sheet-wrap fixed inset-0 z-[120] backdrop-blur-[3px] flex items-end justify-center"
        >
          <motion.section
            key="voice-settings-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={isEn ? 'Live Audio Settings' : 'Pengaturan Audio dan Live'}
            initial={reducedMotion ? false : { y: '100%' }}
            animate={{ y: dragDy }}
            exit={reducedMotion ? undefined : { y: '100%' }}
            transition={
              dragging || reducedMotion
                ? { duration: 0 }
                : { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            style={{
              paddingBottom:
                'calc(1rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--kb-inset, 0px)))',
            }}
            className="nv14-sheet w-full max-w-[480px] h-[92dvh] flex flex-col overflow-hidden"
          >
            <div
              className="nv14-sheet-head shrink-0"
              onPointerDown={onHeadPointerDown}
              onPointerMove={onHeadPointerMove}
              onPointerUp={onHeadPointerEnd}
              onPointerCancel={onHeadPointerEnd}
            >
              <div className="nv14-sheet-handle" aria-hidden="true" />
              <div className="flex items-center justify-between gap-3">
                <h3
                  className="m-0 text-[21px] font-extrabold tracking-[-0.02em] truncate"
                  style={{ color: 'var(--md-on-surface)' }}
                >
                  {isEn ? 'Live Audio Settings' : 'Pengaturan Audio & Live'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    onClose();
                  }}
                  aria-label={isEn ? 'Close voice settings' : 'Tutup pengaturan suara'}
                  className="nv14-sheet-close touch-manipulation active:scale-[0.94]"
                >
                  <X className="w-[19px] h-[19px]" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5 overscroll-contain nawak-scroll-160hz">
              <VoiceSettingsContent
                nightMode={nightMode}
                paletteOverride={activePaletteId}
                onPreviewVoice={onPreviewVoice}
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
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
