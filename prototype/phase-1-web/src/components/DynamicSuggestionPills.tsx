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
    updateScrollArrows();
    window.addEventListener('resize', updateScrollArrows);
    return () => window.removeEventListener('resize', updateScrollArrows);
  }, [pills.length, leadingItems.length, updateScrollArrows]);

  const scrollByAmount = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div data-no-drawer-swipe="true" className="relative flex items-center gap-1.5 min-w-0">
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByAmount(-200)}
          aria-label="Gulir saran ke kiri"
          style={{
            backgroundColor: 'var(--md-surface-container-high)',
            color: 'var(--md-on-surface)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="w-8 h-8 rounded-full border inline-flex items-center justify-center shrink-0 shadow-xs m3-pressable touch-manipulation"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      <div
        ref={scrollRef}
        onScroll={updateScrollArrows}
        className={`flex-1 min-w-0 flex items-center gap-2 overflow-x-auto py-0.5 no-scrollbar touch-pan-x ${className}`}
        aria-label="Saran cepat"
      >
        {leadingItems.map((item) => {
          const isActive = Boolean(item.active);
          return (
            <button
              key={item.id}
              type="button"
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

      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByAmount(200)}
          aria-label="Gulir saran ke kanan"
          style={{
            backgroundColor: 'var(--md-surface-container-high)',
            color: 'var(--md-on-surface)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="w-8 h-8 rounded-full border inline-flex items-center justify-center shrink-0 shadow-xs m3-pressable touch-manipulation"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
