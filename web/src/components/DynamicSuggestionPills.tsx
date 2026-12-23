import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Code2,
  Database,
  FileText,
  Gamepad2,
  Globe,
  Layout,
  Lightbulb,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  fetchSuggestions,
  loadCachedSuggestions,
  type SuggestionPill,
  type SuggestionSurface,
} from '../services/suggestionsService';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  'file-text': FileText,
  'check-square': CheckSquare,
  'message-square': MessageSquare,
  search: Search,
  sparkles: Sparkles,
  lightbulb: Lightbulb,
  globe: Globe,
  'gamepad-2': Gamepad2,
  'shield-check': ShieldCheck,
  layout: Layout,
  database: Database,
  'code-2': Code2,
};

export interface LeadingSuggestionItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}

interface DynamicSuggestionPillsProps {
  surface: SuggestionSurface;
  selectedId?: string | null;
  leadingItems?: LeadingSuggestionItem[];
  onSelect: (pill: SuggestionPill) => void;
  className?: string;
}

export const DynamicSuggestionPills: React.FC<DynamicSuggestionPillsProps> = ({
  surface,
  selectedId,
  leadingItems = [],
  onSelect,
  className = '',
}) => {
  const [pills, setPills] = useState<SuggestionPill[]>(() => loadCachedSuggestions(surface));
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchSuggestions(surface).then((next) => {
      if (active && next.length > 0) {
        setPills(next);
      }
    });
    return () => {
      active = false;
    };
  }, [surface]);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(updateScrollArrows);
    window.addEventListener('resize', updateScrollArrows);
    const el = scrollRef.current;
    const ro =
      el && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateScrollArrows())
        : null;
    if (el && ro) ro.observe(el);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateScrollArrows);
      ro?.disconnect();
    };
  }, [pills.length, leadingItems.length, updateScrollArrows]);

  const scrollByAmount = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const maskGradient =
    canScrollLeft && canScrollRight
      ? 'linear-gradient(to right, transparent 0px, black 28px, black calc(100% - 28px), transparent 100%)'
      : canScrollLeft
        ? 'linear-gradient(to right, transparent 0px, black 28px, black 100%)'
        : canScrollRight
          ? 'linear-gradient(to right, black 0px, black calc(100% - 28px), transparent 100%)'
          : 'none';

  const arrowStyle: React.CSSProperties = {
    backgroundColor: 'color-mix(in srgb, var(--md-surface-container-high) 86%, transparent)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    color: 'var(--md-on-surface)',
    borderColor: 'color-mix(in srgb, var(--md-outline-variant) 55%, transparent)',
  };

  return (
    <div data-no-drawer-swipe="true" className="relative flex items-center gap-1.5 min-w-0">
      {canScrollLeft && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => scrollByAmount(-200)}
          aria-label="Gulir saran ke kiri"
          style={arrowStyle}
          className="w-8 h-8 rounded-full border inline-flex items-center justify-center shrink-0 shadow-xs m3-pressable touch-manipulation"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      <div
        className="relative flex-1 min-w-0"
        style={{
          maskImage: maskGradient,
          WebkitMaskImage: maskGradient,
        }}
      >
        <div
          ref={scrollRef}
          onScroll={updateScrollArrows}
          className={`flex items-center gap-2 overflow-x-auto px-1 py-0.5 no-scrollbar touch-pan-x ${className}`}
          aria-label="Saran cepat"
        >
          {leadingItems.map((item) => {
            const isActive = Boolean(item.active);
            return (
              <button
                key={item.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={item.onClick}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--md-primary-container)',
                        color: 'var(--md-on-primary-container)',
                        borderColor: 'var(--md-primary)',
                      }
                    : {
                        backgroundColor: 'var(--md-surface-container-high)',
                        color: 'var(--md-on-surface)',
                        borderColor: 'var(--md-outline-variant)',
                      }
                }
                className="min-h-[34px] px-3.5 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 m3-pressable touch-manipulation"
              >
                <span
                  style={{ color: isActive ? 'var(--md-on-primary-container)' : 'var(--md-primary)' }}
                  className="inline-flex items-center justify-center shrink-0"
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}

          {pills.map((pill) => {
            const Icon = ICON_MAP[pill.icon] ?? Sparkles;
            const isActive = selectedId === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onSelect(pill)}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--md-primary-container)',
                        color: 'var(--md-on-primary-container)',
                        borderColor: 'var(--md-primary)',
                      }
                    : {
                        backgroundColor: 'var(--md-surface-container-high)',
                        color: 'var(--md-on-surface)',
                        borderColor: 'var(--md-outline-variant)',
                      }
                }
                className="min-h-[34px] px-3.5 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 m3-pressable touch-manipulation"
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{pill.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {canScrollRight && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => scrollByAmount(200)}
          aria-label="Gulir saran ke kanan"
          style={arrowStyle}
          className="w-8 h-8 rounded-full border inline-flex items-center justify-center shrink-0 shadow-xs m3-pressable touch-manipulation"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
