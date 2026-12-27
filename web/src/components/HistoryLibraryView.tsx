import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Pin,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import { resolveBffMediaUrl } from '../services/bffClient';
import type { Conversation, LibraryItem, StudioProject } from '../types/nawakai';
import { downloadArtifactToDevice } from '../utils/downloadArtifact';
import {
  filterHistoryConversations,
  filterHistoryStudioProjects,
  type HistoryTabMode,
} from '../utils/historyFilter';
import { COPY } from '../utils/i18n';

type DeleteModalTarget =
  | { kind: 'obrolan'; mode: 'single'; item: Conversation }
  | { kind: 'obrolan'; mode: 'batch'; items: Conversation[] }
  | { kind: 'studio'; mode: 'single'; item: StudioProject }
  | { kind: 'studio'; mode: 'batch'; items: StudioProject[] }
  | null;

export const HistoryView: React.FC = () => {
  const {
    conversations,
    projects,
    setActiveConversationId,
    setActiveProjectId,
    setStudioViewMode,
    navigate,
    deleteConversation,
    deleteConversations,
    deleteStudioProject,
    deleteStudioProjects,
    activeLanguage,
    reducedMotion,
  } = useApp();

  const t = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';
  const [activeTab, setActiveTab] = useState<HistoryTabMode>('obrolan');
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

  const filteredConversations = useMemo(
    () => filterHistoryConversations(conversations, query),
    [conversations, query]
  );

  const filteredProjects = useMemo(
    () => filterHistoryStudioProjects(projects, query),
    [projects, query]
  );

  const activeItemsCount =
    activeTab === 'obrolan' ? filteredConversations.length : filteredProjects.length;
  const totalTabItemsCount =
    activeTab === 'obrolan'
      ? conversations.filter((c) => !c.archived).length
      : projects.filter((p) => !p.archived).length;

  // Reset multi-select when switching tabs so selections never cross-delete
  const handleSwitchTab = (next: HistoryTabMode) => {
    if (next === activeTab) return;
    setActiveTab(next);
    setSelectMode(false);
    setSelectedIds([]);
  };

  // Keep selectedIds valid against current tab items
  useEffect(() => {
    const existingSet = new Set(
      activeTab === 'obrolan'
        ? conversations.map((c) => c.id)
        : projects.map((p) => p.id)
    );
    setSelectedIds((prev) => {
      const next = prev.filter((id) => existingSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [activeTab, conversations, projects]);

  const currentFilteredIds = useMemo(
    () =>
      activeTab === 'obrolan'
        ? filteredConversations.map((c) => c.id)
        : filteredProjects.map((p) => p.id),
    [activeTab, filteredConversations, filteredProjects]
  );

  const allFilteredSelected =
    currentFilteredIds.length > 0 && currentFilteredIds.every((id) => selectedIds.includes(id));

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(currentFilteredIds);
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...currentFilteredIds]);
      setSelectedIds(Array.from(merged));
    }
  };

  const selectedConversations = useMemo(
    () => conversations.filter((c) => selectedIds.includes(c.id)),
    [conversations, selectedIds]
  );

  const selectedProjects = useMemo(
    () => projects.filter((p) => selectedIds.includes(p.id)),
    [projects, selectedIds]
  );

  const selectedCount =
    activeTab === 'obrolan' ? selectedConversations.length : selectedProjects.length;

  const historyDeleteModal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {deleteTarget && (
              <motion.div
                key="history-delete-modal"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setDeleteTarget(null);
                }}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[120] backdrop-blur-md flex items-center justify-center p-4"
              >
                <motion.div
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="history-delete-title"
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full max-w-md rounded-[28px] border p-5 sm:p-6 shadow-2xl space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        style={{
                          backgroundColor: 'var(--md-error-container)',
                          color: 'var(--md-error)',
                        }}
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 id="history-delete-title" className="font-display font-bold text-lg leading-tight">
                          {deleteTarget.mode === 'batch'
                            ? deleteTarget.kind === 'studio'
                              ? isEn
                                ? `Delete ${deleteTarget.items.length} Studio projects?`
                                : `Hapus ${deleteTarget.items.length} proyek Studio?`
                              : isEn ? `Delete ${deleteTarget.items.length} chats?` : `Hapus ${deleteTarget.items.length} obrolan?`
                            : deleteTarget.kind === 'studio'
                              ? isEn
                                ? 'Delete Studio project?'
                                : 'Hapus proyek Studio?'
                              : t.deleteConfirmTitle}
                        </h2>
                        <p
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="text-xs mt-0.5 leading-relaxed"
                        >
                          {deleteTarget.mode === 'batch'
                            ? deleteTarget.kind === 'studio'
                              ? isEn
                                ? 'Selected Studio sessions and files will be permanently removed.'
                                : 'Seluruh sesi dan berkas proyek Studio terpilih akan dihapus permanen.'
                              : isEn ? 'Selected conversations and their messages will be permanently removed.' : 'Seluruh percakapan terpilih dan pesannya akan dihapus permanen.'
                            : deleteTarget.kind === 'studio'
                              ? isEn
                                ? 'This Studio project and its workspace messages will be deleted.'
                                : 'Proyek Studio ini beserta riwayat ruang kerjanya akan dihapus.'
                              : isEn ? 'This conversation and its messages will be permanently removed.' : 'Percakapan ini beserta pesannya akan dihapus permanen.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(null)}
                      aria-label={t.closeLabel}
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {deleteTarget.mode === 'single' ? (
                    <div
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                      }}
                      className="rounded-2xl border p-3.5 space-y-1"
                    >
                      <div className="font-semibold text-sm truncate">
                        {deleteTarget.kind === 'studio'
                          ? deleteTarget.item.name
                          : deleteTarget.item.title}
                      </div>
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="text-xs truncate"
                      >
                        {deleteTarget.kind === 'studio'
                          ? `${deleteTarget.item.template} · ${deleteTarget.item.files.length} berkas · ${deleteTarget.item.updatedAt}`
                          : `${deleteTarget.item.originSurface} · ${deleteTarget.item.messages.length} pesan · ${deleteTarget.item.updatedAt}`}
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                      }}
                      className="rounded-2xl border p-3 max-h-56 overflow-y-auto space-y-2"
                    >
                      {deleteTarget.items.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            backgroundColor: 'var(--md-surface-container-low)',
                            borderColor: 'var(--md-outline-variant)',
                          }}
                          className="rounded-xl border px-3 py-2 flex items-center gap-2.5"
                        >
                          <div
                            style={{
                              backgroundColor: 'var(--md-primary-container)',
                              color: 'var(--md-on-primary-container)',
                            }}
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          >
                            {deleteTarget.kind === 'studio' ? (
                              <Layers className="w-3.5 h-3.5" />
                            ) : (item as Conversation).originSurface === 'Voice' ? (
                              <Mic className="w-3.5 h-3.5" />
                            ) : (
                              <MessageSquare className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">
                              {deleteTarget.kind === 'studio'
                                ? (item as StudioProject).name
                                : (item as Conversation).title}
                            </div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-[11px] truncate"
                            >
                              {deleteTarget.kind === 'studio'
                                ? `${(item as StudioProject).template} · ${(item as StudioProject).files.length} berkas · ${item.updatedAt}`
                                : `${(item as Conversation).originSurface} · ${(item as Conversation).messages.length} pesan · ${item.updatedAt}`}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(null)}
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[42px] px-4 rounded-xl border text-xs font-semibold nawak-row-interactive m3-transition"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (deleteTarget.mode === 'single') {
                          if (deleteTarget.kind === 'studio') {
                            deleteStudioProject(deleteTarget.item.id);
                          } else {
                            deleteConversation(deleteTarget.item.id);
                          }
                          setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.item.id));
                        } else {
                          const ids = deleteTarget.items.map((item) => item.id);
                          if (deleteTarget.kind === 'studio') {
                            deleteStudioProjects(ids);
                          } else {
                            deleteConversations(ids);
                          }
                          setSelectedIds([]);
                          setSelectMode(false);
                        }
                        setDeleteTarget(null);
                      }}
                      style={{
                        backgroundColor: 'var(--md-error)',
                        color: 'var(--md-on-error)',
                      }}
                      className="min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 m3-transition m3-pressable hover:opacity-95"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {deleteTarget.mode === 'batch'
                          ? isEn ? `Delete ${deleteTarget.items.length}` : `Hapus ${deleteTarget.items.length}`
                          : isEn ? 'Delete' : 'Hapus'}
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
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 nawak-footer-pad space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
            {t.historySubtitle}
          </p>
          <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {t.navHistory}
          </h1>
        </div>
      </div>

      {/* Segmented Pill Obrolan | Studio + Tombol Pilih */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Filter riwayat"
          className="nawak-subpage-header-pill relative inline-flex items-center p-1 rounded-full shrink-0"
        >
          {(
            [
              { id: 'obrolan', label: isEn ? 'Chats' : 'Obrolan' },
              { id: 'studio', label: 'Studio' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSwitchTab(tab.id)}
                className={`relative z-10 min-h-[36px] px-4 rounded-full text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap touch-manipulation ${
                  active ? '' : 'opacity-70 hover:opacity-100'
                }`}
                style={{
                  color: active ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="history-tab-pill"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 480, damping: 34 }
                    }
                    style={{
                      backgroundColor: 'var(--md-surface-container-highest)',
                    }}
                    className="absolute inset-0 rounded-full -z-10"
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>

        {totalTabItemsCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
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
                  className="min-h-[40px] px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive m3-transition"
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
                  disabled={selectedCount === 0}
                  onClick={() => {
                    if (selectedCount === 0) return;
                    if (activeTab === 'studio') {
                      setDeleteTarget({ kind: 'studio', mode: 'batch', items: selectedProjects });
                    } else {
                      setDeleteTarget({
                        kind: 'obrolan',
                        mode: 'batch',
                        items: selectedConversations,
                      });
                    }
                  }}
                  style={{
                    backgroundColor:
                      selectedCount > 0 ? 'var(--md-error)' : 'var(--md-surface-container)',
                    color:
                      selectedCount > 0 ? 'var(--md-on-error)' : 'var(--md-on-surface-variant)',
                  }}
                  className="min-h-[40px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 m3-transition m3-pressable"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {t.deleteSelected}
                    {selectedCount > 0 ? ` (${selectedCount})` : ''}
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
                  className="min-h-[40px] px-3.5 rounded-full border text-xs font-medium nawak-row-interactive m3-transition"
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
                className="min-h-[40px] px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive m3-transition m3-pressable"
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
          placeholder={
            activeTab === 'studio'
              ? isEn
                ? 'Search Studio sessions...'
                : 'Cari riwayat Studio...'
              : t.searchChats
          }
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl border text-sm focus:outline-none"
        />
      </div>

      {activeItemsCount === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface-variant)',
          }}
          className="p-8 rounded-2xl border text-center text-sm"
        >
          {activeTab === 'studio'
            ? isEn
              ? 'No Studio sessions found.'
              : 'Riwayat Studio kosong atau tidak ditemukan.'
            : isEn
              ? 'No chat history found.'
              : 'Riwayat obrolan kosong atau tidak ditemukan.'}
        </div>
      ) : activeTab === 'obrolan' ? (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="rounded-2xl border divide-y divide-[var(--md-divider)] nawak-card-surface"
        >
          {filteredConversations.map((conv) => {
            const isChecked = selectedIds.includes(conv.id);
            return (
              <div
                key={conv.id}
                style={
                  selectMode && isChecked
                    ? { backgroundColor: 'rgba(var(--md-primary-container-rgb), 0.35)' }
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
                    <div className="font-medium text-sm truncate flex items-center gap-1.5">
                      {conv.pinned && (
                        <Pin
                          style={{ color: 'var(--md-primary)' }}
                          className="w-[14px] h-[14px] shrink-0"
                          strokeWidth={2}
                        />
                      )}
                      <span className="truncate">{conv.title}</span>
                    </div>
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
                      onClick={() => setDeleteTarget({ kind: 'obrolan', mode: 'single', item: conv })}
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
      ) : (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="rounded-2xl border divide-y divide-[var(--md-divider)] nawak-card-surface"
        >
          {filteredProjects.map((proj) => {
            const isChecked = selectedIds.includes(proj.id);
            return (
              <div
                key={proj.id}
                style={
                  selectMode && isChecked
                    ? { backgroundColor: 'rgba(var(--md-primary-container-rgb), 0.35)' }
                    : undefined
                }
                className="p-4 flex items-center justify-between gap-3 m3-transition"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (selectMode) {
                      toggleSelectId(proj.id);
                      return;
                    }
                    setActiveProjectId(proj.id);
                    navigate('studio');
                    setStudioViewMode('workspace');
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
                    <Layers className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm truncate flex items-center gap-1.5">
                      {proj.pinned && (
                        <Pin
                          style={{ color: 'var(--md-primary)' }}
                          className="w-[14px] h-[14px] shrink-0"
                          strokeWidth={2}
                        />
                      )}
                      <span className="truncate">{proj.name}</span>
                    </div>
                    <div
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs truncate mt-0.5"
                    >
                      {proj.template} · {proj.files.length} berkas · {proj.updatedAt}
                    </div>
                  </div>
                </button>

                {!selectMode && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'studio', mode: 'single', item: proj })}
                      aria-label={`Hapus ${proj.name}`}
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
    activeLanguage,
    reducedMotion,
  } = useApp();
  const [inlineStatus, setInlineStatus] = useState<string | null>(null);
  const inlineStatusTimerRef = useRef<number | null>(null);
  const flashInlineStatus = useCallback((msg: string) => {
    setInlineStatus(msg);
    if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    inlineStatusTimerRef.current = window.setTimeout(() => setInlineStatus(null), 2400);
  }, []);
  useEffect(() => {
    return () => {
      if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    };
  }, []);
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
                        onToast: flashInlineStatus,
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
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 nawak-footer-pad space-y-4">
      {inlineStatus &&
        typeof document !== 'undefined' &&
        createPortal(
          <div role="status" className="nawak-toast-pill">
            {inlineStatus}
          </div>,
          document.body
        )}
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
                      <span className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/75 text-white inline-flex items-center justify-center">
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
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/75 text-white inline-flex items-center justify-center"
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
                            onToast: flashInlineStatus,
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
