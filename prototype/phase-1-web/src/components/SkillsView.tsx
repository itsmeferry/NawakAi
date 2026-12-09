import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bug,
  CheckSquare,
  Compass,
  FileSearch,
  FileText,
  Globe,
  Image as ImageIcon,
  Mic,
  PenLine,
  Search,
  Smartphone,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { SkillCategory, SkillItem } from '../types/nawakai';

const CATEGORIES: ('All' | SkillCategory)[] = [
  'All',
  'Writing & Communication',
  'Documents & PDF',
  'Research & Learning',
  'Image & Creativity',
  'Productivity',
  'Coding & Development',
  'Data & Analysis',
  'Voice & Accessibility',
];

function renderSkillIcon(name: string) {
  const cls = 'w-5 h-5 text-blue-600 dark:text-blue-400';
  switch (name) {
    case 'PenLine':
      return <PenLine className={cls} />;
    case 'FileText':
      return <FileText className={cls} />;
    case 'FileSearch':
      return <FileSearch className={cls} />;
    case 'Compass':
      return <Compass className={cls} />;
    case 'Image':
      return <ImageIcon className={cls} />;
    case 'CheckSquare':
      return <CheckSquare className={cls} />;
    case 'Smartphone':
      return <Smartphone className={cls} />;
    case 'Globe':
      return <Globe className={cls} />;
    case 'Bug':
      return <Bug className={cls} />;
    case 'BarChart3':
      return <BarChart3 className={cls} />;
    case 'Mic':
      return <Mic className={cls} />;
    case 'Volume2':
      return <Volume2 className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

export const SkillsView: React.FC = () => {
  const { skills, useSkill } = useApp();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedSkill, setSelectedSkill] = useState<SkillItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((s) => {
      const catOk = selectedCategory === 'All' || s.category === selectedCategory;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [skills, query, selectedCategory]);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Katalog Kemampuan NawakAi · Status Phase 1 ditandai transparan
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Skills</h1>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari skill berdasarkan nama atau kategori..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Skills Grid */}
      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center space-y-2">
          <p className="font-medium text-sm">Tidak ada skill yang cocok dengan pencarian Anda.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('All');
            }}
            className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-medium"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((sk) => (
            <button
              key={sk.id}
              type="button"
              onClick={() => setSelectedSkill(sk)}
              className="text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center shrink-0">
                    {renderSkillIcon(sk.iconName)}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      sk.availability === 'Built-in'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : sk.availability === 'Preview'
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {sk.availability}
                  </span>
                </div>
                <div>
                  <h2 className="font-display font-semibold text-base">{sk.name}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {sk.shortDescription}
                  </p>
                </div>
              </div>
              <div className="text-xs text-slate-400 pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                <span className="truncate">{sk.category}</span>
                <span className="text-blue-600 dark:text-blue-400 font-medium shrink-0 ml-2">
                  Detail
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Skill Detail Sheet */}
      {selectedSkill && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/10 p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center">
                  {renderSkillIcon(selectedSkill.iconName)}
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedSkill.category} · {selectedSkill.availability}
                  </div>
                  <h2 className="font-display font-bold text-lg">{selectedSkill.name}</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                aria-label="Tutup detail skill"
                className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedSkill.fullDescription}
            </p>

            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 space-y-1">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Contoh prompt yang akan diisikan:
              </div>
              <div className="text-sm font-medium">“{selectedSkill.samplePrompt}”</div>
            </div>

            {selectedSkill.availability === 'Coming soon' && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Skill ini masih berstatus Coming soon dan belum aktif di Phase 1.
              </p>
            )}

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-medium"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={selectedSkill.availability === 'Coming soon'}
                onClick={() => {
                  const target = selectedSkill;
                  setSelectedSkill(null);
                  useSkill(target);
                }}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium inline-flex items-center gap-2"
              >
                <span>Gunakan Skill</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
