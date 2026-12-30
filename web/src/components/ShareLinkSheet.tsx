import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Link2,
  Loader2,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  bffClient,
  type BffShareCreateResponse,
  type BffShareFileInput,
  type BffShareMessageInput,
} from '../services/bffClient';
import { useApp } from '../state/AppContext';
import { copyTextSafely, triggerHapticLight } from '../utils/nativeBridge';
import {
  formatReadableTranscript,
  isClientSensitiveFilePath,
} from '../utils/shareHelpers';

export { formatReadableTranscript, isClientSensitiveFilePath };

export interface ShareLinkSheetProps {
  open: boolean;
  onClose: () => void;
  surface: 'ngobrol' | 'studio';
  conversationId?: string | null;
  title: string;
  messages: BffShareMessageInput[];
  files?: BffShareFileInput[] | null;
  reducedMotion?: boolean;
}

export const ShareLinkSheet: React.FC<ShareLinkSheetProps> = ({
  open,
  onClose,
  surface,
  conversationId,
  title,
  messages,
  files,
  reducedMotion = false,
}) => {
  const { registerBackInterceptor } = useApp();
  const [status, setStatus] = useState<'idle' | 'creating' | 'ready' | 'error' | 'revoking' | 'revoked'>('idle');
  const [shareData, setShareData] = useState<BffShareCreateResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copiedMode, setCopiedMode] = useState<'none' | 'url' | 'transcript'>('none');
  const requestIdRef = useRef(0);
  const feedbackTimerRef = useRef<number | null>(null);

  const safeFiles = useMemo(() => {
    if (surface !== 'studio' || !Array.isArray(files)) return null;
    return files.filter((f) => f && f.path && !isClientSensitiveFilePath(f.path));
  }, [files, surface]);

  const readableTranscript = useMemo(
    () => formatReadableTranscript(title, messages),
    [title, messages]
  );

  const setTransientFeedback = useCallback((msg: string, mode: 'none' | 'url' | 'transcript' = 'none') => {
    setFeedback(msg);
    setCopiedMode(mode);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback('');
      setCopiedMode('none');
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  // LIFO swipe-back interceptor
  useEffect(() => {
    if (!open) return;
    return registerBackInterceptor(() => {
      onClose();
      return true;
    });
  }, [open, onClose, registerBackInterceptor]);

  const createLink = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setStatus('creating');
    setShareData(null);
    setErrorMessage('');
    setFeedback('');
    setCopiedMode('none');

    try {
      const created = await bffClient.createShareLink({
        surface,
        conversationId: conversationId ?? null,
        title: title.trim() || (surface === 'studio' ? 'Proyek NawakStudio' : 'Obrolan NawakAi'),
        messages,
        files: surface === 'studio' ? safeFiles : null,
      });
      if (requestIdRef.current !== reqId) return;
      setShareData(created);
      setStatus('ready');
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Server sedang tidak dapat dijangkau. Anda tetap dapat menyalin transkrip rapi.';
      setErrorMessage(msg);
      setStatus('error');
    }
  }, [conversationId, messages, safeFiles, surface, title]);

  useEffect(() => {
    if (!open) {
      requestIdRef.current += 1;
      setStatus('idle');
      setShareData(null);
      setErrorMessage('');
      setFeedback('');
      setCopiedMode('none');
      return;
    }
    void createLink();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleCopyUrl = async () => {
    if (!shareData?.shareUrl) return;
    void triggerHapticLight(reducedMotion);
    const ok = await copyTextSafely(shareData.shareUrl);
    setTransientFeedback(
      ok ? 'Tautan disalin ke clipboard.' : 'Tidak dapat menyalin otomatis. Salin tautan dari kotak di atas.',
      ok ? 'url' : 'none'
    );
  };

  const handleCopyTranscript = async () => {
    void triggerHapticLight(reducedMotion);
    const ok = await copyTextSafely(readableTranscript);
    setTransientFeedback(
      ok ? 'Transkrip rapi disalin ke clipboard.' : 'Tidak dapat menyalin otomatis.',
      ok ? 'transcript' : 'none'
    );
  };

  const handleSystemShare = async () => {
    if (!shareData?.shareUrl) return;
    void triggerHapticLight(reducedMotion);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareData.title || title || 'NawakAi',
          text:
            surface === 'studio'
              ? `Lihat proyek NawakStudio "${shareData.title || title}" (read-only):`
              : `Lihat obrolan NawakAi "${shareData.title || title}" (read-only):`,
          url: shareData.shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await handleCopyUrl();
  };

  const handleRevoke = async () => {
    if (!shareData?.shareId || status === 'revoking') return;
    void triggerHapticLight(reducedMotion);
    setStatus('revoking');
    setFeedback('');
    try {
      await bffClient.revokeShareLink(shareData.shareId, shareData.revokeToken);
      setStatus('revoked');
      setFeedback('Tautan berhasil dinonaktifkan dan tidak lagi dapat dibuka.');
    } catch (err) {
      setStatus('ready');
      setFeedback(
        err instanceof Error && err.message
          ? err.message
          : 'Gagal menonaktifkan tautan. Silakan coba lagi.'
      );
    }
  };

  const heading = surface === 'studio' ? 'Bagikan Proyek' : 'Bagikan Obrolan';
  const publicHint =
    surface === 'studio'
      ? 'Siapa pun yang memiliki tautan ini dapat melihat (read-only) isi obrolan dan berkas proyek publik ini.'
      : 'Siapa pun yang memiliki tautan ini dapat melihat (read-only) isi obrolan ini.';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={heading}
        >
          <motion.button
            type="button"
            aria-label="Tutup"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75"
          />

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{ backgroundColor: '#1e1f20' }}
            className="relative z-10 w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] border border-white/10 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[#f1f3f4] shadow-2xl space-y-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-black flex items-center justify-center shrink-0">
                  <Link2 className="w-4 h-4 text-[#8ab4f8]" />
                </div>
                <div className="min-w-0">
                  <h2 className="nk-text-title-sm font-semibold leading-tight truncate">{heading}</h2>
                  <p className="nk-text-label text-[#9aa0a6] truncate">{title || 'NawakAi'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-9 h-9 rounded-full bg-black/60 hover:bg-black inline-flex items-center justify-center text-[#bdc1c6] hover:text-white transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body States */}
            {status === 'creating' && (
              <div className="rounded-2xl bg-black px-4 py-6 flex items-center justify-center gap-3 nk-text-body-md text-[#bdc1c6]">
                <Loader2 className="w-4 h-4 animate-spin text-[#8ab4f8]" />
                <span>Membuat tautan read-only...</span>
              </div>
            )}

            {(status === 'ready' || status === 'revoking') && shareData && (
              <div className="space-y-3.5">
                <p className="nk-text-body-sm leading-relaxed text-[#bdc1c6]">
                  {publicHint}
                </p>

                <div className="rounded-2xl bg-black border border-white/10 px-3.5 py-3 flex items-center gap-2.5">
                  <input
                    type="text"
                    readOnly
                    value={shareData.shareUrl}
                    aria-label="Tautan publik"
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 bg-transparent nk-text-body-sm font-mono text-[#f1f3f4] focus:outline-none truncate"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="w-8 h-8 rounded-full bg-[#1e1f20] hover:bg-white/15 inline-flex items-center justify-center shrink-0 transition-colors"
                    aria-label="Salin tautan"
                  >
                    {copiedMode === 'url' ? (
                      <Check className="w-4 h-4 text-[#81c995]" />
                    ) : (
                      <Copy className="w-4 h-4 text-[#f1f3f4]" />
                    )}
                  </button>
                </div>

                {surface === 'studio' && (
                  <p className="nk-text-label text-[#9aa0a6]">
                    {shareData.fileCount} berkas proyek publik disertakan. Berkas sensitif (seperti .env atau kunci privat) disaring otomatis.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="h-11 rounded-full bg-[#f1f3f4] text-black nk-text-body-md font-semibold inline-flex items-center justify-center gap-2 active:opacity-85 transition-opacity"
                  >
                    {copiedMode === 'url' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>{copiedMode === 'url' ? 'Tersalin' : 'Salin Tautan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSystemShare()}
                    className="h-11 rounded-full bg-black border border-white/12 text-[#f1f3f4] nk-text-body-md font-semibold inline-flex items-center justify-center gap-2 hover:bg-white/5 active:opacity-85 transition-all"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Bagikan ke...</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={status === 'revoking'}
                  onClick={() => void handleRevoke()}
                  className="w-full h-10 rounded-full nk-text-body-sm font-medium text-[#f28b82] hover:bg-[#f28b82]/10 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {status === 'revoking' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Nonaktifkan Tautan</span>
                </button>
              </div>
            )}

            {status === 'revoked' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-black border border-white/10 p-4 nk-text-body-sm text-[#bdc1c6] leading-relaxed">
                  Tautan publik ini sudah dinonaktifkan. Pengunjung yang membuka tautan tersebut tidak akan dapat melihat isinya.
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void createLink()}
                    className="h-10 rounded-full bg-[#f1f3f4] text-black nk-text-body-sm font-semibold"
                  >
                    Buat Tautan Baru
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 rounded-full bg-black border border-white/12 text-[#f1f3f4] nk-text-body-sm font-semibold"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}

            {status === 'error' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-black border border-[#f28b82]/30 p-3.5 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#f28b82] shrink-0 mt-0.5" />
                  <div className="space-y-1 nk-text-body-sm leading-relaxed text-[#e8eaed]">
                    <div className="font-medium">Gagal membuat tautan publik</div>
                    <div className="text-[#9aa0a6]">
                      {errorMessage || 'Periksa koneksi internet Anda, lalu coba lagi.'}
                    </div>
                  </div>
                </div>
                <p className="nk-text-body-sm text-[#9aa0a6] leading-relaxed">
                  Sebagai alternatif offline, Anda dapat menyalin transkrip rapi (tanpa kode mentah/JSON).
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyTranscript()}
                    className="h-11 rounded-full bg-[#f1f3f4] text-black nk-text-body-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    {copiedMode === 'transcript' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>{copiedMode === 'transcript' ? 'Tersalin' : 'Salin Transkrip'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void createLink()}
                    className="h-11 rounded-full bg-black border border-white/12 text-[#f1f3f4] nk-text-body-sm font-semibold"
                  >
                    Coba Lagi
                  </button>
                </div>
              </div>
            )}

            {feedback && (
              <div className="text-center nk-text-label text-[#8ab4f8] pt-0.5">
                {feedback}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
