import React, { useEffect, useMemo, useState } from 'react';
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
import { AnimatePresence, motion } from 'motion/react';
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
  const cls = 'w-5 h-5';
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
  const { skills, useSkill, reducedMotion } = useApp();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedSkill, setSelectedSkill] = useState<SkillItem | null>(null);

  useEffect(() => {
    if (!selectedSkill) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedSkill(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSkill]);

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
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4">
      <div className="space-y-1">
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
          Katalog Kemampuan NawakAi · Status Phase 1 ditandai transparan
        </p>
        <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Skills
        </h1>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari skill berdasarkan nama atau kategori..."
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl border text-sm focus:outline-none"
          />
        </div>

        <div data-no-drawer-swipe="true" className="flex gap-1.5 overflow-x-auto pb-1 touch-pan-x">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                        borderColor: 'var(--md-primary)',
                      }
                    : {
                        backgroundColor: 'var(--md-surface-container-low)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface-variant)',
                      }
                }
                className="min-h-[40px] px-3.5 rounded-xl border text-xs font-medium whitespace-nowrap m3-transition m3-pressable"
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Skills Grid */}
      {filtered.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className="p-8 rounded-2xl border text-center space-y-2.5"
        >
          <p className="font-medium text-sm">Tidak ada skill yang cocok dengan pencarian Anda.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('All');
            }}
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="min-h-[40px] px-4 rounded-xl text-xs font-medium m3-transition m3-pressable"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((sk) => (
            <button
              key={sk.id}
              type="button"
              onClick={() => setSelectedSkill(sk)}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="text-left p-4 rounded-2xl border hover:border-[var(--md-primary)] m3-transition m3-pressable flex flex-col justify-between gap-3 nawak-card-surface"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }}
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  >
                    {renderSkillIcon(sk.iconName)}
                  </div>
                  <span
                    style={{
                      color:
                        sk.availability === 'Built-in'
                          ? 'var(--md-success)'
                          : sk.availability === 'Preview'
                            ? 'var(--md-primary)'
                            : 'var(--md-on-surface-variant)',
                    }}
                    className="text-xs font-semibold"
                  >
                    {sk.availability}
                  </span>
                </div>
                <div>
                  <h2 className="font-display font-semibold text-base">{sk.name}</h2>
                  <p
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs mt-1 leading-relaxed"
                  >
                    {sk.shortDescription}
                  </p>
                </div>
              </div>
              <div
                style={{ borderColor: 'var(--md-divider)', color: 'var(--md-on-surface-variant)' }}
                className="text-xs pt-2 border-t flex items-center justify-between"
              >
                <span className="truncate">{sk.category}</span>
                <span style={{ color: 'var(--md-primary)' }} className="font-medium shrink-0 ml-2">
                  Detail
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Skill Detail Sheet */}
      <AnimatePresence>
        {selectedSkill && (
          <motion.div
            key="skill-detail-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedSkill(null);
            }}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }}
                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  >
                    {renderSkillIcon(selectedSkill.iconName)}
                  </div>
                  <div>
                    <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                      {selectedSkill.category} · {selectedSkill.availability}
                    </div>
                    <h2 className="font-display font-bold text-lg">{selectedSkill.name}</h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSkill(null)}
                  aria-label="Tutup detail skill"
                  className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-[var(--md-selected)] m3-transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm leading-relaxed">
                {selectedSkill.fullDescription}
              </p>

              <div
                style={{ backgroundColor: 'var(--md-surface-container)' }}
                className="p-4 rounded-2xl space-y-1"
              >
                <div
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs font-medium"
                >
                  Contoh prompt yang akan diisikan:
                </div>
                <div className="text-sm font-medium">“{selectedSkill.samplePrompt}”</div>
              </div>

              {selectedSkill.availability === 'Coming soon' && (
                <p style={{ color: 'var(--md-warning)' }} className="text-xs font-medium">
                  Skill ini masih berstatus Coming soon dan belum aktif di Phase 1.
                </p>
              )}

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedSkill(null)}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[44px] px-4 rounded-xl border text-sm font-medium hover:bg-[var(--md-selected)]"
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
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="min-h-[44px] px-5 rounded-xl disabled:opacity-40 text-sm font-medium inline-flex items-center gap-2 m3-transition m3-pressable"
                >
                  <span>Gunakan Skill</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
