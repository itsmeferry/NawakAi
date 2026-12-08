import React, { useRef, useState } from 'react';
import {
  AudioWaveform,
  Compass,
  FolderOpen,
  History,
  MessageCircle,
  MessageSquarePlus,
  Pin,
  PinOff,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { NAWAK_APP_VERSION } from '../lib/appVersion';
import { NawakStrings } from '../lib/nawakStrings';
import {
  ConversationItem,
  HistoryFilter,
  NawakDestination,
  NawakLauncherPalette,
  NawakSurfaceStyle,
} from '../types/nawak';
import { NawakMascotAvatar } from './NawakMascotAvatar';
import { PWAInstallButton } from './PWAControls';

interface NavigationDrawerProps {
  destination: NawakDestination;
  nickname: string;
  onSelectDestination: (dest: NawakDestination) => void;
  onNewChat: () => void;
  onOpenLive: () => void;
  conversations: ConversationItem[];
  activeConvId: string;
  onSelectConversation: (conv: ConversationItem) => void;
  onTogglePin?: (id: string) => void;
  historyQuery: string;
  onHistoryQueryChange: (q: string) => void;
  historyFilter: HistoryFilter;
  onHistoryFilterChange: (f: HistoryFilter) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  palette: NawakLauncherPalette;
  surfaceStyle: NawakSurfaceStyle;
  strings: NawakStrings;
  showCloseButton?: boolean;
  onClose?: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  destination,
  nickname,
  onSelectDestination,
  onNewChat,
  onOpenLive,
  conversations,
  activeConvId,
  onSelectConversation,
  onTogglePin,
  historyQuery,
  onHistoryQueryChange,
  historyFilter,
  onHistoryFilterChange,
  palette,
  surfaceStyle,
  strings,
  showCloseButton = false,
  onClose,
}) => {
  const [searchOpen, setSearchOpen] = useState(Boolean(historyQuery.trim()));
  const [showAllPinned, setShowAllPinned] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const initials =
    nickname
      .trim()
      .split(/\s+/)
      .map((s) => s[0]?.toUpperCase())
      .filter(Boolean)
      .slice(0, 2)
      .join('') || 'FS';

  const q = historyQuery.trim().toLowerCase();
  const filtered = conversations.filter((c) => {
    const matchesType =
      historyFilter === 'semua'
        ? true
        : historyFilter === 'obrolan'
          ? c.mode === 'obrolan'
          : historyFilter === 'studio'
            ? c.mode === 'studio'
            : c.pinned;
    const matchesQuery =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.messages.some((m) => m.text.toLowerCase().includes(q));
    return matchesType && matchesQuery;
  });

  const pinnedConversations = filtered.filter((c) => c.pinned);
  const unpinnedConversations = filtered.filter((c) => !c.pinned);
  const visiblePinned = showAllPinned ? pinnedConversations : pinnedConversations.slice(0, 4);

  const glassClass =
    surfaceStyle === 'kaca'
      ? 'bg-[var(--nawak-surface-low)]/94 backdrop-blur-xl'
      : 'bg-[var(--nawak-surface-low)]';

  const openSearch = () => {
    setSearchOpen(true);
    window.setTimeout(() => searchInputRef.current?.focus(), 40);
  };

  const cancelSearch = () => {
    setSearchOpen(false);
    onHistoryQueryChange('');
    onHistoryFilterChange('semua');
  };

  const navItems: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    selected: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'obrolan',
      label: 'NawakNgobrol',
      icon: MessageCircle,
      selected: destination === 'obrolan',
      onClick: () => onSelectDestination('obrolan'),
    },
    {
      id: 'studio',
      label: 'NawakStudio',
      icon: Sparkles,
      selected: destination === 'studio',
      onClick: () => onSelectDestination('studio'),
    },
    {
      id: 'live',
      label: 'NawakLive',
      icon: AudioWaveform,
      selected: false,
      onClick: () => {
        onClose?.();
        onOpenLive();
      },
    },
    {
      id: 'explore_skills',
      label: 'Workspace & Skills',
      icon: Compass,
      selected: destination === 'explore_skills' || destination === 'workspace',
      onClick: () => onSelectDestination('explore_skills'),
    },
    {
      id: 'history',
      label: 'Riwayat',
      icon: History,
      selected: destination === 'history',
      onClick: () => onSelectDestination('history'),
    },
    {
      id: 'settings',
      label: 'Setelan',
      icon: Settings,
      selected: destination === 'settings',
      onClick: () => onSelectDestination('settings'),
    },
  ];

  return (
    <aside
      className={`flex h-full w-full flex-col border-r border-[var(--nawak-border)]/75 ${glassClass}`}
      aria-label="Navigasi NawakAi"
    >
      {/* Clean ChatGPT Header: NawakAi + Search + New Chat */}
      <div className="shrink-0 space-y-2.5 px-4 pt-4 pb-2">
        {!searchOpen ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white shadow-2xs ring-1 ring-black/5">
                <NawakMascotAvatar size={22} palette={palette} expression="hopeful" />
              </div>
              <span className="text-lg font-bold tracking-tight text-[var(--nawak-text)]">
                NawakAi
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={openSearch}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)]/80 bg-[var(--nawak-surface)] text-[var(--nawak-text)] transition hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                aria-label="Cari riwayat"
              >
                <Search className="h-4 w-4" />
              </button>
              {showCloseButton && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                  aria-label="Tutup menu"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--nawak-text-muted)]" />
              <input
                ref={searchInputRef}
                type="search"
                value={historyQuery}
                onChange={(e) => onHistoryQueryChange(e.target.value)}
                placeholder={strings.searchHistoryPlaceholder}
                className="min-h-[38px] w-full rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] pl-9 pr-3 text-xs text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:border-[var(--nawak-primary)] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={cancelSearch}
              className="min-h-[38px] shrink-0 px-2 text-xs font-semibold text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onNewChat}
          className="flex min-h-[42px] w-full items-center gap-2.5 rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-bold text-[var(--nawak-on-primary)] shadow-xs transition hover:brightness-105 cursor-pointer"
        >
          <MessageSquarePlus className="h-4 w-4 shrink-0" />
          <span>Percakapan baru</span>
        </button>
      </div>

      {/* Scrollable Navigation + Disematkan + Obrolan */}
      <div className="flex-1 overflow-y-auto px-3 py-1">
        <nav className="space-y-0.5" aria-label="Mode dan menu utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`flex min-h-[40px] w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left text-[13.5px] transition whitespace-nowrap cursor-pointer ${
                  item.selected
                    ? 'bg-[var(--nawak-surface)] font-semibold text-[var(--nawak-primary)] shadow-xs'
                    : 'font-medium text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                }`}
              >
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 ${
                    item.selected ? 'text-[var(--nawak-primary)]' : 'text-[var(--nawak-text-muted)]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Disematkan */}
        {pinnedConversations.length > 0 && (
          <section className="mt-5">
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--nawak-text-muted)]">
              Disematkan
            </div>
            <div className="space-y-0.5">
              {visiblePinned.map((conv) => {
                const active = conv.id === activeConvId && destination === 'obrolan';
                return (
                  <div
                    key={conv.id}
                    className={`group flex min-h-[38px] items-center gap-1 rounded-2xl transition ${
                      active
                        ? 'bg-[var(--nawak-surface)] text-[var(--nawak-text)] shadow-xs'
                        : 'text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectConversation(conv)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-1.5 text-left text-[13px] cursor-pointer"
                    >
                      {conv.mode === 'studio' ? (
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--nawak-primary)]" />
                      ) : (
                        <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[var(--nawak-text-muted)]" />
                      )}
                      <span className={`truncate ${active ? 'font-semibold' : 'font-normal'}`}>
                        {conv.title}
                      </span>
                    </button>
                    {onTogglePin && (
                      <button
                        type="button"
                        onClick={() => onTogglePin(conv.id)}
                        className="mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--nawak-primary)] opacity-75 transition hover:bg-[var(--nawak-surface-container)] hover:opacity-100 cursor-pointer"
                        aria-label={`Lepas sematan ${conv.title}`}
                      >
                        <PinOff className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {pinnedConversations.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllPinned((v) => !v)}
                className="mt-1 px-3 py-1.5 text-xs font-medium text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
              >
                {showAllPinned ? 'Tampilkan lebih sedikit' : 'Tampilkan lainnya'}
              </button>
            )}
          </section>
        )}

        {/* Obrolan Terbaru */}
        <section className="mt-5 pb-3">
          <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--nawak-text-muted)]">
            Obrolan
          </div>
          {unpinnedConversations.length > 0 ? (
            <div className="space-y-0.5">
              {unpinnedConversations.map((conv) => {
                const active = conv.id === activeConvId && destination === 'obrolan';
                return (
                  <div
                    key={conv.id}
                    className={`group flex min-h-[38px] items-center gap-1 rounded-2xl transition ${
                      active
                        ? 'bg-[var(--nawak-surface)] text-[var(--nawak-text)] shadow-xs'
                        : 'text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-text)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectConversation(conv)}
                      className="min-w-0 flex-1 truncate px-3 py-1.5 text-left text-[13px] cursor-pointer"
                    >
                      <span className={active ? 'font-semibold text-[var(--nawak-text)]' : ''}>
                        {conv.title}
                      </span>
                    </button>
                    {onTogglePin && (
                      <button
                        type="button"
                        onClick={() => onTogglePin(conv.id)}
                        className="mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--nawak-text-muted)] opacity-55 transition md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100 hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-primary)] cursor-pointer"
                        aria-label={`Sematkan ${conv.title}`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="px-3 py-1.5 text-xs text-[var(--nawak-text-muted)]">
              {filtered.length === 0 ? 'Tidak ada obrolan yang cocok.' : 'Semua obrolan disematkan.'}
            </p>
          )}
        </section>
      </div>

      {/* Footer: Profile Badge & PWA Install */}
      <div className="shrink-0 border-t border-[var(--nawak-border)]/70 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectDestination('profile')}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full px-1.5 py-1 text-left transition hover:bg-[var(--nawak-surface-container)] cursor-pointer"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-secondary-container)] text-xs font-bold text-[var(--nawak-on-secondary-container)]">
              {initials}
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[var(--nawak-text)]">{nickname}</div>
              <div className="text-[10.5px] text-[var(--nawak-text-muted)] tabular-nums">
                NawakAi v{NAWAK_APP_VERSION}
              </div>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectDestination('workspace')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
              aria-label="Proyek Workspace"
              title="Proyek Workspace"
            >
              <FolderOpen className="h-4 w-4" />
            </button>
            <PWAInstallButton compact />
          </div>
        </div>
      </div>
    </aside>
  );
};
