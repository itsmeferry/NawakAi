import React, { useRef, useState } from 'react';
import {
  BrainCircuit,
  Compass,
  FolderOpen,
  History,
  Home,
  MessageCircle,
  MessageSquare,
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
import { PWAInstallButton } from './PWAControls';

interface NavigationDrawerProps {
  destination: NawakDestination;
  nickname: string;
  onSelectDestination: (dest: NawakDestination) => void;
  onNewChat: () => void;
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

const DRAWER_NAV_ITEMS: Array<{
  id: NawakDestination;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home Hub', icon: Home },
  { id: 'studio', label: 'NawakStudio', icon: Sparkles },
  { id: 'explore_skills', label: 'Sesuaikan & Skills', icon: Compass },
  { id: 'workspace', label: 'Proyek Workspace', icon: FolderOpen },
  { id: 'omnibrain', label: 'Kendali Jarak Jauh', icon: BrainCircuit },
  { id: 'history', label: 'Jelajahi', icon: History },
  { id: 'settings', label: 'Setelan Umum', icon: Settings },
];

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  destination,
  nickname,
  onSelectDestination,
  onNewChat,
  conversations,
  activeConvId,
  onSelectConversation,
  onTogglePin,
  historyQuery,
  onHistoryQueryChange,
  historyFilter,
  onHistoryFilterChange,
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

  return (
    <aside
      className={`flex h-full w-full flex-col border-r border-[var(--nawak-border)]/75 ${glassClass}`}
      aria-label="Navigasi NawakAi"
    >
      {/* Mockup 04 Header: Clean NawakAi + Search Circle or Active Search + Batal */}
      <div className="shrink-0 px-4 pt-4 pb-2.5">
        {!searchOpen ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xl font-bold tracking-tight text-[var(--nawak-text)]">
              NawakAi
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={openSearch}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)]/80 bg-[var(--nawak-surface)] text-[var(--nawak-text)] transition hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                aria-label="Cari riwayat"
              >
                <Search className="h-4 w-4" />
              </button>
              {showCloseButton && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                  aria-label="Tutup menu"
                >
                  <X className="h-5 w-5" />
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
                className="min-h-[40px] w-full rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] pl-9 pr-3 text-xs text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:border-[var(--nawak-primary)] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={cancelSearch}
              className="min-h-[40px] shrink-0 px-2 text-xs font-semibold text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Navigation + Disematkan + Obrolan */}
      <div className="flex-1 overflow-y-auto px-3 py-1">
        <nav className="space-y-0.5" aria-label="Menu utama">
          {DRAWER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const selected = destination === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectDestination(item.id)}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left text-[13.5px] transition whitespace-nowrap cursor-pointer ${
                  selected
                    ? 'bg-[var(--nawak-surface)] font-semibold text-[var(--nawak-primary)] shadow-xs'
                    : 'font-medium text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    selected ? 'text-[var(--nawak-primary)]' : 'text-[var(--nawak-text-muted)]'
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
            <div className="px-3 pb-1.5 text-xs font-semibold text-[var(--nawak-text-muted)]">
              Disematkan
            </div>
            <div className="space-y-0.5">
              {visiblePinned.map((conv) => {
                const active = conv.id === activeConvId && destination === 'obrolan';
                return (
                  <div
                    key={conv.id}
                    className={`group flex min-h-[40px] items-center gap-1 rounded-2xl transition ${
                      active
                        ? 'bg-[var(--nawak-surface)] text-[var(--nawak-text)] shadow-xs'
                        : 'text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectConversation(conv)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-[13px] cursor-pointer"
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

        {/* Obrolan */}
        <section className="mt-5 pb-3">
          <div className="px-3 pb-1.5 text-xs font-semibold text-[var(--nawak-text-muted)]">
            Obrolan
          </div>
          {unpinnedConversations.length > 0 ? (
            <div className="space-y-0.5">
              {unpinnedConversations.map((conv) => {
                const active = conv.id === activeConvId && destination === 'obrolan';
                return (
                  <div
                    key={conv.id}
                    className={`group flex min-h-[40px] items-center gap-1 rounded-2xl transition ${
                      active
                        ? 'bg-[var(--nawak-surface)] text-[var(--nawak-text)] shadow-xs'
                        : 'text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-text)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectConversation(conv)}
                      className="min-w-0 flex-1 truncate px-3 py-2 text-left text-[13px] cursor-pointer"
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

      {/* Mockup 04 Bottom Dock: Primary Obrolan Pill + User Avatar Pill */}
      <div className="shrink-0 border-t border-[var(--nawak-border)]/70 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--nawak-primary)] px-5 py-2 text-xs font-bold text-[var(--nawak-on-primary)] shadow-sm transition hover:opacity-92 whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0" />
            <span>Obrolan</span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => onSelectDestination('profile')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-secondary-container)] text-xs font-bold text-[var(--nawak-on-secondary-container)] shadow-xs transition hover:brightness-105 cursor-pointer"
              aria-label={`Profil & Akun ${nickname}`}
              title={`${nickname} · v${NAWAK_APP_VERSION}`}
            >
              {initials}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
