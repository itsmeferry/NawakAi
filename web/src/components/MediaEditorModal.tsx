import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  autoResizeComposerTextarea,
  handleComposerKeyDown,
  resetComposerTextareaHeight,
} from '../utils/composerKeyHandler';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUp,
  BookmarkCheck,
  Check,
  Crop,
  Loader2,
  MapPin,
  MoreVertical,
  Palette,
  Redo2,
  Share2,
  Trash2,
  Type,
  Undo2,
  X,
  Wand2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  formatPinCoordinateInstruction,
  STYLE_PRESET_OPTIONS,
} from '../data/creativeTemplates';
import {
  classifyMediaIntent,
  extractRequestedAspectRatio,
  reframeImageDataUrlToAspectRatio,
} from '../utils/mediaIntent';
import { BffApiError, bffClient } from '../services/bffClient';
import { resolveAgentRoute } from '../services/agentRoute';
import { useApp } from '../state/AppContext';
import type { EditorPinPoint, ImageRevisionItem } from '../types/nawakai';
import {
  extractDominantColorHex,
  resolveImageUrlToDataUrl,
  shareMediaAsset,
} from '../utils/imageEncoding';
import { triggerHapticLight } from '../utils/nativeBridge';

type EditorTabId = 'describe' | 'restyle' | 'select' | 'resize';

const EDITOR_TABS: Array<{
  id: EditorTabId;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'describe', label: 'Deskripsikan', icon: <Type className="w-3.5 h-3.5" /> },
  { id: 'restyle', label: 'Ubah gaya', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'select', label: 'Pilih', icon: <MapPin className="w-3.5 h-3.5" /> },
  { id: 'resize', label: 'Ubah ukuran', icon: <Crop className="w-3.5 h-3.5" /> },
];

const ASPECT_OPTIONS: Array<{
  id: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
  label: string;
}> = [
  { id: '16:9', label: '16:9' },
  { id: '4:3', label: '4:3' },
  { id: '1:1', label: '1:1' },
  { id: '3:4', label: '3:4' },
  { id: '9:16', label: '9:16' },
];

export interface MediaEditorTarget {
  conversationId?: string;
  messageId?: string;
  title: string;
  imageUrl: string;
  downloadUrl?: string;
  aspectRatio?: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
}

interface MediaEditorModalProps {
  target: MediaEditorTarget | null;
  onClose: () => void;
  onImageUpdated?: (updated: {
    url: string;
    downloadUrl: string;
    previewDataUrl?: string;
    title: string;
    aspectRatio: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
  }) => void;
  onDeleteMedia?: () => void;
}

export const MediaEditorModal: React.FC<MediaEditorModalProps> = ({
  target,
  onClose,
  onImageUpdated,
  onDeleteMedia,
}) => {
  const { addLibraryItem, reducedMotion, registerBackInterceptor, settings } = useApp();
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [inlineStatus, setInlineStatus] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const inlineStatusTimerRef = useRef<number | null>(null);
  const flashInlineStatus = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setInlineStatus({ text, tone });
    if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    inlineStatusTimerRef.current = window.setTimeout(() => setInlineStatus(null), 2600);
  }, []);
  useEffect(() => {
    return () => {
      if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    };
  }, []);

  const [revisions, setRevisions] = useState<ImageRevisionItem[]>([]);
  const [revIndex, setRevIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<EditorTabId>('describe');
  const [editPrompt, setEditPrompt] = useState('');

  useLayoutEffect(() => {
    autoResizeComposerTextarea(editTextareaRef.current);
  }, [editPrompt]);
  const [pins, setPins] = useState<EditorPinPoint[]>([]);
  const [dominantColor, setDominantColor] = useState('#173A5E');
  const [menuOpen, setMenuOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [selectedRatio, setSelectedRatio] = useState<'16:9' | '4:3' | '1:1' | '3:4' | '9:16'>('1:1');
  const [reframeFitMode, setReframeFitMode] = useState<'cover' | 'pad_blur'>('cover');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Initialize revision stack when target changes
  useEffect(() => {
    if (!target) return;
    const initRatio = target.aspectRatio || '1:1';
    setRevisions([
      {
        id: `rev-init-${Date.now()}`,
        url: target.imageUrl,
        prompt: target.title || 'Gambar awal',
        aspectRatio: initRatio,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setRevIndex(0);
    setActiveTab('describe');
    setEditPrompt('');
    setPins([]);
    setSelectedRatio(initRatio);
    setReframeFitMode('cover');
    setMenuOpen(false);
    setIsApplying(false);
  }, [target]);

  const currentRev = revisions[revIndex] ?? null;

  // Dynamic blurred dominant-color backdrop
  useEffect(() => {
    if (!currentRev?.url) return;
    let active = true;
    void extractDominantColorHex(currentRev.url).then((hex) => {
      if (active) setDominantColor(hex);
    });
    return () => {
      active = false;
    };
  }, [currentRev?.url]);

  const canUndo = revIndex > 0;
  const canRedo = revIndex < revisions.length - 1;

  const handleUndo = useCallback(() => {
    if (!canUndo || isApplying) return;
    void triggerHapticLight(reducedMotion);
    const nextIdx = revIndex - 1;
    setRevIndex(nextIdx);
    const rev = revisions[nextIdx];
    if (rev) {
      setSelectedRatio(rev.aspectRatio);
      onImageUpdated?.({
        url: rev.url,
        downloadUrl: rev.url,
        previewDataUrl: rev.url.startsWith('data:') ? rev.url : undefined,
        title: rev.prompt,
        aspectRatio: rev.aspectRatio,
      });
    }
  }, [canUndo, isApplying, reducedMotion, revIndex, revisions, onImageUpdated]);

  const handleRedo = useCallback(() => {
    if (!canRedo || isApplying) return;
    void triggerHapticLight(reducedMotion);
    const nextIdx = revIndex + 1;
    setRevIndex(nextIdx);
    const rev = revisions[nextIdx];
    if (rev) {
      setSelectedRatio(rev.aspectRatio);
      onImageUpdated?.({
        url: rev.url,
        downloadUrl: rev.url,
        previewDataUrl: rev.url.startsWith('data:') ? rev.url : undefined,
        title: rev.prompt,
        aspectRatio: rev.aspectRatio,
      });
    }
  }, [canRedo, isApplying, reducedMotion, revIndex, revisions, onImageUpdated]);

  const applyEditInstruction = useCallback(
    async (
      rawInstruction: string,
      overrideRatio?: '16:9' | '4:3' | '1:1' | '3:4' | '9:16'
    ) => {
      if (!currentRev || isApplying) return;
      const finalRatio = overrideRatio || selectedRatio;
      const basePrompt =
        activeTab === 'select' || pins.length > 0
          ? formatPinCoordinateInstruction(rawInstruction, pins)
          : rawInstruction.trim();
      if (!basePrompt) return;

      void triggerHapticLight(reducedMotion);
      setIsApplying(true);
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        const { dataUrl, mimeType } = await resolveImageUrlToDataUrl(currentRev.url);
        const intent = classifyMediaIntent({
          prompt: basePrompt,
          hasReferenceImage: true,
          requestedMode: overrideRatio ? 'reframe_aspect_ratio' : undefined,
        });

        // Reframe murni via Canvas: default isi penuh (cover), pad-blur hanya pilihan eksplisit
        if (intent === 'reframe_aspect_ratio') {
          const targetRatio = overrideRatio || extractRequestedAspectRatio(basePrompt, finalRatio) || finalRatio;
          const reframed = await reframeImageDataUrlToAspectRatio(dataUrl, targetRatio, reframeFitMode);
          const nextRevision: ImageRevisionItem = {
            id: `rev-${Date.now()}`,
            url: reframed.dataUrl,
            prompt: rawInstruction.trim() || `Ubah rasio ${targetRatio}`,
            aspectRatio: targetRatio,
            createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
          setRevisions((prev) => [...prev.slice(0, revIndex + 1), nextRevision]);
          setRevIndex((prev) => prev + 1);
          setSelectedRatio(targetRatio);
          setEditPrompt('');
          resetComposerTextareaHeight(editTextareaRef.current);
          setPins([]);

          addLibraryItem({
            title: `Rasio ${targetRatio}: ${nextRevision.prompt.slice(0, 36)}`,
            kind: 'image',
            sourceSurface: 'Ngobrol',
            sizeLabel: `${reframed.sizeLabel} · ${reframed.width}×${reframed.height}`,
            content: basePrompt,
            previewUrl: reframed.dataUrl,
            downloadUrl: reframed.dataUrl,
            mimeType: reframed.mimeType,
            conversationId: target?.conversationId,
          });

          onImageUpdated?.({
            url: reframed.dataUrl,
            downloadUrl: reframed.dataUrl,
            previewDataUrl: reframed.dataUrl,
            title: `nawak-reframe-${targetRatio.replace(':', 'x')}.png`,
            aspectRatio: targetRatio,
          });

          flashInlineStatus(`Rasio diubah ke ${targetRatio} (${reframed.width}×${reframed.height}) ${reframeFitMode === 'cover' ? 'mengisi penuh frame.' : 'dengan latar blur, subjek utuh.'}`, 'ok');
          return;
        }

        const { image } = await bffClient.editImage(
          {
            prompt: basePrompt,
            imageBase64: dataUrl,
            mimeType,
            mode: 'edit',
            aspectRatio: finalRatio,
            conversationId: target?.conversationId ?? null,
            route: resolveAgentRoute({
              surface: 'Ngobrol',
              tier: 'fast_agent',
              branch: 'image',
              endpoint: '/images/edit',
            }),
          },
          ctrl.signal
        );

        const nextUrl = image.previewDataUrl || bffClient.resolveDownloadUrl(image.previewUrl);
        const nextDownload = bffClient.resolveDownloadUrl(image.downloadUrl || image.previewUrl);

        const nextRevision: ImageRevisionItem = {
          id: `rev-${Date.now()}`,
          url: nextUrl,
          prompt: rawInstruction.trim() || `Sunting (${finalRatio})`,
          aspectRatio: finalRatio,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setRevisions((prev) => [...prev.slice(0, revIndex + 1), nextRevision]);
        setRevIndex((prev) => prev + 1);
        setSelectedRatio(finalRatio);
        setEditPrompt('');
        resetComposerTextareaHeight(editTextareaRef.current);
        setPins([]);

        addLibraryItem({
          title: `Edit: ${nextRevision.prompt.slice(0, 42)}`,
          kind: 'image',
          sourceSurface: 'Ngobrol',
          sizeLabel: `${image.sizeLabel} · ${finalRatio}`,
          content: basePrompt,
          previewUrl: nextUrl,
          downloadUrl: nextDownload,
          mimeType: image.mimeType,
          conversationId: target?.conversationId,
        });

        onImageUpdated?.({
          url: nextUrl,
          downloadUrl: nextDownload,
          previewDataUrl: image.previewDataUrl,
          title: image.title || nextRevision.prompt,
          aspectRatio: finalRatio,
        });

        flashInlineStatus(image.notice || 'Gambar berhasil disunting & disimpan ke Pustaka.', 'ok');
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        const msg =
          err instanceof BffApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Gagal menyunting gambar.';
        flashInlineStatus(msg, 'err');
      } finally {
        setIsApplying(false);
      }
    },
    [
      currentRev,
      isApplying,
      selectedRatio,
      reframeFitMode,
      activeTab,
      pins,
      reducedMotion,
      target?.conversationId,
      revIndex,
      addLibraryItem,
      onImageUpdated,
      flashInlineStatus,
    ]
  );

  // Predictive Back closes menu first, then modal
  useEffect(() => {
    if (!target) return;
    return registerBackInterceptor(() => {
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      abortRef.current?.abort();
      onClose();
      return true;
    });
  }, [target, menuOpen, onClose, registerBackInterceptor]);

  // Keyboard shortcuts (Ctrl/Cmd+Z Undo, Ctrl/Cmd+Shift+Z Redo, Esc Close)
  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (menuOpen) setMenuOpen(false);
        else {
          abortRef.current?.abort();
          onClose();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, menuOpen, onClose, handleUndo, handleRedo]);

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTab !== 'select' || isApplying) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    void triggerHapticLight(reducedMotion);
    setPins((prev) => [
      ...prev.slice(-4),
      {
        id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        xPct: Math.max(2, Math.min(98, xPct)),
        yPct: Math.max(2, Math.min(98, yPct)),
      },
    ]);
  };

  if (!target || !currentRev || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="media-editor-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Editor Gambar Interaktif NawakAi"
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.18 }}
        className="fixed inset-0 z-[125] bg-[#0B0D12] text-white flex flex-col overflow-hidden select-none"
      >
        {/* Dynamic Blurred Dominant-Color Backdrop */}
        <div
          aria-hidden="true"
          style={{
            background: '#000000',
          }}
          className="pointer-events-none absolute inset-0 transition-colors duration-500"
        />

        {/* Top Header: Back (←), Undo (↶), Redo (↷), Overflow (⋮) */}
        <header
          style={{
            paddingTop:
              'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.5rem)',
          }}
          className="relative z-30 px-4 pb-2 flex items-center justify-between gap-3 shrink-0"
        >
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              onClose();
            }}
            aria-label="Kembali"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center m3-pressable touch-manipulation"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!canUndo || isApplying}
              onClick={handleUndo}
              aria-label="Urungkan edit (Undo)"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 inline-flex items-center justify-center m3-pressable touch-manipulation"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo || isApplying}
              onClick={handleRedo}
              aria-label="Ulangi edit (Redo)"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 inline-flex items-center justify-center m3-pressable touch-manipulation"
            >
              <Redo2 className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setMenuOpen((prev) => !prev);
                }}
                aria-label="Opsi editor"
                aria-expanded={menuOpen}
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center m3-pressable touch-manipulation"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {menuOpen && (
                <div
                  style={{
                    backgroundColor: 'rgba(22, 25, 34, 0.96)',
                    borderColor: 'rgba(255,255,255,0.14)',
                  }}
                  className="absolute right-0 top-12 w-52 rounded-2xl border shadow-2xl p-1.5 z-50 backdrop-blur-xl space-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      addLibraryItem({
                        title: `Suntingan: ${currentRev.prompt.slice(0, 40)}`,
                        kind: 'image',
                        sourceSurface: 'Ngobrol',
                        sizeLabel: `Revisi #${revIndex + 1} · ${currentRev.aspectRatio}`,
                        content: currentRev.prompt,
                        previewUrl: currentRev.url,
                        downloadUrl: currentRev.url,
                        mimeType: 'image/png',
                        conversationId: target.conversationId,
                      });
                      flashInlineStatus('Revisi gambar disimpan ke Pustaka.', 'ok');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium hover:bg-white/10 flex items-center gap-2.5"
                  >
                    <BookmarkCheck className="w-4 h-4 text-emerald-400" />
                    <span>Simpan ke Pustaka</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      const res = await shareMediaAsset({
                        url: currentRev.url,
                        title: currentRev.prompt || target.title,
                        mimeType: 'image/png',
                      });
                      if (res === 'copied') flashInlineStatus('Tautan disalin untuk dibagikan.', 'ok');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium hover:bg-white/10 flex items-center gap-2.5"
                  >
                    <Share2 className="w-4 h-4 text-sky-400" />
                    <span>Bagikan</span>
                  </button>
                  {onDeleteMedia && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDeleteMedia();
                        onClose();
                      }}
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-rose-300 hover:bg-rose-500/15 flex items-center gap-2.5"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Hapus Gambar</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Adaptive Workspace: Stage + Bottom/Side Tool Deck */}
        <div
          onClick={() => menuOpen && setMenuOpen(false)}
          className="relative z-10 flex-1 min-h-0 flex flex-col min-[840px]:flex-row items-center justify-between gap-4 px-4 pt-2"
        >
          {/* Interactive Canvas Stage */}
          <div className="flex-1 w-full min-h-0 flex flex-col items-center justify-center relative overflow-hidden">
            {/* Helper Banner in Select / Tap-to-Pin mode */}
            {activeTab === 'select' && (
              <div className="mb-2.5 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/15 text-[11.5px] text-white/90 text-center max-w-md">
                Ketuk titik untuk edit. Tekan di mana pun guna menambahkan titik.
              </div>
            )}

            <div
              ref={stageRef}
              onClick={handleStageTap}
              style={{
                cursor: activeTab === 'select' ? 'crosshair' : 'default',
              }}
              className="relative max-h-[54dvh] min-[840px]:max-h-[76dvh] max-w-full rounded-[24px] overflow-hidden shadow-2xl border border-white/15 bg-black/40"
            >
              <img
                src={currentRev.url}
                alt={currentRev.prompt}
                draggable={false}
                className="max-h-[54dvh] min-[840px]:max-h-[76dvh] w-auto max-w-full block object-contain"
              />

              {/* Tap-to-Pin Glowing Markers */}
              {pins.map((pin, idx) => (
                <button
                  key={pin.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void triggerHapticLight(reducedMotion);
                    setPins((prev) => prev.filter((p) => p.id !== pin.id));
                  }}
                  aria-label={`Hapus titik pin #${idx + 1}`}
                  style={{
                    left: `${pin.xPct}%`,
                    top: `${pin.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                    boxShadow: '0 0 18px 4px rgba(96, 165, 250, 0.78)',
                  }}
                  className="absolute w-7 h-7 rounded-full bg-sky-400 border-2 border-white text-[#08121E] text-[11px] font-bold inline-flex items-center justify-center z-20"
                >
                  {idx + 1}
                </button>
              ))}

              {/* Active Apply Loading Veil */}
              {isApplying && (
                <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex flex-col items-center justify-center gap-2.5 z-30">
                  <Loader2 className="w-7 h-7 animate-spin text-sky-300" />
                  <span className="text-xs font-semibold text-white/90">
                    Menerapkan suntingan...
                  </span>
                </div>
              )}
            </div>

            {/* Revision Badge */}
            <div className="mt-2 flex items-center gap-2 text-[11px] text-white/65">
              <span>
                Revisi {revIndex + 1}/{revisions.length}
              </span>
              <span>·</span>
              <span>Rasio {currentRev.aspectRatio}</span>
              {pins.length > 0 && (
                <>
                  <span>·</span>
                  <span className="text-sky-300">{pins.length} titik dipilih</span>
                </>
              )}
            </div>
          </div>

          {/* Interactive Tool Panel + Prompt Capsule */}
          <div
            style={{
              paddingBottom:
                'calc(1rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--kb-inset, 0px)))',
            }}
            className="w-full min-[840px]:w-[360px] shrink-0 flex flex-col gap-3"
          >
            {inlineStatus && (
              <div
                role="status"
                className={`rounded-2xl px-3.5 py-2 text-xs font-medium border ${
                  inlineStatus.tone === 'err'
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-100'
                    : 'bg-emerald-500/18 border-emerald-400/35 text-emerald-100'
                }`}
              >
                {inlineStatus.text}
              </div>
            )}
            {/* Dynamic Contextual Tool Options Above Tabs */}
            {activeTab === 'restyle' && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {STYLE_PRESET_OPTIONS.map((preset) => (
                  <button
                    key={preset.tag}
                    type="button"
                    disabled={isApplying}
                    onClick={() =>
                      void applyEditInstruction(
                        `Ubah gaya seluruh gambar menjadi @${preset.tag} (${preset.promptHint}) tanpa mengubah subjek inti.`
                      )
                    }
                    className="min-h-[38px] px-3.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/15 text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 disabled:opacity-45 m3-pressable touch-manipulation"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-amber-300" />
                    <span>@{preset.tag}</span>
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'resize' && (
              <div className="flex items-center gap-2 pb-0.5">
                {([
                  { id: 'cover', label: 'Penuhi frame' },
                  { id: 'pad_blur', label: 'Latar blur' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isApplying}
                    onClick={() => setReframeFitMode(opt.id)}
                    style={reframeFitMode === opt.id ? { backgroundColor: 'var(--md-primary-container)', color: 'var(--md-on-primary-container)' } : undefined}
                    className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 m3-pressable touch-manipulation ${reframeFitMode === opt.id ? '' : 'bg-white/12 hover:bg-white/20 border border-white/15 text-white'}`}
                  >
                    {reframeFitMode === opt.id && <Check className="w-3.5 h-3.5" />}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'resize' && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {ASPECT_OPTIONS.map((opt) => {
                  const isActive = selectedRatio === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isApplying}
                      onClick={() => {
                        setSelectedRatio(opt.id);
                        void applyEditInstruction(
                          `Sesuaikan komposisi dan bingkai gambar secara natural ke rasio aspek ${opt.id}.`,
                          opt.id
                        );
                      }}
                      style={
                        isActive
                          ? {
                              backgroundColor: 'var(--md-primary-container)',
                              color: 'var(--md-on-primary-container)',
                            }
                          : undefined
                      }
                      className={`min-h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 m3-pressable touch-manipulation ${
                        isActive ? '' : 'bg-white/12 hover:bg-white/20 border border-white/15 text-white'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5" />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 4 Bottom Tool Tabs: Deskripsikan | Ubah gaya | Pilih | Ubah ukuran */}
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-full bg-white/10 border border-white/12">
              {EDITOR_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setActiveTab(tab.id);
                    }}
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--md-primary-container)',
                            color: 'var(--md-on-primary-container)',
                          }
                        : undefined
                    }
                    className={`min-h-[38px] px-2 rounded-full text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors touch-manipulation ${
                      isActive ? 'shadow-sm' : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <span className="shrink-0">{tab.icon}</span>
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* "Jelaskan yang ingin diedit" Input Capsule */}
            <div
              style={{
                backgroundColor: 'rgba(30, 31, 32, 0.96)',
                borderColor: 'rgba(255, 255, 255, 0.08)',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.6)',
              }}
              className="nawak-composer-capsule flex items-end gap-2"
            >
              <textarea
                ref={editTextareaRef}
                rows={1}
                enterKeyHint="enter"
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                onKeyDown={(e) =>
                  handleComposerKeyDown(
                    e,
                    () => void applyEditInstruction(editPrompt),
                    settings.enterToSend
                  )
                }
                placeholder={
                  activeTab === 'select' && pins.length > 0
                    ? `Jelaskan perubahan di ${pins.length} titik terpilih...`
                    : 'Jelaskan yang ingin diedit'
                }
                aria-label="Jelaskan yang ingin diedit"
                style={{ height: '42px', color: '#E6E8EC' }}
                className="nawak-composer-textarea flex-1 min-w-0 bg-transparent text-white placeholder:text-white/55 resize-none min-h-[42px] max-h-[148px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] focus:outline-none"
              />
              {pins.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPins([])}
                  aria-label="Hapus titik"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center shrink-0 mb-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                disabled={isApplying || (!editPrompt.trim() && pins.length === 0)}
                onClick={() => void applyEditInstruction(editPrompt)}
                aria-label="Terapkan suntingan"
                style={{
                  backgroundColor:
                    editPrompt.trim() || pins.length > 0
                      ? 'var(--md-primary)'
                      : 'rgba(255,255,255,0.16)',
                  color:
                    editPrompt.trim() || pins.length > 0
                      ? 'var(--md-on-primary)'
                      : 'rgba(255,255,255,0.55)',
                }}
                className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 disabled:opacity-45 m3-pressable touch-manipulation"
              >
                {isApplying ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4 stroke-[2.25]" />
                )}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};
