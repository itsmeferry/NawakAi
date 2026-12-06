import React, { useRef, useState } from 'react';
import {
  BrainCircuit,
  Compass,
  FolderOpen,
  History,
  MessageCircle,
  MessageSquare,
  Moon,
  Pin,
  PinOff,
  Search,
  Settings,
  Sparkles,
  SquarePen,
  Sun,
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

const NAV_ITEMS: Array<{
  id: NawakDestination;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'obrolan', label: 'Obrolan', icon: MessageSquare },
  { id: 'studio', label: 'NawakStudio', icon: Sparkles },
  { id: 'workspace', label: 'Workspace', icon: FolderOpen },
  { id: 'explore_skills', label: 'Explore skills', icon: Compass },
  { id: 'omnibrain', label: 'OmniBrain', icon: BrainCircuit },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const HISTORY_FILTERS: Array<{ id: HistoryFilter; label: string }> = [
  { id: 'semua', label: 'Semua' },
  { id: 'obrolan', label: 'Obrolan' },
  { id: 'studio', label: 'Studio' },
  { id: 'pin', label: 'Pin' },
];

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  destination,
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
  isDark,
  onToggleTheme,
  palette,
  surfaceStyle,
  strings,
  showCloseButton = false,
  onClose,
}) => {
  const [searchOpen, setSearchOpen] = useState(Boolean(historyQuery.trim()));
  const [showAllPinned, setShowAllPinned] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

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
      ? 'bg-[var(--nawak-surface-low)]/92 backdrop-blur-xl'
      : 'bg-[var(--nawak-surface-low)]';

  const handleToggleSearch = () => {
    const next = !searchOpen;
    setSearchOpen(next);
    if (!next) {
      onHistoryQueryChange('');
      onHistoryFilterChange('semua');
    } else {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  };

  return (
    <aside
      className={`flex h-full w-full flex-col border-r border-[var(--nawak-border)]/80 ${glassClass}`}
      aria-label="Navigasi NawakAi"
    >
      {/* ChatGPT-Inspired Clean Header with Brand + Search Icon */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3.5 pb-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <NawakMascotAvatar size={32} palette={palette} />
          <div className="min-w-0">
            <div className="truncate text-lg font-bold tracking-tight text-[var(--nawak-text)]">
              NawakAi
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleSearch}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition cursor-pointer ${
              searchOpen
                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                : 'border-[var(--nawak-border)]/70 bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
            }`}
            aria-label="Cari obrolan"
            aria-expanded={searchOpen}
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

      {/* Expandable Instant Search & Quick Filters */}
      {searchOpen && (
        <div className="shrink-0 space-y-2 px-4 pb-2.5">
          <div className="relative">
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
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--nawak-surface-container)] p-1">
            {HISTORY_FILTERS.map((f) => {
              const active = historyFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onHistoryFilterChange(f.id)}
                  className={`min-h-[28px] rounded-lg px-1.5 text-[11px] font-medium transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[var(--nawak-surface)] text-[var(--nawak-primary)] shadow-xs'
                      : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Scrollable Menu + Disematkan + Obrolan */}
      <div className="flex-1 overflow-y-auto px-3 py-1">
        {/* Compact Primary Menu */}
        <nav className="space-y-0.5" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const selected = destination === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectDestination(item.id)}
                className={`flex min-h-[40px] w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left text-sm transition whitespace-nowrap cursor-pointer ${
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

        {/* Section 1: Disematkan (Pinned) */}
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
                        <Sparkles className="h-4 w-4 shrink-0 text-[var(--nawak-primary)]" />
                      ) : (
                        <MessageCircle className="h-4 w-4 shrink-0 text-[var(--nawak-text-muted)]" />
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
                        title="Lepas sematan"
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
                {showAllPinned ? 'Sembunyikan' : 'Tampilkan lainnya'}
              </button>
            )}
          </section>
        )}

        {/* Section 2: Obrolan (Unpinned Recent Chats) */}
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
                        title="Sematkan"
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

      {/* ChatGPT-Inspired Sticky Bottom Dock: Obrolan baru pill + Profile & Quick Controls */}
      <div className="shrink-0 border-t border-[var(--nawak-border)]/70 px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex min-h-[40px] min-w-0 items-center gap-2 rounded-full bg-[var(--nawak-primary)] px-3.5 py-2 text-[13px] font-semibold text-[var(--nawak-on-primary)] shadow-sm transition hover:opacity-90 whitespace-nowrap cursor-pointer"
          >
            <SquarePen className="h-4 w-4 shrink-0" />
            <span className="truncate">{strings.newChat}</span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)]/70 bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={isDark ? 'Mode Terang' : 'Mode Gelap'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onSelectDestination('settings')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-secondary-container)] text-xs font-bold text-[var(--nawak-on-secondary-container)] shadow-xs transition hover:opacity-90 cursor-pointer"
              aria-label="Profil & Pengaturan itsmefsw"
              title={`itsmefsw · v${NAWAK_APP_VERSION}`}
            >
              IF
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
