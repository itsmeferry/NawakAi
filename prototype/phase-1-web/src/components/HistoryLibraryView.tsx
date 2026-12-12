import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  FileCode2,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Search,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import type { LibraryItem } from '../types/nawakai';

export const HistoryView: React.FC = () => {
  const { conversations, setActiveConversationId, navigate, deleteConversation, reducedMotion } = useApp();
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmDeleteId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDeleteId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.previewText.toLowerCase().includes(q)
    );
  }, [conversations, query]);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4">
      <div>
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
          Penyimpanan demo lokal browser · Tidak tersinkron ke cloud
        </p>
        <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
          History
        </h1>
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
          placeholder="Cari riwayat percakapan..."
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
          {filtered.map((conv) => (
            <div key={conv.id} className="p-4 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setActiveConversationId(conv.id);
                  navigate('ngobrol');
                }}
                className="flex-1 text-left min-w-0 flex items-start gap-3 m3-pressable"
              >
                <div
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                >
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{conv.title}</div>
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs truncate mt-0.5"
                  >
                    {conv.originSurface} · {conv.messages.length} pesan · {conv.updatedAt}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(conv.id)}
                  aria-label={`Hapus ${conv.title}`}
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[var(--md-error-container)] hover:text-[var(--md-error)] inline-flex items-center justify-center m3-transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {confirmDeleteId && (
          <motion.div
            key="history-delete-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmDeleteId(null);
            }}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full max-w-sm rounded-2xl border p-5 space-y-4 shadow-2xl"
            >
              <h2 className="font-display font-bold text-base">Hapus percakapan ini?</h2>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Tindakan ini menghapus riwayat demo dari penyimpanan lokal browser.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[40px] px-4 rounded-xl border text-xs font-medium hover:bg-[var(--md-selected)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteConversation(confirmDeleteId);
                    setConfirmDeleteId(null);
                  }}
                  style={{
                    backgroundColor: 'var(--md-error)',
                    color: 'var(--md-on-error)',
                  }}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-medium"
                >
                  Hapus
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const LibraryView: React.FC = () => {
  const { library, deleteLibraryItem, setPreviewArtifact, reducedMotion } = useApp();
  const [filterKind, setFilterKind] = useState<'all' | LibraryItem['kind']>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmDeleteId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDeleteId]);

  const filtered = useMemo(() => {
    if (filterKind === 'all') return library;
    return library.filter((i) => i.kind === filterKind);
  }, [library, filterKind]);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4">
      <div>
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
          Artifact & file demo lokal · Tidak tersinkron ke cloud
        </p>
        <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Library & Files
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
              {k === 'all' ? 'Semua' : k}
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
                  className="min-h-[38px] px-3 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] inline-flex items-center gap-1 m3-transition"
                >
                  <span>Buka pratinjau</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(item.id)}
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

      <AnimatePresence>
        {confirmDeleteId && (
          <motion.div
            key="library-delete-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmDeleteId(null);
            }}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full max-w-sm rounded-2xl border p-5 space-y-4 shadow-2xl"
            >
              <h2 className="font-display font-bold text-base">Hapus file dari Library?</h2>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                File demo lokal ini akan dihapus dari browser Anda.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[40px] px-4 rounded-xl border text-xs font-medium hover:bg-[var(--md-selected)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteLibraryItem(confirmDeleteId);
                    setConfirmDeleteId(null);
                  }}
                  style={{
                    backgroundColor: 'var(--md-error)',
                    color: 'var(--md-on-error)',
                  }}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-medium"
                >
                  Hapus
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
