import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  FolderSearch,
  Image as ImageIcon,
  Layers,
  MoreHorizontal,
  Paperclip,
  PenLine,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SAMPLE_ATTACHMENTS } from '../data/demoData';
import { routeIntent } from '../services/intentRouter';
import { useApp } from '../state/AppContext';
import type { AttachmentItem } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { MascotAvatar } from './MascotAvatar';

export const NgobrolView: React.FC = () => {
  const {
    onboarding,
    activeLanguage,
    conversations,
    activeConversationId,
    setActiveConversationId,
    createNewChat,
    sendMessageToConversation,
    retryLastMessage,
    regenerateAssistantMessage,
    setMessageFeedback,
    draftComposerText,
    setDraftComposerText,
    isGeneratingReply,
    setPreviewArtifact,
    createRoutedTask,
    library,
    navigate,
    showToast,
  } = useApp();

  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachSubPanel, setAttachSubPanel] = useState<'none' | 'samples' | 'library'>('none');
  const [simulateNextError, setSimulateNextError] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [openHeaderMenu, setOpenHeaderMenu] = useState(false);
  const [openMoreMsgId, setOpenMoreMsgId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const t = COPY[activeLanguage];

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0] ?? null;

  const hasMessages = Boolean(activeConv && activeConv.messages.length > 0);
  const greetingName = onboarding.nickname || 'Nawak';

  useEffect(() => {
    if (draftComposerText) {
      setInputText(draftComposerText);
      setDraftComposerText('');
    }
  }, [draftComposerText, setDraftComposerText]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, isGeneratingReply]);

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text || isGeneratingReply) return;
    let targetConvId = activeConv?.id;
    if (!targetConvId) {
      targetConvId = createNewChat();
    }
    sendMessageToConversation(targetConvId, text, attachments, simulateNextError);
    setInputText('');
    setAttachments([]);
    setAttachMenuOpen(false);
    setAttachSubPanel('none');
    setSimulateNextError(false);
  };

  const handleLocalFilePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    forcedType?: AttachmentItem['type']
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const type: AttachmentItem['type'] =
      forcedType ??
      (ext === 'pdf'
        ? 'pdf'
        : ['png', 'jpg', 'jpeg', 'webp'].includes(ext)
          ? 'image'
          : ['kt', 'ts', 'tsx', 'js', 'json'].includes(ext)
            ? 'code'
            : 'doc');

    const item: AttachmentItem = {
      id: `local-${Date.now()}`,
      name: file.name,
      type,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      previewSummary: `File lokal dipilih di perangkat (${file.type || 'dokumen'}).`,
    };
    setAttachments((prev) => [...prev, item]);
    setAttachMenuOpen(false);
    setAttachSubPanel('none');
    e.target.value = '';
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    showToast('Teks disalin ke clipboard.');
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleReadAloud = (msgId: string) => {
    if (speakingMsgId === msgId) {
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msgId);
    showToast('Simulasi baca suara (Phase 1 preview).');
    window.setTimeout(() => {
      setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
    }, 3000);
  };

  const handleEscalateToStudio = (promptText: string) => {
    const routing = routeIntent({
      text: promptText,
      originSurface: 'Ngobrol',
      forcedMode: 'STUDIO',
    });
    createRoutedTask({
      prompt: promptText,
      originSurface: 'Ngobrol',
      routing,
    });
    setOpenMoreMsgId(null);
    navigate('studio');
    showToast('Konteks percakapan diteruskan ke NawakStudio.');
  };

  const starterChips = [
    'Buat cerita pengantar tidur',
    'Ringkasan pekerjaan bulan ini',
    'Rencana bisnis kopi lokal',
    'Caption Instagram peluncuran',
    'Tips produktivitas harian',
  ];

  const popularTopics = [
    {
      title: 'Penulisan & Ide',
      description: 'Susun caption, artikel singkat, dan variasi gaya bahasa.',
      prompt: 'Buatkan 3 variasi caption Instagram yang hangat untuk kedai kopi lokal.',
      iconBg: 'bg-blue-600 text-white',
      icon: <PenLine className="w-4 h-4" />,
    },
    {
      title: 'Dokumen & Kreativitas',
      description: 'Ringkas PDF panjang atau rancang konsep visual poster.',
      prompt: 'Ringkas dokumen brief Q4 menjadi 4 poin keputusan utama.',
      iconBg: 'bg-amber-400 text-slate-950',
      icon: <Sparkles className="w-4 h-4" />,
    },
  ];

  return (
    <div className="relative flex-1 flex flex-col min-h-screen w-full overflow-hidden bg-gradient-to-b from-[#FDF2F8] via-[#FFF9F2] to-[#F8F9FC] dark:from-[#12101B] dark:via-[#0E1119] dark:to-[#0B0E14]">
      {/* Clean In-Chat Top Header (Gambar 1 & Gambar 2) */}
      <header className="sticky top-0 z-30 px-4 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('home')}
          aria-label="Kembali ke Beranda"
          className="w-11 h-11 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md border border-slate-200/70 dark:border-white/10 inline-flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Center session indicator shown cleanly once chat has messages (Gambar 2) */}
        {hasMessages ? (
          <button
            type="button"
            onClick={() => setOpenHeaderMenu((o) => !o)}
            className="min-h-[38px] px-4 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md border border-slate-200/70 dark:border-white/10 text-xs font-medium text-fuchsia-600 dark:text-violet-300 shadow-sm inline-flex items-center gap-1.5 truncate max-w-[55%]"
          >
            <span className="truncate">{activeConv?.title || 'NawakNgobrol'}</span>
          </button>
        ) : (
          <div />
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenHeaderMenu((o) => !o)}
            aria-label="Opsi percakapan"
            className="w-11 h-11 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md border border-slate-200/70 dark:border-white/10 inline-flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {openHeaderMenu && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-xl p-2 space-y-1 z-40">
              <button
                type="button"
                onClick={() => {
                  createNewChat();
                  setOpenHeaderMenu(false);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2"
              >
                <Plus className="w-4 h-4 text-blue-600" />
                Obrolan baru
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimulateNextError((v) => !v);
                  setOpenHeaderMenu(false);
                  showToast(
                    !simulateNextError
                      ? 'Simulasi error diaktifkan untuk pesan berikutnya.'
                      : 'Simulasi error dimatikan.'
                  );
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-between"
              >
                <span>Uji Error & Retry</span>
                <span className="text-[11px] text-slate-400">
                  {simulateNextError ? 'ON' : 'OFF'}
                </span>
              </button>
              <div className="pt-1 border-t border-slate-100 dark:border-white/10">
                <div className="px-3 py-1 text-[11px] text-slate-400">Pindah percakapan</div>
                <div className="max-h-40 overflow-y-auto space-y-0.5">
                  {conversations.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setActiveConversationId(c.id);
                        setOpenHeaderMenu(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs truncate ${
                        activeConv?.id === c.id
                          ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-medium'
                          : 'hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Scrollable Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-28">
        {!hasMessages ? (
          /* GAMBAR 1: Clean Empty In-Chat Welcome */
          <div className="max-w-xl mx-auto pt-4 sm:pt-10 space-y-7">
            <div className="text-center space-y-2.5">
              <div className="flex justify-center pb-1">
                <MascotAvatar themeId={onboarding.mascotThemeId} size={48} />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
                Halo, {greetingName}
                <br />
                Ada yang bisa dibantu?
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                NawakNgobrol · {t.previewTag}
              </p>
            </div>

            {/* Rounded Prompt Suggestion Chips */}
            <div className="flex flex-wrap justify-center gap-2">
              {starterChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleSend(chip)}
                  className="min-h-[40px] px-4 py-2 rounded-full bg-white/90 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 border border-slate-200/70 dark:border-white/10 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 shadow-xs transition-all active:scale-[0.98]"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Popular Topics Section (Gambar 1) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Topik populer
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('skills')}
                  className="text-xs font-medium text-fuchsia-600 dark:text-violet-300 hover:underline min-h-[36px] px-2"
                >
                  Lihat semua
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {popularTopics.map((topic) => (
                  <button
                    key={topic.title}
                    type="button"
                    onClick={() => handleSend(topic.prompt)}
                    className="text-left p-4 rounded-3xl bg-white/90 dark:bg-[#161A26] border border-slate-200/70 dark:border-white/10 hover:border-blue-400 dark:hover:border-blue-500/50 shadow-xs transition-all active:scale-[0.98] space-y-3"
                  >
                    <span
                      className={`w-9 h-9 rounded-full inline-flex items-center justify-center ${topic.iconBg}`}
                    >
                      {topic.icon}
                    </span>
                    <div className="space-y-1">
                      <div className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                        {topic.title}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {topic.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* GAMBAR 2: Active Chat Stream */
          <div className="max-w-2xl mx-auto pt-3 space-y-5">
            {activeConv!.messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex flex-col items-end gap-2">
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-2">
                      {msg.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="p-2.5 rounded-2xl bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center gap-2.5 max-w-[230px]"
                        >
                          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                            {att.type === 'image' ? (
                              <ImageIcon className="w-4 h-4" />
                            ) : (
                              <Paperclip className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0 text-left">
                            <div className="text-xs font-medium truncate">{att.name}</div>
                            <div className="text-[11px] text-slate-400">{att.sizeLabel}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="max-w-[84%] sm:max-w-[75%] px-4 py-3 rounded-3xl rounded-br-md bg-blue-600 text-white text-sm sm:text-[15px] leading-relaxed shadow-sm">
                    {msg.content}
                  </div>
                </div>
              ) : (
                /* Assistant Message: Clean free-flowing / minimal surface with bottom action bar matching Gambar 2 */
                <div key={msg.id} className="space-y-3">
                  {msg.isError ? (
                    <div className="p-4 rounded-3xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 space-y-3">
                      <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 text-sm font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>Gagal memuat balasan preview</span>
                      </div>
                      <p className="text-sm text-rose-700/90 dark:text-rose-300/90">{msg.content}</p>
                      <button
                        type="button"
                        onClick={() => retryLastMessage(activeConv!.id)}
                        className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Coba lagi
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-3xl bg-white/90 dark:bg-[#161A26]/95 border border-slate-200/70 dark:border-white/10 p-4 sm:p-5 space-y-3.5 shadow-xs">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <MascotAvatar themeId={onboarding.mascotThemeId} size={22} />
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          NawakAi
                        </span>
                        <span>· Preview lokal · {msg.createdAt}</span>
                      </div>

                      <div className="text-sm sm:text-[15px] text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                        {msg.content}
                      </div>

                      {msg.imagePreviewLabel && (
                        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 p-4 flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            {msg.imagePreviewLabel}
                          </div>
                        </div>
                      )}

                      {msg.codeBlock && (
                        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-950 text-slate-100">
                          <div className="px-3.5 py-2 bg-slate-900 border-b border-white/10 flex items-center justify-between text-xs text-slate-400">
                            <span className="font-mono">{msg.codeBlock.language}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(`${msg.id}-code`, msg.codeBlock!.code)}
                              className="inline-flex items-center gap-1 hover:text-white"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Salin kode
                            </button>
                          </div>
                          <pre className="p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
                            <code>{msg.codeBlock.code}</code>
                          </pre>
                        </div>
                      )}

                      {msg.artifact && (
                        <button
                          type="button"
                          onClick={() => setPreviewArtifact(msg.artifact!)}
                          className="w-full text-left p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200/80 dark:border-white/10 hover:border-blue-400 transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold truncate">
                                {msg.artifact.title}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {msg.artifact.summary}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      )}

                      {/* Action Row (Gambar 2 style: Copy, Like, Dislike, Read Aloud left; Regenerate + More right) */}
                      <div className="relative pt-2.5 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            aria-label="Salin balasan"
                            className="w-9 h-9 rounded-full bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/80 dark:hover:bg-white/10 inline-flex items-center justify-center text-slate-600 dark:text-slate-300"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setMessageFeedback(
                                activeConv!.id,
                                msg.id,
                                msg.feedback === 'like' ? null : 'like'
                              )
                            }
                            aria-label="Suka balasan ini"
                            className={`w-9 h-9 rounded-full bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/80 dark:hover:bg-white/10 inline-flex items-center justify-center ${
                              msg.feedback === 'like'
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <ThumbsUp className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setMessageFeedback(
                                activeConv!.id,
                                msg.id,
                                msg.feedback === 'dislike' ? null : 'dislike'
                              )
                            }
                            aria-label="Kurang sesuai"
                            className={`w-9 h-9 rounded-full bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/80 dark:hover:bg-white/10 inline-flex items-center justify-center ${
                              msg.feedback === 'dislike'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <ThumbsDown className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleReadAloud(msg.id)}
                            aria-label="Bacakan balasan"
                            className={`w-9 h-9 rounded-full bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/80 dark:hover:bg-white/10 inline-flex items-center justify-center ${
                              speakingMsgId === msg.id
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setOpenMoreMsgId(openMoreMsgId === msg.id ? null : msg.id)}
                            aria-label="Opsi lanjutan balasan"
                            className="w-9 h-9 rounded-full bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/80 dark:hover:bg-white/10 inline-flex items-center justify-center text-slate-600 dark:text-slate-300"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => regenerateAssistantMessage(activeConv!.id, msg.id)}
                            aria-label="Buat ulang respons"
                            className="w-9 h-9 rounded-full bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/80 dark:hover:bg-white/10 inline-flex items-center justify-center text-slate-600 dark:text-slate-300"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        </div>

                        {openMoreMsgId === msg.id && (
                          <div className="absolute right-0 bottom-11 z-20 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-xl p-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleEscalateToStudio(
                                  activeConv!.messages.find((m) => m.role === 'user')?.content ||
                                    activeConv!.title
                                )
                              }
                              className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2"
                            >
                              <Layers className="w-4 h-4 text-violet-600" />
                              Lanjutkan di NawakStudio
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            )}

            {isGeneratingReply && (
              <div className="rounded-3xl bg-white/80 dark:bg-[#161A26]/80 border border-slate-200/70 dark:border-white/10 p-5 space-y-2.5 animate-pulse">
                <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3.5 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3.5 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* GAMBAR 3: Material 3 Expressive Floating Attachment Menu Backdrop */}
      <AnimatePresence>
        {attachMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => {
              setAttachMenuOpen(false);
              setAttachSubPanel('none');
            }}
            className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      {/* Bottom Sticky Chatbox (Gambar 1 & 2 Detached '+' Circle + Pill Input, NO Bottom Navbar) */}
      <div className="sticky bottom-0 z-40 px-4 sm:px-6 pb-4 pt-2 pb-safe">
        <div className="max-w-2xl mx-auto relative">
          {/* Sub-panel for Sample Files or Saved Library */}
          <AnimatePresence>
            {attachMenuOpen && attachSubPanel !== 'none' && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                className="mb-3 p-4 rounded-3xl bg-white dark:bg-[#191D2B] border border-slate-200 dark:border-white/10 shadow-xl space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    {attachSubPanel === 'samples'
                      ? 'Pilih file sampel demo'
                      : 'Pilih dari Library lokal'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachSubPanel('none')}
                    className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    Kembali
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {attachSubPanel === 'samples'
                    ? SAMPLE_ATTACHMENTS.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => {
                            if (!attachments.some((a) => a.id === att.id)) {
                              setAttachments((prev) => [...prev, att]);
                            }
                            setAttachMenuOpen(false);
                            setAttachSubPanel('none');
                          }}
                          className="min-h-[38px] px-3.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-500/20 text-xs font-medium"
                        >
                          {att.name} · {att.sizeLabel}
                        </button>
                      ))
                    : library.map((lib) => (
                        <button
                          key={lib.id}
                          type="button"
                          onClick={() => {
                            const item: AttachmentItem = {
                              id: `lib-att-${lib.id}`,
                              name: lib.title,
                              type: lib.kind === 'image' ? 'image' : lib.kind === 'code' ? 'code' : 'doc',
                              sizeLabel: lib.sizeLabel,
                              previewSummary: lib.content.slice(0, 80),
                            };
                            if (!attachments.some((a) => a.id === item.id)) {
                              setAttachments((prev) => [...prev, item]);
                            }
                            setAttachMenuOpen(false);
                            setAttachSubPanel('none');
                          }}
                          className="min-h-[38px] px-3.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-500/20 text-xs font-medium"
                        >
                          {lib.title}
                        </button>
                      ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* GAMBAR 3: Dynamic Stacked Pill Menu Rising Above '+' */}
          <AnimatePresence>
            {attachMenuOpen && attachSubPanel === 'none' && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="mb-3 flex flex-col items-start gap-2.5"
              >
                {[
                  {
                    label: 'Pilih Sampel',
                    icon: <CheckCircle2 className="w-4 h-4" />,
                    onClick: () => setAttachSubPanel('samples'),
                  },
                  {
                    label: 'Tambah Foto',
                    icon: <Camera className="w-4 h-4" />,
                    onClick: () => photoInputRef.current?.click(),
                  },
                  {
                    label: 'Unggah Berkas',
                    icon: <Upload className="w-4 h-4" />,
                    onClick: () => fileInputRef.current?.click(),
                  },
                  {
                    label: 'Cari di Library',
                    icon: <FolderSearch className="w-4 h-4" />,
                    onClick: () => setAttachSubPanel('library'),
                  },
                ].map((action, idx) => (
                  <motion.button
                    key={action.label}
                    type="button"
                    initial={{ opacity: 0, y: 10, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: (3 - idx) * 0.03, duration: 0.16 }}
                    onClick={action.onClick}
                    className="min-h-[46px] px-5 rounded-full bg-[#D8B4FE] hover:bg-[#c99ef9] dark:bg-[#C084FC] dark:hover:bg-[#b26ef8] text-[#2E1065] font-medium text-sm inline-flex items-center gap-2.5 shadow-lg transition-transform active:scale-95"
                  >
                    {action.icon}
                    <span className="whitespace-nowrap">{action.label}</span>
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Attached Files Preview Chips */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pb-2">
              {attachments.map((att) => (
                <span
                  key={att.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-medium shadow-xs"
                >
                  <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                  <span>{att.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                    aria-label={`Hapus ${att.name}`}
                  >
                    <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-700" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Hidden File Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => handleLocalFilePick(e)}
          />
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleLocalFilePick(e, 'image')}
          />

          {/* Detached '+' / '×' Circle + Pill Input Composer (Gambar 1 & 2) */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen((o) => !o);
                setAttachSubPanel('none');
              }}
              aria-label={attachMenuOpen ? 'Tutup menu lampiran' : 'Buka menu lampiran'}
              className={`w-12 h-12 rounded-full inline-flex items-center justify-center shrink-0 shadow-sm transition-all duration-200 ${
                attachMenuOpen
                  ? 'bg-[#D8B4FE] dark:bg-[#C084FC] text-[#2E1065] rotate-90'
                  : 'bg-white dark:bg-[#171B26] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:scale-105'
              }`}
            >
              {attachMenuOpen ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            </button>

            <div className="flex-1 min-w-0 h-12 rounded-full bg-white dark:bg-[#171B26] border border-slate-200/80 dark:border-white/10 shadow-sm pl-4 pr-1.5 flex items-center gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Tulis pesan..."
                className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />

              {inputText.trim() ? (
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={isGeneratingReply}
                  aria-label="Kirim pesan"
                  className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('voice')}
                  aria-label="Buka NawakLive Voice"
                  className="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <AudioLines className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
