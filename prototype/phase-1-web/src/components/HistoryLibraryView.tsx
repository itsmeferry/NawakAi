import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  CheckSquare,
  FileCode2,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import type { Conversation, LibraryItem } from '../types/nawakai';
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
    activeLanguage,
    reducedMotion,
  } = useApp();
  const t = COPY[activeLanguage];
  const [filterKind, setFilterKind] = useState<'all' | LibraryItem['kind']>('all');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<LibraryItem | null>(null);

  useEffect(() => {
    if (!confirmDeleteItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmDeleteItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDeleteItem]);

  const filtered = useMemo(() => {
    if (filterKind === 'all') return library;
    return library.filter((i) => i.kind === filterKind);
  }, [library, filterKind]);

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
          Koleksi artifact, dokumen, brief, & kode Anda
        </p>
        <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t.navLibrary}
        </h1>
      </div>

      <div data-no-drawer-swipe="true" className="flex gap-1.5 overflow-x-auto pb-1 touch-pan-x">
        {(['all', 'document', 'brief', 'code', 'image'] as const).map((k) => {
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
              className="min-h-[40px] px-3.5 rounded-xl border text-xs font-medium capitalize m3-transition m3-pressable"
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
          {filtered.map((item) => (
            <div
              key={item.id}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="p-4 rounded-2xl border flex flex-col justify-between gap-4 nawak-card-surface"
            >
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
                  ) : item.kind === 'code' ? (
                    <FileCode2 className="w-5 h-5" />
                  ) : (
                    <FileText className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">{item.title}</div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                    {item.sourceSurface} · {item.sizeLabel} · {item.createdAt}
                  </div>
                </div>
              </div>

              <div
                style={{ borderColor: 'var(--md-divider)' }}
                className="flex items-center justify-between pt-2 border-t"
              >
                <button
                  type="button"
                  onClick={() =>
                    setPreviewArtifact({
                      id: item.id,
                      title: item.title,
                      kind: item.kind === 'brief' ? 'plan' : item.kind,
                      summary: `${item.sourceSurface} · ${item.sizeLabel}`,
                      previewContent: item.content,
                    })
                  }
                  style={{ color: 'var(--md-primary)' }}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-medium nawak-row-interactive inline-flex items-center gap-1 m3-transition"
                >
                  <span>Buka pratinjau</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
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
          ))}
        </div>
      )}

      {libraryDeleteModal}
    </div>
  );
};
