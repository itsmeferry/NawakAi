import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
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

  return (
    <div
      data-no-drawer-swipe="true"
      className={`flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar touch-pan-x ${className}`}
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
            className="min-h-[34px] px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 m3-pressable touch-manipulation"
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
            className="min-h-[34px] px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 m3-pressable touch-manipulation"
          >
            <Icon
              className="w-3.5 h-3.5 shrink-0"
            />
            <span>{pill.label}</span>
          </button>
        );
      })}
    </div>
  );
};
