import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  AudioWaveform,
  Check,
  Compass,
  FolderOpen,
  Home,
  MessageSquare,
  Settings,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { DOCK_DESTINATIONS } from '../lib/nawakStrings';
import { DockDestinationId, DockLabelMode, DockStyleMode } from '../types/nawak';

const DOCK_ICONS: Record<DockDestinationId, React.ComponentType<{ className?: string }>> = {
  home: Home,
  obrolan: MessageSquare,
  studio: Sparkles,
  live: AudioWaveform,
  workspace: FolderOpen,
  explore_skills: Compass,
  settings: Settings,
};

interface BottomDockBarProps {
  items: DockDestinationId[];
  activeId: DockDestinationId;
  dockStyle: DockStyleMode;
  labelMode: DockLabelMode;
  onSelect: (id: DockDestinationId) => void;
  onOpenCustomizer: () => void;
}

export const BottomDockBar: React.FC<BottomDockBarProps> = ({
  items,
  activeId,
  dockStyle,
  labelMode,
  onSelect,
  onOpenCustomizer,
}) => {
  const containerClass =
    dockStyle === 'glass'
      ? 'bg-[var(--nawak-surface-container)]/88 backdrop-blur-xl border border-[var(--nawak-border)]/70'
      : 'bg-[var(--nawak-surface)] border border-[var(--nawak-border)] shadow-lg';

  return (
    <div className="shrink-0 px-4 pb-4 pt-1.5">
      <div className="mx-auto flex w-full max-w-[540px] items-center gap-2.5">
        <nav
          aria-label="Bottom Navigation Dock"
          className={`flex flex-1 items-center justify-around gap-1 rounded-full px-2 py-1.5 shadow-sm ${containerClass}`}
        >
          {items.map((id) => {
            const meta = DOCK_DESTINATIONS.find((d) => d.id === id);
            const Icon = DOCK_ICONS[id];
            const active = activeId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className={`flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow-xs'
                    : 'text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-high)]/60 hover:text-[var(--nawak-text)]'
                }`}
                aria-label={meta?.label ?? id}
                title={meta?.label ?? id}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {labelMode === 'icon_label' && <span className="truncate">{meta?.label ?? id}</span>}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenCustomizer}
          className={`inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full transition cursor-pointer ${containerClass} text-[var(--nawak-primary)] hover:brightness-105`}
          aria-label="Kustomisasi Menu Bar Bawah"
          title="Kustomisasi Menu Bawah"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

interface DockCustomizerSheetProps {
  open: boolean;
  items: DockDestinationId[];
  dockStyle: DockStyleMode;
  labelMode: DockLabelMode;
  onChangeItems: (next: DockDestinationId[]) => void;
  onChangeStyle: (style: DockStyleMode) => void;
  onChangeLabelMode: (mode: DockLabelMode) => void;
  onClose: () => void;
}

export const DockCustomizerSheet: React.FC<DockCustomizerSheetProps> = ({
  open,
  items,
  dockStyle,
  labelMode,
  onChangeItems,
  onChangeStyle,
  onChangeLabelMode,
  onClose,
}) => {
  if (!open) return null;

  const toggleItem = (id: DockDestinationId) => {
    if (items.includes(id)) {
      if (items.length <= 2) return;
      onChangeItems(items.filter((x) => x !== id));
    } else {
      if (items.length >= 5) return;
      onChangeItems([...items, id]);
    }
  };

  const moveItem = (id: DockDestinationId, dir: -1 | 1) => {
    const idx = items.indexOf(id);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    onChangeItems(copy);
  };

  // Order active items first in exact order, then inactive items
  const orderedAll: DockDestinationId[] = [
    ...items,
    ...DOCK_DESTINATIONS.map((d) => d.id).filter((id) => !items.includes(id)),
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kustomisasi Menu Bar Bawah"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-5 shadow-2xl sm:rounded-[28px] space-y-4">
        <div className="mx-auto h-1.5 w-10 rounded-full bg-[var(--nawak-border)] sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--nawak-text)]">
              Kustomisasi Menu Bar Bawah
            </h2>
            <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
              Pilih 2–5 menu favorit &amp; atur gaya dock ({items.length}/5 aktif)
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-semibold text-[var(--nawak-on-primary)] cursor-pointer"
            >
              Selesai
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Style & Label Toggles (Mockup 02.2 2x2 grid) */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangeStyle('glass')}
            className={`min-h-[42px] rounded-2xl border px-3 text-xs font-semibold transition cursor-pointer ${
              dockStyle === 'glass'
                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)]'
            }`}
          >
            Glass Blur
          </button>
          <button
            type="button"
            onClick={() => onChangeStyle('solid')}
            className={`min-h-[42px] rounded-2xl border px-3 text-xs font-semibold transition cursor-pointer ${
              dockStyle === 'solid'
                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)]'
            }`}
          >
            Solid M3
          </button>
          <button
            type="button"
            onClick={() => onChangeLabelMode('icon_label')}
            className={`min-h-[42px] rounded-2xl border px-3 text-xs font-semibold transition cursor-pointer ${
              labelMode === 'icon_label'
                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)]'
            }`}
          >
            Icon + Label
          </button>
          <button
            type="button"
            onClick={() => onChangeLabelMode('icon_only')}
            className={`min-h-[42px] rounded-2xl border px-3 text-xs font-semibold transition cursor-pointer ${
              labelMode === 'icon_only'
                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)]'
            }`}
          >
            Icon Ringkas
          </button>
        </div>

        {/* Reorderable Destination Rows */}
        <div className="max-h-[300px] space-y-2 overflow-y-auto pr-0.5">
          {orderedAll.map((id) => {
            const meta = DOCK_DESTINATIONS.find((d) => d.id === id);
            const active = items.includes(id);
            const idx = items.indexOf(id);
            const Icon = DOCK_ICONS[id];
            return (
              <div
                key={id}
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                >
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                      active
                        ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                        : 'border-[var(--nawak-border)] bg-transparent text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                  <Icon className="h-4 w-4 shrink-0 text-[var(--nawak-text-muted)]" />
                  <span className="truncate text-sm font-semibold text-[var(--nawak-text)]">
                    {meta?.label ?? id}
                  </span>
                </button>

                {active ? (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(id, -1)}
                      aria-label={`Geser ${meta?.label} ke atas`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(id, 1)}
                      aria-label={`Geser ${meta?.label} ke bawah`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="px-2 text-[11px] font-medium text-[var(--nawak-text-muted)]">
                    Nonaktif
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
