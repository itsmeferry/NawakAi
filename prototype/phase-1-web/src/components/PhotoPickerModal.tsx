import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Check, Eye, FolderOpen, Image as ImageIcon, Library, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { bffClient } from '../services/bffClient';
import { useApp } from '../state/AppContext';
import { triggerHapticLight } from '../utils/nativeBridge';

export interface PickedPhotoResult {
  name: string;
  dataUrl: string;
  mimeType: string;
}

interface PhotoPickerModalProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  onConfirm: (photo: PickedPhotoResult) => void;
  onOpenCamera?: () => void;
}

export const PhotoPickerModal: React.FC<PhotoPickerModalProps> = ({
  open,
  title = 'Pilih Foto',
  onClose,
  onConfirm,
  onOpenCamera,
}) => {
  const { library, reducedMotion, registerBackInterceptor } = useApp();
  const [activeTab, setActiveTab] = useState<'foto' | 'koleksi'>('foto');
  const [selected, setSelected] = useState<PickedPhotoResult | null>(null);
  const [devicePhotos, setDevicePhotos] = useState<PickedPhotoResult[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const libraryImages = useMemo(
    () =>
      library
        .filter((item) => item.kind === 'image' && (item.previewUrl || item.downloadUrl))
        .map((item) => ({
          id: item.id,
          name: item.title,
          dataUrl: item.previewUrl || bffClient.resolveDownloadUrl(item.downloadUrl || ''),
          mimeType: item.mimeType || 'image/png',
          meta: item.sizeLabel,
        })),
    [library]
  );

  // Register Predictive Back handler while open (Preview -> Modal)
  useEffect(() => {
    if (!open) return;
    return registerBackInterceptor(() => {
      if (previewOpen) {
        setPreviewOpen(false);
        return true;
      }
      onClose();
      return true;
    });
  }, [open, previewOpen, onClose, registerBackInterceptor]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (previewOpen) setPreviewOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, previewOpen, onClose]);

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file, idx) => {
      if (!file.type.startsWith('image/')) {
        setInlineError('Pilih berkas foto atau gambar (PNG, JPG, WebP).');
        window.setTimeout(() => setInlineError(null), 2600);
        return;
      }
      setInlineError(null);
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        if (!result) return;
        const item: PickedPhotoResult = {
          name: file.name || `Foto-${Date.now()}.png`,
          dataUrl: result,
          mimeType: file.type || 'image/png',
        };
        setDevicePhotos((prev) => [item, ...prev.filter((p) => p.dataUrl !== item.dataUrl)]);
        if (idx === 0) {
          setSelected(item);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="photo-picker-backdrop"
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.16 }}
        onClick={onClose}
        style={{ backgroundColor: 'var(--md-scrim)' }}
        className="fixed inset-0 z-[122] flex items-end min-[840px]:items-center justify-center p-0 min-[840px]:p-6"
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={reducedMotion ? false : { y: 36, opacity: 0.9 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reducedMotion ? undefined : { y: 36, opacity: 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 420, damping: 34, mass: 0.85 }
          }
          onClick={(e) => e.stopPropagation()}
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            color: 'var(--md-on-surface)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="w-full min-[840px]:max-w-2xl max-h-[86dvh] rounded-t-[28px] min-[840px]:rounded-[28px] border-t min-[840px]:border shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-3 shrink-0">
            <div>
              <h3 className="font-display font-bold text-base">{title}</h3>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                Pilih foto dari perangkat atau koleksi NawakAi Anda
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pemilih foto"
              style={{ backgroundColor: 'var(--md-surface-container-high)' }}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-pressable touch-manipulation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {inlineError && (
            <div
              role="alert"
              style={{
                backgroundColor: 'var(--md-error-container)',
                color: 'var(--md-on-error-container)',
              }}
              className="mx-5 mb-2 rounded-xl px-3 py-2 text-xs font-medium shrink-0"
            >
              {inlineError}
            </div>
          )}

          {/* 2 Tabs: Foto | Koleksi */}
          <div className="px-5 pb-3 shrink-0">
            <div
              role="tablist"
              aria-label="Sumber Foto"
              style={{ backgroundColor: 'var(--md-surface-container)' }}
              className="grid grid-cols-2 p-1 rounded-full"
            >
              {(
                [
                  { id: 'foto', label: 'Foto', icon: <ImageIcon className="w-3.5 h-3.5" /> },
                  {
                    id: 'koleksi',
                    label: `Koleksi (${libraryImages.length})`,
                    icon: <Library className="w-3.5 h-3.5" />,
                  },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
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
                        : { color: 'var(--md-on-surface-variant)' }
                    }
                    className="min-h-[40px] rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors touch-manipulation"
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Body (Zero backdrop-filter inside scroll area; supports swipe Foto <-> Koleksi) */}
          <div
            data-no-drawer-swipe="true"
            style={{ touchAction: 'pan-y' }}
            onTouchStart={(e) => {
              if (e.touches.length !== 1) return;
              const target = e.currentTarget;
              target.dataset.tabSwipeX = String(e.touches[0].clientX);
              target.dataset.tabSwipeY = String(e.touches[0].clientY);
            }}
            onTouchEnd={(e) => {
              if (e.changedTouches.length !== 1) return;
              const target = e.currentTarget;
              const sx = Number(target.dataset.tabSwipeX ?? 'NaN');
              const sy = Number(target.dataset.tabSwipeY ?? 'NaN');
              if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
              const dx = e.changedTouches[0].clientX - sx;
              const dy = e.changedTouches[0].clientY - sy;
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
                if (dx < 0 && activeTab === 'foto') {
                  void triggerHapticLight(reducedMotion);
                  setActiveTab('koleksi');
                } else if (dx > 0 && activeTab === 'koleksi') {
                  void triggerHapticLight(reducedMotion);
                  setActiveTab('foto');
                }
              }
            }}
            className="flex-1 min-h-0 overflow-y-auto px-5 pb-4 nawak-scroll-160hz"
          >
            {activeTab === 'foto' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      fileInputRef.current?.click();
                    }}
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      borderColor: 'var(--md-outline-variant)',
                    }}
                    className="min-h-[82px] rounded-2xl border p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold m3-pressable touch-manipulation"
                  >
                    <FolderOpen style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />
                    <span>Pilih dari Galeri</span>
                  </button>

                  {onOpenCamera && (
                    <button
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        onOpenCamera();
                      }}
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                      }}
                      className="min-h-[82px] rounded-2xl border p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold m3-pressable touch-manipulation"
                    >
                      <Camera style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />
                      <span>Ambil Kamera</span>
                    </button>
                  )}
                </div>

                {devicePhotos.length > 0 ? (
                  <div className="space-y-2">
                    <div
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-[11px] font-semibold uppercase tracking-wide"
                    >
                      Foto Terpilih Sesi Ini
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {devicePhotos.map((photo, idx) => {
                        const isSelected = selected?.dataUrl === photo.dataUrl;
                        return (
                          <button
                            key={`${photo.name}-${idx}`}
                            type="button"
                            onClick={() => {
                              void triggerHapticLight(reducedMotion);
                              setSelected(photo);
                            }}
                            style={{
                              borderColor: isSelected
                                ? 'var(--md-primary)'
                                : 'var(--md-outline-variant)',
                              boxShadow: isSelected ? '0 0 0 2px var(--md-primary)' : undefined,
                            }}
                            className="relative aspect-square rounded-2xl overflow-hidden border text-left touch-manipulation"
                          >
                            <img
                              src={photo.dataUrl}
                              alt={photo.name}
                              className="w-full h-full object-cover"
                            />
                            {isSelected && (
                              <span
                                style={{
                                  backgroundColor: 'var(--md-primary)',
                                  color: 'var(--md-on-primary)',
                                }}
                                className="absolute top-2 right-2 w-6 h-6 rounded-full inline-flex items-center justify-center shadow"
                              >
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      color: 'var(--md-on-surface-variant)',
                    }}
                    className="rounded-2xl p-6 text-center text-xs leading-relaxed"
                  >
                    Ketuk <strong>Pilih dari Galeri</strong> atau <strong>Ambil Kamera</strong> untuk memilih foto, atau buka tab <strong>Koleksi</strong> untuk memakai hasil gambar dari Pustaka NawakAi.
                  </div>
                )}
              </div>
            ) : libraryImages.length === 0 ? (
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  color: 'var(--md-on-surface-variant)',
                }}
                className="rounded-2xl p-8 text-center text-xs"
              >
                Belum ada gambar tersimpan di Koleksi Pustaka NawakAi.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {libraryImages.map((item) => {
                  const isSelected = selected?.dataUrl === item.dataUrl;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        setSelected({
                          name: item.name,
                          dataUrl: item.dataUrl,
                          mimeType: item.mimeType,
                        });
                      }}
                      style={{
                        borderColor: isSelected
                          ? 'var(--md-primary)'
                          : 'var(--md-outline-variant)',
                        boxShadow: isSelected ? '0 0 0 2px var(--md-primary)' : undefined,
                      }}
                      className="relative aspect-square rounded-2xl overflow-hidden border text-left touch-manipulation"
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent text-white text-[11px] truncate">
                        {item.name}
                      </div>
                      {isSelected && (
                        <span
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="absolute top-2 right-2 w-6 h-6 rounded-full inline-flex items-center justify-center shadow"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Bar: Pratinjau + Selesai */}
          <div
            style={{
              borderColor: 'var(--md-divider)',
              backgroundColor: 'var(--md-surface-container-low)',
              paddingBottom:
                'calc(1rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
            }}
            className="px-5 pt-3 border-t flex items-center justify-between gap-3 shrink-0"
          >
            <button
              type="button"
              disabled={!selected}
              onClick={() => {
                if (!selected) return;
                void triggerHapticLight(reducedMotion);
                setPreviewOpen(true);
              }}
              style={{
                backgroundColor: 'var(--md-surface-container-high)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[44px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 m3-pressable touch-manipulation"
            >
              <Eye className="w-4 h-4" />
              <span>Pratinjau</span>
            </button>

            <button
              type="button"
              disabled={!selected}
              onClick={() => {
                if (!selected) return;
                void triggerHapticLight(reducedMotion);
                onConfirm(selected);
                onClose();
              }}
              style={{
                backgroundColor: selected
                  ? 'var(--md-primary)'
                  : 'var(--md-surface-container-highest)',
                color: selected ? 'var(--md-on-primary)' : 'var(--md-on-surface-variant)',
              }}
              className="min-h-[44px] px-6 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 m3-pressable touch-manipulation"
            >
              <Check className="w-4 h-4" />
              <span>Selesai</span>
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
        </motion.div>

        {/* Quick Full-Screen Pratinjau Overlay */}
        {previewOpen && selected && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setPreviewOpen(false);
            }}
            className="fixed inset-0 z-[130] bg-black/92 flex flex-col items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              aria-label="Tutup pratinjau"
              className="fixed top-4 right-4 w-11 h-11 rounded-full bg-white/15 text-white inline-flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={selected.dataUrl}
              alt={selected.name}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[78dvh] max-w-full rounded-2xl object-contain"
            />
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreviewOpen(false);
                  onConfirm(selected);
                  onClose();
                }}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[44px] px-6 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Pakai Foto Ini</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};
