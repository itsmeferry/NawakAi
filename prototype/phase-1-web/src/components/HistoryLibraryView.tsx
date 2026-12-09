import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  FileCode2,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { LibraryItem } from '../types/nawakai';

export const HistoryView: React.FC = () => {
  const { conversations, setActiveConversationId, navigate, deleteConversation } = useApp();
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Penyimpanan demo lokal browser · Tidak tersinkron ke cloud
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">History</h1>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari riwayat percakapan..."
          className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center text-sm text-slate-500">
          Riwayat obrolan kosong atau tidak ditemukan.
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
          {filtered.map((conv) => (
            <div
              key={conv.id}
              className="p-4 flex items-center justify-between gap-4"
            >
              <button
                type="button"
                onClick={() => {
                  setActiveConversationId(conv.id);
                  navigate('ngobrol');
                }}
                className="flex-1 text-left min-w-0 flex items-start gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{conv.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {conv.originSurface} · {conv.messages.length} pesan · {conv.updatedAt}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(conv.id)}
                  aria-label={`Hapus ${conv.title}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 inline-flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-5 space-y-4">
            <h2 className="font-display font-bold text-base">Hapus percakapan ini?</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tindakan ini menghapus riwayat demo dari penyimpanan lokal browser.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteConversation(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-medium"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const LibraryView: React.FC = () => {
  const { library, deleteLibraryItem, setPreviewArtifact } = useApp();
  const [filterKind, setFilterKind] = useState<'all' | LibraryItem['kind']>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filterKind === 'all') return library;
    return library.filter((i) => i.kind === filterKind);
  }, [library, filterKind]);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Artifact & file demo lokal · Tidak tersinkron ke cloud
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Library & Files
        </h1>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(['all', 'document', 'brief', 'code', 'image'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilterKind(k)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium capitalize ${
              filterKind === k
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
            }`}
          >
            {k === 'all' ? 'Semua' : k}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center text-sm text-slate-500">
          Belum ada artifact pada kategori ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-blue-600 dark:text-blue-400">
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
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.sourceSurface} · {item.sizeLabel} · {item.createdAt}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5">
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
                  className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 inline-flex items-center gap-1"
                >
                  <span>Buka pratinjau</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(item.id)}
                  aria-label={`Hapus ${item.title}`}
                  className="min-h-[38px] min-w-[38px] rounded-xl text-slate-400 hover:text-rose-600 inline-flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-5 space-y-4">
            <h2 className="font-display font-bold text-base">Hapus file dari Library?</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              File demo lokal ini akan dihapus dari browser Anda.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteLibraryItem(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-medium"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
