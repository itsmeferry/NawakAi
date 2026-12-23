import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Share2, Wand2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import { downloadArtifactToDevice } from '../utils/downloadArtifact';
import { copyMediaToClipboard, shareMediaAsset } from '../utils/imageEncoding';
import { triggerHapticLight } from '../utils/nativeBridge';

export interface LightboxMediaPayload {
  name: string;
  url: string;
  downloadUrl?: string;
  posterUrl?: string;
  type: 'image' | 'video';
  mimeType?: string;
  ratioLabel?: string;
}

interface MediaLightboxViewerProps {
  media: LightboxMediaPayload | null;
  onClose: () => void;
  onOpenEditor?: () => void;
}

export const MediaLightboxViewer: React.FC<MediaLightboxViewerProps> = ({
  media,
  onClose,
  onOpenEditor,
}) => {
  const { reducedMotion, registerBackInterceptor } = useApp();
  const [shareState, setShareState] = useState<'idle' | 'copied'>('idle');
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');
  const [saveState, setSaveState] = useState<'idle' | 'done'>('idle');
  const [inlineMsg, setInlineMsg] = useState<string | null>(null);

  const flashInlineMsg = (msg: string) => {
    setInlineMsg(msg);
    window.setTimeout(() => setInlineMsg((prev) => (prev === msg ? null : prev)), 2200);
  };

  useEffect(() => {
    if (!media) return;
    return registerBackInterceptor(() => {
      onClose();
      return true;
    });
  }, [media, onClose, registerBackInterceptor]);

  useEffect(() => {
    if (!media) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [media, onClose]);

  if (!media || typeof document === 'undefined') return null;

  const isVideo = media.type === 'video';
  const effectiveSaveUrl = media.downloadUrl || media.url;

  const handleShare = async () => {
    void triggerHapticLight(reducedMotion);
    const res = await shareMediaAsset({
      url: effectiveSaveUrl,
      title: media.name || 'Media NawakAi',
      mimeType: media.mimeType || (isVideo ? 'video/mp4' : 'image/png'),
    });
    if (res === 'copied') {
      setShareState('copied');
      window.setTimeout(() => setShareState('idle'), 1600);
    } else if (res === 'failed') {
      flashInlineMsg('Berbagi tidak tersedia di peramban ini.');
    }
  };

  const handleCopy = async () => {
    void triggerHapticLight(reducedMotion);
    const res = await copyMediaToClipboard({
      url: media.url,
      fallbackText: media.downloadUrl || media.url || media.name,
      isVideo,
    });
    if (res === 'image' || res === 'text') {
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 1600);
    } else {
      flashInlineMsg('Tidak dapat menyalin otomatis di perangkat ini.');
    }
  };

  const handleSave = async () => {
    void triggerHapticLight(reducedMotion);
    await downloadArtifactToDevice({
      url: effectiveSaveUrl,
      fileName: media.name || (isVideo ? 'nawak-video.mp4' : 'nawak-image.png'),
      mimeType: media.mimeType || (isVideo ? 'video/mp4' : 'image/png'),
      onToast: (msg) => {
        setSaveState('done');
        window.setTimeout(() => setSaveState('idle'), 1600);
        if (/gagal|tidak/i.test(msg)) flashInlineMsg(msg);
      },
    });
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="media-lightbox-viewer"
        role="dialog"
        aria-modal="true"
        aria-label={media.name || 'Penampil Media'}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.18 }}
        onClick={onClose}
        className="fixed inset-0 z-[126] bg-black/95 backdrop-blur-2xl flex flex-col justify-between"
      >
        {/* Clean Header: Close (×) + subtle label + optional Edit icon */}
        <div
          style={{
            paddingTop:
              'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.75rem)',
          }}
          onClick={(e) => e.stopPropagation()}
          className="px-4 pb-2 flex items-center justify-between gap-3 text-white shrink-0"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau layar penuh"
            className="w-11 h-11 rounded-full bg-white/12 hover:bg-white/22 inline-flex items-center justify-center m3-pressable touch-manipulation"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="min-w-0 text-center flex-1">
            <div className="text-xs font-semibold text-white/90 truncate">{media.name}</div>
            {media.ratioLabel && (
              <div className="text-[11px] text-white/60 truncate">{media.ratioLabel}</div>
            )}
          </div>

          {!isVideo && onOpenEditor ? (
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                onClose();
                onOpenEditor();
              }}
              aria-label="Sunting gambar"
              className="min-h-[44px] px-3.5 rounded-full bg-white/12 hover:bg-white/22 text-white text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable touch-manipulation"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          ) : (
            <div className="w-11 shrink-0" aria-hidden="true" />
          )}
        </div>

        {/* Center Media Canvas (supports vertical swipe to dismiss & native pinch-zoom) */}
        <div
          style={{ touchAction: 'pan-y pinch-zoom' }}
          onTouchStart={(e) => {
            if (e.touches.length !== 1) return;
            const target = e.currentTarget;
            target.dataset.touchStartX = String(e.touches[0].clientX);
            target.dataset.touchStartY = String(e.touches[0].clientY);
          }}
          onTouchEnd={(e) => {
            if (e.changedTouches.length !== 1) return;
            const target = e.currentTarget;
            const sx = Number(target.dataset.touchStartX ?? 'NaN');
            const sy = Number(target.dataset.touchStartY ?? 'NaN');
            if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
            const dx = e.changedTouches[0].clientX - sx;
            const dy = e.changedTouches[0].clientY - sy;
            if (Math.abs(dy) > 76 && Math.abs(dy) > Math.abs(dx) * 1.35) {
              void triggerHapticLight(reducedMotion);
              onClose();
            }
          }}
          className="flex-1 min-h-0 flex items-center justify-center px-4 py-2 overflow-hidden"
        >
          {isVideo ? (
            <motion.video
              initial={reducedMotion ? false : { scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reducedMotion ? undefined : { scale: 0.95, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
              src={media.url}
              poster={media.posterUrl}
              controls
              autoPlay
              loop
              playsInline
              onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
            />
          ) : (
            <motion.img
              initial={reducedMotion ? false : { scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reducedMotion ? undefined : { scale: 0.95, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
              src={media.url}
              alt={media.name}
              onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
            />
          )}
        </div>

        {/* Centered 3-Button Bottom Action Bar: Bagikan · Salin · Simpan */}
        <div
          style={{
            paddingBottom:
              'calc(1rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
          }}
          onClick={(e) => e.stopPropagation()}
          className="px-4 pt-3 flex flex-col items-center gap-2 shrink-0"
        >
          {inlineMsg && (
            <div className="text-[11.5px] font-medium text-amber-200/95 bg-white/10 px-3 py-1 rounded-full">
              {inlineMsg}
            </div>
          )}
          <div style={{ backgroundColor: 'rgba(30, 31, 32, 0.96)', borderColor: 'rgba(255, 255, 255, 0.08)', boxShadow: '0 10px 28px rgba(0, 0, 0, 0.6)' }}
          className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="min-h-[44px] px-4 rounded-full text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-white/12 active:bg-white/20 m3-pressable touch-manipulation"
            >
              {shareState === 'copied' ? <Check className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
              <span>{shareState === 'copied' ? 'Tersalin' : 'Bagikan'}</span>
            </button>
            <span aria-hidden="true" className="w-px h-5 bg-white/18" />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="min-h-[44px] px-4 rounded-full text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-white/12 active:bg-white/20 m3-pressable touch-manipulation"
            >
              {copyState === 'copied' ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copyState === 'copied' ? 'Tersalin' : 'Salin'}</span>
            </button>
            <span aria-hidden="true" className="w-px h-5 bg-white/18" />
            <button
              type="button"
              onClick={() => void handleSave()}
              className="min-h-[44px] px-4 rounded-full text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-white/12 active:bg-white/20 m3-pressable touch-manipulation"
            >
              {saveState === 'done' ? <Check className="w-4 h-4 text-emerald-300" /> : <Download className="w-4 h-4" />}
              <span>{saveState === 'done' ? 'Tersimpan' : 'Simpan'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};
