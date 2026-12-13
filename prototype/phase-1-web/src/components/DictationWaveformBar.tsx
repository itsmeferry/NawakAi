import React from 'react';
import { ArrowUp, Plus, Square } from 'lucide-react';
import { motion } from 'motion/react';

interface DictationWaveformBarProps {
  barLevels: number[];
  liveTranscript: string;
  statusHint: string;
  reducedMotion: boolean;
  onPlusClick: () => void;
  onStop: () => void;
  onSend: () => void;
}

export const DictationWaveformBar: React.FC<DictationWaveformBarProps> = ({
  barLevels,
  liveTranscript,
  statusHint,
  reducedMotion,
  onPlusClick,
  onStop,
  onSend,
}) => {
  const previewText = liveTranscript.trim() || statusHint;

  return (
    <div data-no-drawer-swipe="true" className="w-full space-y-2">
      {previewText && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, y: 4 }}
          transition={{ duration: reducedMotion ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="flex justify-center px-2"
        >
          <div
            style={{
              backgroundColor: 'color-mix(in srgb, var(--md-composer-surface) 88%, transparent)',
              borderColor: 'color-mix(in srgb, var(--md-on-surface) 10%, transparent)',
              color: 'var(--md-on-surface)',
            }}
            className="max-w-full px-4 py-2 rounded-2xl border text-[13.5px] leading-snug text-center shadow-sm backdrop-blur-md"
          >
            <span className={liveTranscript.trim() ? 'font-normal' : 'opacity-70 text-xs'}>
              {previewText}
            </span>
          </div>
        </motion.div>
      )}

      {/* Unified Screenshot-6 Style Dictation Capsule: [ + ]  · · | ||| | · ·  [ (□) ] [ (↑) ] */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0.85, scale: 0.99 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
        style={{
          color: 'var(--md-on-surface)',
          boxShadow: '0 6px 26px -6px rgba(0, 0, 0, 0.28)',
        }}
        className="w-full min-h-[60px] rounded-full border nawak-gemini-glass pl-2 pr-2 py-1.5 flex items-center justify-between gap-2"
      >
        {/* Left '+' action inside capsule matching reference image 6 */}
        <motion.button
          type="button"
          whileTap={reducedMotion ? undefined : { scale: 0.88 }}
          onClick={onPlusClick}
          aria-label="Tutup dikte dan buka lampiran"
          style={{ color: 'var(--md-on-surface)' }}
          className="w-11 h-11 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center shrink-0 transition-colors touch-manipulation"
        >
          <Plus className="w-[22px] h-[22px] stroke-[1.9]" />
        </motion.button>

        {/* Center Live Multi-Bar Dot-to-Bar Audio Waveform */}
        <div
          aria-label="Visualisasi suara aktif"
          className="flex-1 min-w-0 h-9 flex items-center justify-center gap-[5px] sm:gap-[6px] px-1 overflow-hidden"
        >
          {barLevels.map((lvl, idx) => {
            const heightPx = Math.round(4 + lvl * 24);
            return (
              <span
                key={idx}
                style={{
                  backgroundColor: 'var(--md-on-surface)',
                  height: `${heightPx}px`,
                  opacity: 0.42 + lvl * 0.56,
                }}
                className="w-[2.5px] rounded-full transition-[height,opacity] duration-75 ease-out will-change-[height]"
              />
            );
          })}
        </div>

        {/* Right Controls: Circular Stop + Primary Send */}
        <div className="flex items-center gap-1.5 shrink-0">
          <motion.button
            type="button"
            whileTap={reducedMotion ? undefined : { scale: 0.88 }}
            onClick={onStop}
            aria-label="Berhenti mendengarkan dan masukkan teks"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--md-on-surface) 11%, transparent)',
              color: 'var(--md-on-surface)',
            }}
            className="w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 hover:bg-[var(--md-selected)] transition-colors touch-manipulation"
          >
            <Square className="w-4 h-4 stroke-[2]" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={reducedMotion ? undefined : { scale: 0.88 }}
            onClick={onSend}
            aria-label="Kirim hasil suara"
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 shadow-sm hover:opacity-95 transition-opacity touch-manipulation"
          >
            <ArrowUp className="w-[20px] h-[20px] stroke-[2.4]" />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};
