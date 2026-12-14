import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, ImagePlus, RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface CameraCaptureModalProps {
  open: boolean;
  reducedMotion: boolean;
  labels: {
    title: string;
    capture: string;
    switchCamera: string;
    chooseGallery: string;
    unavailable: string;
    close: string;
  };
  onClose: () => void;
  onCaptureFile: (file: File) => void;
  onFallbackInput: () => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  open,
  reducedMotion,
  labels,
  onClose,
  onCaptureFile,
  onFallbackInput,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsReady(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopStream();
      setCameraError(false);
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      stopStream();
      setCameraError(false);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(true);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setIsReady(true);
      } catch {
        if (!cancelled) {
          setCameraError(true);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, facingMode, stopStream]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `nawak-camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
        stopStream();
        onCaptureFile(file);
      },
      'image/jpeg',
      0.9
    );
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.16 }}
          onClick={onClose}
          style={{ backgroundColor: 'var(--md-scrim)' }}
          className="fixed inset-0 z-[130] backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full max-w-md rounded-[28px] border overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-black/5 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Camera style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                <span className="font-display font-semibold text-sm">{labels.title}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={labels.close}
                className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black aspect-[4/3] flex items-center justify-center overflow-hidden">
              {!cameraError ? (
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  muted
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-6 text-center text-white/85 space-y-3">
                  <Camera className="w-9 h-9 mx-auto opacity-70" />
                  <p className="text-xs leading-relaxed max-w-xs mx-auto">{labels.unavailable}</p>
                </div>
              )}
            </div>

            <div className="p-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFallbackInput();
                }}
                style={{
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[42px] px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{labels.chooseGallery}</span>
              </button>

              {!cameraError && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                    aria-label={labels.switchCamera}
                    style={{
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-10 h-10 rounded-full border inline-flex items-center justify-center nawak-row-interactive"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!isReady}
                    onClick={handleCapture}
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="min-h-[42px] px-5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 m3-pressable"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{labels.capture}</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
