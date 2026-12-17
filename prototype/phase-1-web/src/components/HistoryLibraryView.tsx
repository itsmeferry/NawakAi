import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  CheckSquare,
  Download,
  FileCode2,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Maximize2,
  MessageSquare,
  Mic,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import { resolveBffMediaUrl } from '../services/bffClient';
import type { Conversation, LibraryItem } from '../types/nawakai';
import { downloadArtifactToDevice } from '../utils/downloadArtifact';
import { COPY } from '../utils/i18n';

type DeleteModalTarget =
  | { mode: 'single'; item: Conversation }
  | { mode: 'batch'; items: Conversation[] }
  | null;

export const HistoryView: React.FC = () => {
  const {
    conversations,
    setActiveConversationId,
    navigate,
    deleteConversation,
    deleteConversations,
    activeLanguage,
    reducedMotion,
  } = useApp();

  const t = COPY[activeLanguage];
  const [query, setQuery] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<DeleteModalTarget>(null);

  useEffect(() => {
    if (!deleteTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.previewText.toLowerCase().includes(q)
    );
  }, [conversations, query]);

  // Keep selectedIds valid against existing conversations
  useEffect(() => {
    const existingSet = new Set(conversations.map((c) => c.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => existingSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [conversations]);

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((c) => selectedIds.includes(c.id));

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filtered.map((c) => c.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const selectedConversations = useMemo(
    () => conversations.filter((c) => selectedIds.includes(c.id)),
    [conversations, selectedIds]
  );

  const historyDeleteModal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {deleteTarget && (
              <motion.div
                key="history-delete-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setDeleteTarget(null);
                }}
                style={{ backgroundColor: 'rgba(6, 10, 18, 0.62)' }}
                className="fixed inset-0 z-[120] backdrop-blur-md flex items-center justify-center p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: 8 }}
                  transition={
                    reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
                  }
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full max-w-md rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        style={{
                          backgroundColor: 'var(--md-error-container)',
                          color: 'var(--md-error)',
                        }}
                        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="font-display font-bold text-base">
                          {deleteTarget.mode === 'single'
                            ? t.deleteConfirmTitle
                            : `${t.deleteConfirmTitle} (${deleteTarget.items.length})`}
                        </h2>
                        <p
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="text-xs mt-0.5"
                        >
                          {deleteTarget.mode === 'single'
                            ? 'Percakapan berikut akan dihapus permanen dari riwayat.'
                            : `${deleteTarget.items.length} percakapan terpilih akan dihapus permanen dari riwayat.`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(null)}
                      aria-label={t.cancel}
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Focused Target Item Preview */}
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      borderColor: 'var(--md-outline-variant)',
                    }}
                    className="rounded-2xl border p-3 max-h-56 overflow-y-auto space-y-2"
                  >
                    {deleteTarget.mode === 'single' ? (
                      <div className="flex items-start gap-3">
                        <div
                          style={{
                            backgroundColor: 'var(--md-primary-container)',
                            color: 'var(--md-on-primary-container)',
                          }}
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                        >
                          {deleteTarget.item.originSurface === 'Voice' ? (
                            <Mic className="w-4 h-4" />
                          ) : (
                            <MessageSquare className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold leading-snug break-words">
                            {deleteTarget.item.title}
                          </div>
                          {deleteTarget.item.previewText && (
                            <p
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-xs line-clamp-2 mt-1"
                            >
                              {deleteTarget.item.previewText}
                            </p>
                          )}
                          <div
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="text-[11px] mt-1.5 font-medium"
                          >
                            {deleteTarget.item.originSurface} · {deleteTarget.item.messages.length}{' '}
                            pesan · {deleteTarget.item.updatedAt}
                          </div>
                        </div>
                      </div>
                    ) : (
                      deleteTarget.items.map((conv) => (
                        <div
                          key={conv.id}
                          style={{
                            backgroundColor: 'var(--md-surface-container-low)',
                            borderColor: 'var(--md-divider)',
                          }}
                          className="p-2.5 rounded-xl border flex items-center gap-2.5"
                        >
                          {conv.originSurface === 'Voice' ? (
                            <Mic
                              style={{ color: 'var(--md-error)' }}
                              className="w-4 h-4 shrink-0"
                            />
                          ) : (
                            <MessageSquare
                              style={{ color: 'var(--md-error)' }}
                              className="w-4 h-4 shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">{conv.title}</div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-[11px] truncate"
                            >
                              {conv.originSurface} · {conv.messages.length} pesan · {conv.updatedAt}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(null)}
                      style={{
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[42px] px-4 rounded-xl border text-xs font-medium nawak-row-interactive m3-transition"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (deleteTarget.mode === 'single') {
                          deleteConversation(deleteTarget.item.id);
                          setSelectedIds((prev) =>
                            prev.filter((id) => id !== deleteTarget.item.id)
                          );
                        } else {
                          const ids = deleteTarget.items.map((i) => i.id);
                          deleteConversations(ids);
                          setSelectedIds([]);
                          setSelectMode(false);
                        }
                        setDeleteTarget(null);
                      }}
                      style={{
                        backgroundColor: 'var(--md-error)',
                        color: 'var(--md-on-error)',
                      }}
                      className="min-h-[42px] px-5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 m3-transition m3-pressable"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {deleteTarget.mode === 'batch'
                          ? `${t.deleteAction} (${deleteTarget.items.length})`
                          : t.deleteAction}
                      </span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
            {t.historySubtitle}
          </p>
          <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t.navHistory}
          </h1>
        </div>

        {conversations.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {selectMode ? (
              <>
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive m3-transition"
                >
                  {allFilteredSelected ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>{t.clearSelection}</span>
                    </>
                  ) : (
                    <>
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>{t.selectAll}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={selectedConversations.length === 0}
                  onClick={() => {
                    if (selectedConversations.length === 0) return;
                    setDeleteTarget({ mode: 'batch', items: selectedConversations });
                  }}
                  style={{
                    backgroundColor:
                      selectedConversations.length > 0
                        ? 'var(--md-error)'
                        : 'var(--md-surface-container)',
                    color:
                      selectedConversations.length > 0
                        ? 'var(--md-on-error)'
                        : 'var(--md-on-surface-variant)',
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 m3-transition m3-pressable"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {t.deleteSelected}
                    {selectedConversations.length > 0 ? ` (${selectedConversations.length})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectMode(false);
                    setSelectedIds([]);
                  }}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface-variant)',
                  }}
                  className="min-h-[40px] px-3 rounded-xl border text-xs font-medium nawak-row-interactive m3-transition"
                >
                  {t.cancel}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setSelectMode(true)}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[40px] px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive m3-transition m3-pressable"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{t.selectItems}</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="relative max-w-md">
        <Search
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchChats}
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl border text-sm focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface-variant)',
          }}
          className="p-8 rounded-2xl border text-center text-sm"
        >
          Riwayat obrolan kosong atau tidak ditemukan.
        </div>
      ) : (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="rounded-2xl border divide-y divide-[var(--md-divider)] nawak-card-surface"
        >
          {filtered.map((conv) => {
            const isChecked = selectedIds.includes(conv.id);
            return (
              <div
                key={conv.id}
                style={
                  selectMode && isChecked
                    ? { backgroundColor: 'color-mix(in srgb, var(--md-primary-container) 35%, transparent)' }
                    : undefined
                }
                className="p-4 flex items-center justify-between gap-3 m3-transition"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (selectMode) {
                      toggleSelectId(conv.id);
                      return;
                    }
                    setActiveConversationId(conv.id);
                    navigate('ngobrol');
                  }}
                  className="flex-1 text-left min-w-0 flex items-start gap-3 m3-pressable"
                >
                  {selectMode && (
                    <span
                      style={{
                        backgroundColor: isChecked ? 'var(--md-primary)' : 'transparent',
                        borderColor: isChecked
                          ? 'var(--md-primary)'
                          : 'var(--md-outline)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="mt-2 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 m3-transition"
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                  )}

                  <div
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }}
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  >
                    {conv.originSurface === 'Voice' ? (
                      <Mic className="w-4 h-4" />
                    ) : (
                      <MessageSquare className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm truncate">{conv.title}</div>
                    <div
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs truncate mt-0.5"
                    >
                      {conv.originSurface} · {conv.messages.length} pesan · {conv.updatedAt}
                    </div>
                  </div>
                </button>

                {!selectMode && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ mode: 'single', item: conv })}
                      aria-label={`Hapus ${conv.title}`}
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[var(--md-error-container)] hover:text-[var(--md-error)] inline-flex items-center justify-center m3-transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {historyDeleteModal}
    </div>
  );
};

export const LibraryView: React.FC = () => {
  const {
    library,
    deleteLibraryItem,
    setPreviewArtifact,
    setActiveProjectId,
    setStudioViewMode,
    navigate,
    showToast,
    activeLanguage,
    reducedMotion,
  } = useApp();
  const t = COPY[activeLanguage];
  const [filterKind, setFilterKind] = useState<'all' | LibraryItem['kind']>('all');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<LibraryItem | null>(null);
  const [previewMedia, setPreviewMedia] = useState<{
    type: 'image' | 'video';
    url: string;
    downloadUrl?: string;
    title: string;
    mimeType?: string;
  } | null>(null);

  useEffect(() => {
    if (!confirmDeleteItem && !previewMedia) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewMedia) setPreviewMedia(null);
        else setConfirmDeleteItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDeleteItem, previewMedia]);

  const filtered = useMemo(() => {
    if (filterKind === 'all') return library;
    return library.filter((i) => i.kind === filterKind);
  }, [library, filterKind]);

  const mediaLightboxModal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {previewMedia && (
              <motion.div
                key="library-media-lightbox"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                onClick={() => setPreviewMedia(null)}
                className="fixed inset-0 z-[130] bg-black/65 backdrop-blur-2xl flex items-center justify-center p-4"
              >
                <div
                  style={{
                    top: 'max(env(safe-area-inset-top, 0px), 1rem)',
                  }}
                  className="fixed right-4 z-10 flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() =>
                      void downloadArtifactToDevice({
                        url: previewMedia.downloadUrl || previewMedia.url,
                        fileName: previewMedia.title,
                        mimeType:
                          previewMedia.mimeType ||
                          (previewMedia.type === 'video' ? 'video/mp4' : 'image/png'),
                        onToast: showToast,
                      })
                    }
                    aria-label="Unduh media"
                    className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-md text-white inline-flex items-center justify-center hover:bg-white/25 m3-transition m3-pressable"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMedia(null)}
                    aria-label={t.closeLabel}
                    className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-md text-white inline-flex items-center justify-center hover:bg-white/25 m3-transition m3-pressable"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {previewMedia.type === 'video' ? (
                  <motion.video
                    initial={reducedMotion ? false : { scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={reducedMotion ? undefined : { scale: 0.95, opacity: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
                    src={previewMedia.url}
                    controls
                    autoPlay
                    playsInline
                    onClick={(e) => e.stopPropagation()}
                    className="max-h-[82vh] max-w-full rounded-2xl object-contain"
                  />
                ) : (
                  <motion.img
                    initial={reducedMotion ? false : { scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={reducedMotion ? undefined : { scale: 0.95, opacity: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
                    src={previewMedia.url}
                    alt={previewMedia.title}
                    onClick={(e) => e.stopPropagation()}
                    className="max-h-[84vh] max-w-full rounded-2xl object-contain"
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  const libraryDeleteModal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {confirmDeleteItem && (
              <motion.div
                key="library-delete-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setConfirmDeleteItem(null);
                }}
                style={{ backgroundColor: 'rgba(6, 10, 18, 0.62)' }}
                className="fixed inset-0 z-[120] backdrop-blur-md flex items-center justify-center p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: 8 }}
                  transition={
                    reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
                  }
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full max-w-md rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-start gap-3">
                    <div
                      style={{
                        backgroundColor: 'var(--md-error-container)',
                        color: 'var(--md-error)',
                      }}
                      className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display font-bold text-base">Hapus file dari Library?</h2>
                      <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                        File berikut akan dihapus permanen dari ruang penyimpanan perangkat Anda.
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      borderColor: 'var(--md-outline-variant)',
                    }}
                    className="rounded-2xl border p-3 flex items-center gap-3"
                  >
                    <div
                      style={{
                        backgroundColor: 'var(--md-primary-container)',
                        color: 'var(--md-on-primary-container)',
                      }}
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    >
                      {confirmDeleteItem.kind === 'image' ? (
                        <ImageIcon className="w-4 h-4" />
                      ) : confirmDeleteItem.kind === 'video' ? (
                        <Film className="w-4 h-4" />
                      ) : confirmDeleteItem.kind === 'code' ? (
                        <FileCode2 className="w-4 h-4" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{confirmDeleteItem.title}</div>
                      <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                        {confirmDeleteItem.sourceSurface} · {confirmDeleteItem.sizeLabel} ·{' '}
                        {confirmDeleteItem.createdAt}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItem(null)}
                      style={{
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[42px] px-4 rounded-xl border text-xs font-medium nawak-row-interactive"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteLibraryItem(confirmDeleteItem.id);
                        setConfirmDeleteItem(null);
                      }}
                      style={{
                        backgroundColor: 'var(--md-error)',
                        color: 'var(--md-on-error)',
                      }}
                      className="min-h-[42px] px-5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.deleteAction}</span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4">
      <div>
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
          Koleksi artifact, dokumen, brief, gambar, video & kode Anda
        </p>
        <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t.navLibrary}
        </h1>
      </div>

      <div data-no-drawer-swipe="true" className="flex gap-1.5 overflow-x-auto pb-1 touch-pan-x no-scrollbar">
        {(['all', 'document', 'brief', 'code', 'image', 'video'] as const).map((k) => {
          const active = filterKind === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setFilterKind(k)}
              style={
                active
                  ? {
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                      borderColor: 'var(--md-primary)',
                    }
                  : {
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface-variant)',
                    }
              }
              className="min-h-[40px] px-3.5 rounded-xl border text-xs font-medium capitalize shrink-0 m3-transition m3-pressable"
            >
              {k === 'all' ? t.allLabel : k}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface-variant)',
          }}
          className="p-8 rounded-2xl border text-center text-sm"
        >
          Belum ada artifact pada kategori ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const mediaPreviewUrl = item.previewUrl ? resolveBffMediaUrl(item.previewUrl) : '';
            const mediaDownloadUrl = item.downloadUrl ? resolveBffMediaUrl(item.downloadUrl) : '';
            const resolvedImgSrc =
              item.kind === 'image' ? mediaPreviewUrl || mediaDownloadUrl : '';
            const resolvedVidSrc =
              item.kind === 'video' ? mediaDownloadUrl || mediaPreviewUrl : '';

            return (
              <div
                key={item.id}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="p-4 rounded-2xl border flex flex-col justify-between gap-3 nawak-card-surface"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div
                      style={{
                        backgroundColor: 'var(--md-primary-container)',
                        color: 'var(--md-on-primary-container)',
                      }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    >
                      {item.kind === 'image' ? (
                        <ImageIcon className="w-5 h-5" />
                      ) : item.kind === 'video' ? (
                        <Film className="w-5 h-5" />
                      ) : item.kind === 'code' ? (
                        <FileCode2 className="w-5 h-5" />
                      ) : (
                        <FileText className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm truncate">{item.title}</div>
                      <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                        {item.sourceSurface} · {item.sizeLabel} · {item.createdAt}
                      </div>
                    </div>
                  </div>

                  {resolvedImgSrc && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewMedia({
                          type: 'image',
                          url: resolvedImgSrc,
                          downloadUrl: mediaDownloadUrl || resolvedImgSrc,
                          title: item.title,
                          mimeType: item.mimeType || 'image/png',
                        })
                      }
                      className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-black/10 block group"
                    >
                      <img
                        src={resolvedImgSrc}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                      <span className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/55 backdrop-blur-md text-white inline-flex items-center justify-center">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  )}

                  {resolvedVidSrc && (
                    <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                      <video
                        src={resolvedVidSrc}
                        poster={mediaPreviewUrl && mediaPreviewUrl !== resolvedVidSrc ? mediaPreviewUrl : undefined}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewMedia({
                            type: 'video',
                            url: resolvedVidSrc,
                            downloadUrl: mediaDownloadUrl || resolvedVidSrc,
                            title: item.title,
                            mimeType: item.mimeType || 'video/mp4',
                          })
                        }
                        aria-label="Perbesar video"
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/55 backdrop-blur-md text-white inline-flex items-center justify-center"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div
                  style={{ borderColor: 'var(--md-divider)' }}
                  className="flex items-center justify-between gap-2 pt-2 border-t flex-wrap"
                >
                  <div className="flex items-center gap-1">
                    {item.projectId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProjectId(item.projectId!);
                          setStudioViewMode('workspace');
                          navigate('studio');
                        }}
                        style={{ color: 'var(--md-primary)' }}
                        className="min-h-[38px] px-2.5 rounded-xl text-xs font-medium nawak-row-interactive inline-flex items-center gap-1.5 m3-transition"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Buka di Studio</span>
                      </button>
                    ) : resolvedImgSrc || resolvedVidSrc ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewMedia({
                            type: resolvedVidSrc ? 'video' : 'image',
                            url: resolvedVidSrc || resolvedImgSrc,
                            downloadUrl: mediaDownloadUrl || resolvedVidSrc || resolvedImgSrc,
                            title: item.title,
                            mimeType: item.mimeType,
                          })
                        }
                        style={{ color: 'var(--md-primary)' }}
                        className="min-h-[38px] px-2.5 rounded-xl text-xs font-medium nawak-row-interactive inline-flex items-center gap-1 m3-transition"
                      >
                        <span>Pratinjau</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewArtifact({
                            id: item.id,
                            title: item.title,
                            kind: item.kind === 'brief' ? 'plan' : (item.kind as 'document' | 'image' | 'code' | 'plan'),
                            summary: `${item.sourceSurface} · ${item.sizeLabel}`,
                            previewContent: item.content,
                            downloadUrl: item.downloadUrl,
                            mimeType: item.mimeType,
                            sizeLabel: item.sizeLabel,
                          })
                        }
                        style={{ color: 'var(--md-primary)' }}
                        className="min-h-[38px] px-2.5 rounded-xl text-xs font-medium nawak-row-interactive inline-flex items-center gap-1 m3-transition"
                      >
                        <span>Buka pratinjau</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {(mediaDownloadUrl || resolvedImgSrc || resolvedVidSrc || item.content) && (
                      <button
                        type="button"
                        onClick={() =>
                          void downloadArtifactToDevice({
                            url: mediaDownloadUrl || resolvedImgSrc || resolvedVidSrc || undefined,
                            contentText: item.content,
                            fileName: item.title,
                            mimeType:
                              item.mimeType ||
                              (item.kind === 'image'
                                ? 'image/png'
                                : item.kind === 'video'
                                  ? 'video/mp4'
                                  : item.kind === 'code'
                                    ? 'text/plain'
                                    : 'text/markdown'),
                            onToast: showToast,
                          })
                        }
                        aria-label={`Unduh ${item.title}`}
                        style={{ color: 'var(--md-primary)' }}
                        className="min-h-[38px] px-2.5 rounded-xl text-xs font-medium nawak-row-interactive inline-flex items-center gap-1 m3-transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItem(item)}
                      aria-label={`Hapus ${item.title}`}
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="min-h-[38px] min-w-[38px] rounded-xl hover:bg-[var(--md-error-container)] hover:text-[var(--md-error)] inline-flex items-center justify-center m3-transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {libraryDeleteModal}
      {mediaLightboxModal}
    </div>
  );
};
