import React, { useRef, useState } from 'react';
import {
  AudioWaveform,
  Compass,
  FolderOpen,
  History,
  MessageCircle,
  Pin,
  PinOff,
  Plus,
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
  palette,
  surfaceStyle,
  showCloseButton = false,
  onClose,
}) => {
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
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  });

  const pinnedConversations = filtered.filter((c) => c.pinned);
  const visiblePinned = showAllPinned ? pinnedConversations : pinnedConversations.slice(0, 4);

  const unpinned = filtered.filter((c) => !c.pinned);
  const todayItems = unpinned.filter((c) => c.bucket === 'Hari Ini');
  const yesterdayItems = unpinned.filter((c) => c.bucket === 'Kemarin');
  const last7DaysItems = unpinned.filter(
    (c) => c.bucket !== 'Hari Ini' && c.bucket !== 'Kemarin'
  );

  const glassClass =
    surfaceStyle === 'kaca'
      ? 'bg-[var(--nawak-surface-low)]/94 backdrop-blur-xl'
      : 'bg-[var(--nawak-surface-low)]';

  const modeCards: Array<{
    id: string;
    title: string;
    tag: string;
    icon: React.ComponentType<{ className?: string }>;
    selected: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'ngobrol',
      title: 'NawakNgobrol',
      tag: 'Chat & Flow',
      icon: MessageCircle,
      selected: destination === 'obrolan',
      onClick: () => onSelectDestination('obrolan'),
    },
    {
      id: 'studio',
      title: 'NawakStudio',
      tag: 'Preview · Code',
      icon: Sparkles,
      selected: destination === 'studio',
      onClick: () => onSelectDestination('studio'),
    },
    {
      id: 'live',
      title: 'NawakLive',
      tag: 'Voice Orb',
      icon: AudioWaveform,
      selected: false,
      onClick: onOpenLive,
    },
  ];

  const renderConvRow = (conv: ConversationItem, pinnedSection = false) => {
    const active =
      conv.id === activeConvId && (destination === 'obrolan' || destination === 'studio');
    return (
      <div
        key={conv.id}
        className={`group flex min-h-[40px] items-center gap-1 rounded-2xl transition ${
          active
            ? 'bg-[var(--nawak-surface)] text-[var(--nawak-text)] shadow-xs border border-[var(--nawak-border)]/60'
            : 'text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-text)]'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectConversation(conv)}
          className="min-w-0 flex-1 truncate px-3 py-2 text-left text-[13px] cursor-pointer"
        >
          <span className={active ? 'font-bold text-[var(--nawak-text)]' : 'font-medium'}>
            {conv.title}
          </span>
        </button>
        {onTogglePin && (
          <button
            type="button"
            onClick={() => onTogglePin(conv.id)}
            className={`mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition cursor-pointer ${
              pinnedSection
                ? 'text-[var(--nawak-primary)] opacity-80 hover:bg-[var(--nawak-surface-container)] hover:opacity-100'
                : 'text-[var(--nawak-text-muted)] opacity-55 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100 hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-primary)]'
            }`}
            aria-label={pinnedSection ? `Lepas sematan ${conv.title}` : `Sematkan ${conv.title}`}
          >
            {pinnedSection ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
    );
  };

  return (
    <aside
      className={`flex h-full w-full flex-col border-r border-[var(--nawak-border)] ${glassClass}`}
      aria-label="Menu navigasi utama"
    >
      {/* Top Bar: Search Pill + New Chat (+) + Optional Close */}
      <div className="shrink-0 space-y-2.5 px-3.5 pt-3.5 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white shadow-2xs">
              <NawakMascotAvatar size={24} palette={palette} expression="hopeful" />
            </span>
            <span className="text-sm font-bold tracking-tight text-[var(--nawak-text)]">
              NawakAi
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onNewChat}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)] transition hover:brightness-95 cursor-pointer"
              aria-label="Obrolan baru"
              title="Obrolan baru"
            >
              <Plus className="h-4.5 w-4.5" />
            </button>
            {showCloseButton && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text-muted)] cursor-pointer"
                aria-label="Tutup menu"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* LastChat-style Top Search Bar */}
        <div className="flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--nawak-text-muted)]" />
          <input
            ref={searchInputRef}
            type="search"
            value={historyQuery}
            onChange={(e) => onHistoryQueryChange(e.target.value)}
            placeholder="Cari riwayat obrolan..."
            className="w-full bg-transparent text-xs text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:outline-none"
          />
          {historyQuery && (
            <button
              type="button"
              onClick={() => onHistoryQueryChange('')}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              aria-label="Bersihkan pencarian"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body: 3 Mode Shortcut Cards + Quick Nav + Time-Grouped History */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-1 pb-3">
        {/* 3 Mode / Assistant Shortcut Cards with Tags */}
        <section className="space-y-1.5 pb-3">
          <div className="px-2 text-[10.5px] font-bold uppercase tracking-wider text-[var(--nawak-text-muted)]">
            Mode &amp; Asisten
          </div>
          {modeCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  card.selected
                    ? 'border-[var(--nawak-primary)]/40 bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                    : 'border-[var(--nawak-border)]/70 bg-[var(--nawak-surface)]/80 text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      card.selected
                        ? 'bg-[var(--nawak-surface)]/80 text-[var(--nawak-primary)]'
                        : 'bg-[var(--nawak-surface-container)] text-[var(--nawak-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="truncate text-xs font-bold">{card.title}</span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    card.selected
                      ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                      : 'bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)]'
                  }`}
                >
                  {card.tag}
                </span>
              </button>
            );
          })}

          {/* Quick Utility Pills: Workspace, Eksplor, Riwayat */}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {[
              { id: 'workspace' as NawakDestination, label: 'Workspace', icon: FolderOpen },
              { id: 'explore_skills' as NawakDestination, label: 'Skill', icon: Compass },
              { id: 'history' as NawakDestination, label: 'Riwayat', icon: History },
            ].map((item) => {
              const Icon = item.icon;
              const active = destination === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectDestination(item.id)}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'border-[var(--nawak-border)]/60 bg-[var(--nawak-surface)]/60 text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pinned Chats */}
        {visiblePinned.length > 0 && (
          <section className="mt-2 space-y-1 border-t border-[var(--nawak-border)]/60 pt-3">
            <div className="px-2 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--nawak-primary)]">
              Disematkan
            </div>
            {visiblePinned.map((c) => renderConvRow(c, true))}
            {pinnedConversations.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllPinned((v) => !v)}
                className="px-3 py-1 text-xs font-medium text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
              >
                {showAllPinned ? 'Tampilkan lebih sedikit' : 'Tampilkan lainnya'}
              </button>
            )}
          </section>
        )}

        {/* Time-Grouped Conversation Sections: Hari Ini, Kemarin, 7 Hari Terakhir */}
        {todayItems.length > 0 && (
          <section className="mt-3 space-y-1">
            <div className="px-2 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--nawak-text-muted)]">
              Hari Ini
            </div>
            {todayItems.map((c) => renderConvRow(c, false))}
          </section>
        )}

        {yesterdayItems.length > 0 && (
          <section className="mt-3 space-y-1">
            <div className="px-2 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--nawak-text-muted)]">
              Kemarin
            </div>
            {yesterdayItems.map((c) => renderConvRow(c, false))}
          </section>
        )}

        {last7DaysItems.length > 0 && (
          <section className="mt-3 space-y-1">
            <div className="px-2 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--nawak-text-muted)]">
              7 Hari Terakhir
            </div>
            {last7DaysItems.map((c) => renderConvRow(c, false))}
          </section>
        )}

        {filtered.length === 0 && (
          <p className="mt-4 px-3 text-xs text-[var(--nawak-text-muted)]">
            Tidak ada percakapan yang cocok.
          </p>
        )}
      </div>

      {/* Bottom Profile & Settings Bar */}
      <div className="shrink-0 border-t border-[var(--nawak-border)]/70 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--nawak-surface)]/80 px-2 py-1.5 border border-[var(--nawak-border)]/60">
          <button
            type="button"
            onClick={() => onSelectDestination('profile')}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-0.5 text-left transition hover:bg-[var(--nawak-surface-container)] cursor-pointer"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nawak-primary-container)] text-xs font-bold text-[var(--nawak-on-primary-container)]">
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
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => onSelectDestination('settings')}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                destination === 'settings'
                  ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                  : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text)] hover:border-[var(--nawak-primary)]'
              }`}
              aria-label="Pengaturan NawakAi"
              title="Pengaturan"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
