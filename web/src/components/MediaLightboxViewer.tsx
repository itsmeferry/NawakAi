import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Minus, Plus, Share2, Wand2, X } from 'lucide-react';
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
  const [zoomScale, setZoomScale] = useState(1);
  const [zoomOffset, setZoomOffset] = useState({ x: 0, y: 0 });
  const [zoomInteracting, setZoomInteracting] = useState(false);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ distance: number; scale: number; offset: { x: number; y: number } } | null>(null);
  const dragRef = useRef<{ x: number; y: number; offset: { x: number; y: number }; moved: boolean } | null>(null);
  const lastTapRef = useRef(0);

  const clampZoom = (value: number) => Math.max(1, Math.min(4, value));
  const clampOffset = (offset: { x: number; y: number }, scale: number) => {
    const limit = Math.max(0, (scale - 1) * 260);
    return {
      x: Math.max(-limit, Math.min(limit, offset.x)),
      y: Math.max(-limit, Math.min(limit, offset.y)),
    };
  };
  const applyZoom = (nextScale: number, nextOffset = zoomOffset) => {
    const scale = clampZoom(nextScale);
    setZoomScale(scale);
    setZoomOffset(scale <= 1 ? { x: 0, y: 0 } : clampOffset(nextOffset, scale));
  };
  const resetZoom = () => {
    setZoomScale(1);
    setZoomOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    resetZoom();
    pointersRef.current.clear();
    pinchRef.current = null;
    dragRef.current = null;
  }, [media?.url, media?.type]);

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
      } else if (media.type === 'image' && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        setZoomScale((scale) => clampZoom(scale + 0.25));
      } else if (media.type === 'image' && e.key === '-') {
        e.preventDefault();
        setZoomScale((scale) => {
          const next = clampZoom(scale - 0.25);
          if (next <= 1) setZoomOffset({ x: 0, y: 0 });
          return next;
        });
      } else if (media.type === 'image' && e.key === '0') {
        e.preventDefault();
        resetZoom();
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

        {/* Center Media Canvas: gambar pinch/double-tap/wheel/drag zoom,
            swipe vertikal menutup hanya saat skala 1. */}
        <div
          style={{ touchAction: isVideo ? 'pan-y pinch-zoom' : 'none' }}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => {
            if (isVideo) return;
            e.preventDefault();
            applyZoom(zoomScale + (e.deltaY < 0 ? 0.2 : -0.2));
          }}
          onDoubleClick={(e) => {
            if (isVideo) return;
            e.preventDefault();
            if (zoomScale > 1) resetZoom();
            else applyZoom(2.5, { x: 0, y: 0 });
          }}
          onPointerDown={(e) => {
            if (isVideo) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            setZoomInteracting(true);
            if (pointersRef.current.size === 2) {
              const [a, b] = [...pointersRef.current.values()];
              pinchRef.current = {
                distance: Math.hypot(a.x - b.x, a.y - b.y),
                scale: zoomScale,
                offset: zoomOffset,
              };
              dragRef.current = null;
            } else if (pointersRef.current.size === 1) {
              dragRef.current = { x: e.clientX, y: e.clientY, offset: zoomOffset, moved: false };
            }
          }}
          onPointerMove={(e) => {
            if (isVideo || !pointersRef.current.has(e.pointerId)) return;
            pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (pointersRef.current.size === 2 && pinchRef.current) {
              const [a, b] = [...pointersRef.current.values()];
              const distance = Math.hypot(a.x - b.x, a.y - b.y);
              if (pinchRef.current.distance > 0) {
                applyZoom(
                  pinchRef.current.scale * (distance / pinchRef.current.distance),
                  pinchRef.current.offset
                );
              }
              return;
            }
            const drag = dragRef.current;
            if (!drag) return;
            const dx = e.clientX - drag.x;
            const dy = e.clientY - drag.y;
            if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
            if (zoomScale > 1) {
              setZoomOffset(clampOffset({ x: drag.offset.x + dx, y: drag.offset.y + dy }, zoomScale));
            }
          }}
          onPointerUp={(e) => {
            if (isVideo) return;
            const drag = dragRef.current;
            pointersRef.current.delete(e.pointerId);
            if (pointersRef.current.size < 2) pinchRef.current = null;
            if (pointersRef.current.size === 0) {
              setZoomInteracting(false);
              if (drag && e.pointerType !== 'mouse' && !drag.moved) {
                const now = Date.now();
                if (now - lastTapRef.current < 320) {
                  if (zoomScale > 1) resetZoom();
                  else applyZoom(2.5, { x: 0, y: 0 });
                  lastTapRef.current = 0;
                } else {
                  lastTapRef.current = now;
                }
              } else if (drag && zoomScale <= 1) {
                const dx = e.clientX - drag.x;
                const dy = e.clientY - drag.y;
                if (Math.abs(dy) > 76 && Math.abs(dy) > Math.abs(dx) * 1.35) {
                  void triggerHapticLight(reducedMotion);
                  onClose();
                }
              }
              dragRef.current = null;
            }
          }}
          onPointerCancel={(e) => {
            pointersRef.current.delete(e.pointerId);
            if (pointersRef.current.size === 0) {
              setZoomInteracting(false);
              pinchRef.current = null;
              dragRef.current = null;
            }
          }}
          className="flex-1 min-h-0 flex items-center justify-center px-4 py-2 overflow-hidden select-none"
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
            <img
              src={media.url}
              alt={media.name}
              draggable={false}
              style={{
                transform: `translate3d(${zoomOffset.x}px, ${zoomOffset.y}px, 0) scale(${zoomScale})`,
                transition: zoomInteracting || reducedMotion ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                cursor: zoomScale > 1 ? 'grab' : 'zoom-in',
              }}
              className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl will-change-transform"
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
          {!isVideo && (
            <div
              style={{ backgroundColor: 'rgba(30, 31, 32, 0.96)', borderColor: 'rgba(255, 255, 255, 0.08)' }}
              className="inline-flex items-center gap-1 rounded-full border px-1.5 py-1"
              aria-label="Kontrol zoom gambar"
            >
              <button
                type="button"
                onClick={() => applyZoom(zoomScale - 0.25)}
                disabled={zoomScale <= 1}
                aria-label="Perkecil gambar"
                className="w-10 h-10 rounded-full text-white inline-flex items-center justify-center hover:bg-white/12 disabled:opacity-35 touch-manipulation"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetZoom}
                aria-label="Atur ulang zoom gambar"
                className="min-w-14 h-10 px-2 rounded-full text-white text-xs font-semibold tabular-nums hover:bg-white/12 touch-manipulation"
              >
                {Math.round(zoomScale * 100)}%
              </button>
              <button
                type="button"
                onClick={() => applyZoom(zoomScale + 0.25)}
                disabled={zoomScale >= 4}
                aria-label="Perbesar gambar"
                className="w-10 h-10 rounded-full text-white inline-flex items-center justify-center hover:bg-white/12 disabled:opacity-35 touch-manipulation"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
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
