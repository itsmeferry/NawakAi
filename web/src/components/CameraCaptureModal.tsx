import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Check, ImagePlus, RefreshCw, RotateCcw, X, Zap, ZapOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { triggerHapticLight } from '../utils/nativeBridge';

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
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop failure
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsReady(false);
    setTorchSupported(false);
    setTorchEnabled(false);
  }, []);

  const clearPreview = useCallback(() => {
    setCapturedFile(null);
    setCapturedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!open) {
      stopStream();
      clearPreview();
      setCameraError(false);
      return;
    }

    if (capturedPreviewUrl) {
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
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          try {
            const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
              torch?: boolean;
            };
            setTorchSupported(Boolean(caps?.torch) && facingMode === 'environment');
          } catch {
            setTorchSupported(false);
          }
        }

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
  }, [open, facingMode, capturedPreviewUrl, stopStream, clearPreview]);

  useEffect(() => {
    return () => {
      stopStream();
      if (capturedPreviewUrl) URL.revokeObjectURL(capturedPreviewUrl);
    };
  }, [stopStream, capturedPreviewUrl]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    const next = !torchEnabled;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchEnabled(next);
      void triggerHapticLight(reducedMotion);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;
    void triggerHapticLight(reducedMotion);
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 160);

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.save();
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, width, height);
      ctx.restore();
    } else {
      ctx.drawImage(video, 0, 0, width, height);
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `nawak-camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
        const previewUrl = URL.createObjectURL(blob);
        stopStream();
        setCapturedFile(file);
        setCapturedPreviewUrl(previewUrl);
      },
      'image/jpeg',
      0.92
    );
  };

  const handleConfirmCapture = () => {
    if (!capturedFile) return;
    void triggerHapticLight(reducedMotion);
    const fileToSend = capturedFile;
    clearPreview();
    onCaptureFile(fileToSend);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.18 }}
          className="fixed inset-0 z-[130] bg-black text-white flex flex-col overflow-hidden select-none"
        >
          {/* Edge-to-Edge Live Viewfinder OR Captured Review Frame */}
          <div className="relative flex-1 w-full h-full overflow-hidden bg-black flex items-center justify-center">
            {capturedPreviewUrl ? (
              <img
                src={capturedPreviewUrl}
                alt={labels.title}
                className="w-full h-full object-contain bg-black"
              />
            ) : !cameraError ? (
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className={`w-full h-full object-cover ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />
            ) : (
              <div className="px-6 text-center text-white/85 space-y-3 max-w-sm">
                <Camera className="w-11 h-11 mx-auto opacity-75" />
                <p className="text-sm leading-relaxed">{labels.unavailable}</p>
              </div>
            )}

            {/* Shutter Flash Pulse */}
            {shutterFlash && (
              <div className="pointer-events-none absolute inset-0 bg-white/70 transition-opacity duration-150" />
            )}

            {/* Floating Safe-Area Top Controls */}
            <div
              style={{
                paddingTop: 'calc(max(env(safe-area-inset-top, 0px), 12px) + 0.5rem)',
              }}
              className="pointer-events-none absolute inset-x-0 top-0 z-20 px-4 pb-6 bg-gradient-to-b from-black/55 via-black/20 to-transparent flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  clearPreview();
                  onClose();
                }}
                aria-label={labels.close}
                className="pointer-events-auto w-11 h-11 rounded-full bg-black/45 backdrop-blur-md text-white inline-flex items-center justify-center hover:bg-black/65 m3-pressable touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>

              {!capturedPreviewUrl && !cameraError && (
                <div className="pointer-events-auto flex items-center gap-2">
                  {torchSupported && (
                    <button
                      type="button"
                      onClick={() => void handleToggleTorch()}
                      aria-label={torchEnabled ? 'Matikan lampu kilat' : 'Nyalakan lampu kilat'}
                      aria-pressed={torchEnabled}
                      className={`w-11 h-11 rounded-full backdrop-blur-md inline-flex items-center justify-center m3-pressable touch-manipulation ${
                        torchEnabled
                          ? 'bg-amber-400/90 text-black'
                          : 'bg-black/45 text-white hover:bg-black/65'
                      }`}
                    >
                      {torchEnabled ? (
                        <Zap className="w-5 h-5" />
                      ) : (
                        <ZapOff className="w-5 h-5" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'));
                    }}
                    aria-label={labels.switchCamera}
                    className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md text-white inline-flex items-center justify-center hover:bg-black/65 m3-pressable touch-manipulation"
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {/* Floating Safe-Area Bottom Action Bar */}
            <div
              style={{
                paddingBottom: 'calc(max(env(safe-area-inset-bottom, 0px), 16px) + 1rem)',
              }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-6 pt-10 bg-gradient-to-t from-black/75 via-black/35 to-transparent"
            >
              {capturedPreviewUrl ? (
                <div className="pointer-events-auto max-w-md mx-auto flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      clearPreview();
                    }}
                    className="min-h-[48px] px-5 rounded-full bg-white/15 backdrop-blur-md text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-white/25 m3-pressable touch-manipulation"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Ulangi</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmCapture}
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="min-h-[48px] px-6 rounded-full text-sm font-semibold inline-flex items-center gap-2 shadow-lg m3-pressable touch-manipulation"
                  >
                    <Check className="w-4 h-4" />
                    <span>Gunakan Foto</span>
                  </button>
                </div>
              ) : (
                <div className="pointer-events-auto max-w-md mx-auto flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      stopStream();
                      onClose();
                      onFallbackInput();
                    }}
                    aria-label={labels.chooseGallery}
                    className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-md text-white inline-flex items-center justify-center hover:bg-white/25 m3-pressable touch-manipulation"
                  >
                    <ImagePlus className="w-5 h-5" />
                  </button>

                  {!cameraError ? (
                    <button
                      type="button"
                      disabled={!isReady}
                      onClick={handleCapture}
                      aria-label={labels.capture}
                      className="w-[72px] h-[72px] rounded-full border-[4px] border-white p-1 flex items-center justify-center disabled:opacity-40 active:scale-90 transition-transform duration-150 touch-manipulation"
                    >
                      <span className="w-full h-full rounded-full bg-white block" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        stopStream();
                        onClose();
                        onFallbackInput();
                      }}
                      className="min-h-[48px] px-5 rounded-full bg-white text-black text-sm font-semibold inline-flex items-center gap-2 m3-pressable"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>{labels.chooseGallery}</span>
                    </button>
                  )}

                  <div className="w-12 h-12" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
