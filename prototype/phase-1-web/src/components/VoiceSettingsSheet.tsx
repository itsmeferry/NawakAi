import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bluetooth,
  Check,
  Gauge,
  Headphones,
  Mic,
  Moon,
  Radio,
  RefreshCw,
  Sparkles,
  Speaker,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { VOICE_PERSONAS, VOICE_PRESETS } from '../services/voiceStreamEngine';
import { useApp } from '../state/AppContext';
import type {
  VoiceActivationMode,
  VoicePersonaId,
  VoicePresetId,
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
    showToast,
  } = useApp();

  const isEn = activeLanguage === 'en';
  const [inlineAudioOpen, setInlineAudioOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);

  const activePresetId: VoicePresetId = settings.voicePreset ?? 'nadia';
  const activeActivation: VoiceActivationMode = settings.voiceActivationMode ?? 'default';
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

  return (
    <div className="space-y-5">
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

      {/* Section 2: Suara (Voice Preset) */}
      <div className="space-y-2">
        <div style={{ color: palette.fg }} className="text-[13.5px] font-semibold px-0.5">
          {isEn ? 'Voice' : 'Suara'}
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
                  showToast(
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
              showToast(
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
          className="fixed inset-0 z-[120] backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            key="voice-settings-sheet"
            initial={reducedMotion ? false : { y: 40, opacity: 0.95 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? undefined : { y: 36, opacity: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: nightMode ? '#111724' : 'var(--md-surface-container-low)',
              borderColor: nightMode
                ? 'rgba(148, 173, 224, 0.2)'
                : 'var(--md-outline-variant)',
              color: nightMode ? '#E3EAF8' : 'var(--md-on-surface)',
              paddingBottom:
                'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
            }}
            className="w-full max-w-lg max-h-[88vh] rounded-t-[28px] sm:rounded-[28px] border-t sm:border shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Top Drag Pill & Centered Title + Circular X Button */}
            <div className="pt-2.5 pb-3 px-4 shrink-0">
              <div
                style={{ backgroundColor: 'var(--md-outline-variant)' }}
                className="w-10 h-1 rounded-full mx-auto mb-3 sm:hidden"
              />
              <div className="grid grid-cols-[40px_1fr_40px] items-center gap-2">
                <div className="w-10 h-10" aria-hidden="true" />
                <h2 className="font-display font-bold text-base text-center truncate">
                  {isEn ? 'Voice Settings' : 'Pengaturan Suara'}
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

            <div className="flex-1 overflow-y-auto px-4 sm:px-5 pb-2 nawak-scroll-160hz">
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
