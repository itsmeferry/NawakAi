import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Bug,
  CheckCircle2,
  CheckSquare,
  Compass,
  FileSearch,
  FileText,
  Globe,
  Image as ImageIcon,
  Languages,
  Layers,
  Mic,
  PenLine,
  Search,
  Smartphone,
  Volume2,
  Wand2,
  Pencil,
  Plus,
  Trash2,
  X,
  Zap,
  Shapes,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import type { SkillCategory, SkillItem } from '../types/nawakai';
import { COPY } from '../utils/i18n';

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

const CATEGORY_LABELS: Record<'All' | SkillCategory, string> = {
  All: 'Semua',
  'Writing & Communication': 'Penulisan & Komunikasi',
  'Documents & PDF': 'Dokumen & PDF',
  'Research & Learning': 'Riset & Belajar',
  'Image & Creativity': 'Gambar & Kreativitas',
  Productivity: 'Produktivitas',
  'Coding & Development': 'Coding & Aplikasi',
  'Data & Analysis': 'Data & Analisis',
  'Voice & Accessibility': 'Suara & Aksesibilitas',
};

function renderSkillIcon(name: string) {
  const cls = 'w-5 h-5';
  switch (name) {
    case 'Layers':
      return <Layers className={cls} />;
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
    case 'Wand2':
      return <Wand2 className={cls} />;
    case 'Briefcase':
      return <Briefcase className={cls} />;
    case 'Languages':
      return <Languages className={cls} />;
    case 'Shapes':
      return <Shapes className={cls} />;
    default:
      return <Shapes className={cls} />;
  }
}

export const SkillsView: React.FC = () => {
  const {
    skills,
    personalSkillsEnabled,
    personalSkillsEligible,
    refreshPersonalSkills,
    setPersonalSkillsEnabled,
    addCustomSkill,
    updateCustomSkill,
    deleteCustomSkill,
    useSkill,
    settings,
    toggleNawakClone,
    tasks,
    activeLanguage,
    reducedMotion,
    navigate,
    setActiveTaskId,
  } = useApp();

  const t = COPY[activeLanguage];
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedSkill, setSelectedSkill] = useState<SkillItem | null>(null);
  const [addSkillModalOpen, setAddSkillModalOpen] = useState(false);
  const [skillName, setSkillName] = useState('');
  const [skillHandle, setSkillHandle] = useState('');
  const [handleEditedManually, setHandleEditedManually] = useState(false);
  const [skillCategory, setSkillCategory] = useState<SkillCategory>('Productivity');
  const [skillDescription, setSkillDescription] = useState('');
  const [skillInstruction, setSkillInstruction] = useState('');
  const [editingSkill, setEditingSkill] = useState<SkillItem | null>(null);
  const [savingSkill, setSavingSkill] = useState(false);

  useEffect(() => { void refreshPersonalSkills(); }, [refreshPersonalSkills]);
  const resetAddSkillForm = () => {
    setEditingSkill(null);
    setSkillName('');
    setSkillHandle('');
    setHandleEditedManually(false);
    setSkillCategory('Productivity');
    setSkillDescription('');
    setSkillInstruction('');
  };

  useEffect(() => {
    const onOpenAddSkill = () => {
      resetAddSkillForm();
      setAddSkillModalOpen(true);
    };
    window.addEventListener('nawakai:open-add-skill', onOpenAddSkill);
    return () => window.removeEventListener('nawakai:open-add-skill', onOpenAddSkill);
  }, []);

  useEffect(() => {
    if (!selectedSkill && !addSkillModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (addSkillModalOpen) setAddSkillModalOpen(false);
        else setSelectedSkill(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSkill, addSkillModalOpen]);

  const featuredSkill = useMemo(
    () => skills.find((s) => s.featured || s.id === 'skill-nawak-clone') ?? null,
    [skills]
  );

  const activeCloneTask = useMemo(
    () =>
      tasks.find(
        (tk) =>
          (tk.title.includes('Nawak Clone') || tk.id.startsWith('task-clone-')) &&
          tk.status === 'Running'
      ) ?? null,
    [tasks]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((s) => {
      const catOk = selectedCategory === 'All' || s.category === selectedCategory;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.subSkills?.some((sub) => sub.name.toLowerCase().includes(q)) ?? false);
      return catOk && qOk;
    });
  }, [skills, query, selectedCategory]);

  const showFeaturedBanner = useMemo(() => {
    if (!featuredSkill) return false;
    return filtered.some((s) => s.id === featuredSkill.id);
  }, [featuredSkill, filtered]);

  const regularSkills = useMemo(
    () => filtered.filter((s) => s.id !== featuredSkill?.id),
    [filtered, featuredSkill]
  );

  const skillDetailModal =
    typeof document !== 'undefined'
      ? createPortal(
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
                style={{ backgroundColor: 'rgba(6, 10, 18, 0.62)' }}
                className="fixed inset-0 z-[120] backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
                  transition={
                    reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
                  }
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full sm:max-w-xl max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-start justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-3">
                      <div
                        style={{
                          backgroundColor: 'var(--md-primary-container)',
                          color: 'var(--md-on-primary-container)',
                        }}
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                      >
                        {renderSkillIcon(selectedSkill.iconName)}
                      </div>
                      <div>
                        <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                          {CATEGORY_LABELS[selectedSkill.category] ?? selectedSkill.category} ·{' '}
                          {selectedSkill.personal ? `Pribadi · @${selectedSkill.handle}` : selectedSkill.availability === 'Built-in' ? 'Bawaan' : selectedSkill.availability}
                        </div>
                        <h2 className="font-display font-bold text-lg">{selectedSkill.name}</h2>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSkill(null)}
                      aria-label={t.closeLabel}
                      className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center nawak-row-interactive m3-transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-0.5">
                    <p
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-sm leading-relaxed"
                    >
                      {selectedSkill.fullDescription}
                    </p>

                    {selectedSkill.subSkills && selectedSkill.subSkills.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span
                            style={{ color: 'var(--md-primary)' }}
                            className="text-xs font-bold uppercase tracking-wider"
                          >
                            11 Aspek Panduan Nawak Clone
                          </span>
                          <span
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="text-[11px] font-medium"
                          >
                            {selectedSkill.subSkills.length} modul terintegrasi
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {selectedSkill.subSkills.map((sub, idx) => (
                            <div
                              key={sub.id}
                              style={{
                                backgroundColor: 'var(--md-surface-container)',
                                borderColor: 'var(--md-outline-variant)',
                              }}
                              className="p-2.5 rounded-xl border space-y-0.5"
                            >
                              <div className="flex items-center gap-1.5 text-xs font-semibold">
                                <span
                                  style={{ color: 'var(--md-primary)' }}
                                  className="font-mono text-[11px]"
                                >
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <span>{sub.name}</span>
                              </div>
                              <p
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-[11px] leading-snug"
                              >
                                {sub.summary}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div
                      style={{ backgroundColor: 'var(--md-surface-container)' }}
                      className="p-4 rounded-2xl space-y-1"
                    >
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="text-xs font-medium"
                      >
                        Contoh prompt yang akan dijalankan:
                      </div>
                      <div className="text-sm font-medium">“{selectedSkill.samplePrompt}”</div>
                    </div>
                  </div>

                  {selectedSkill.personal && (
                    <div className="flex flex-wrap gap-2.5 shrink-0">
                      <button type="button" className="min-h-[44px] px-4 rounded-xl border text-sm font-medium inline-flex items-center gap-2"
                        style={{ borderColor: 'var(--md-outline-variant)' }}
                        onClick={() => {
                          setEditingSkill(selectedSkill);
                          setSkillName(selectedSkill.name);
                          setSkillHandle(selectedSkill.handle ?? '');
                          setHandleEditedManually(true);
                          setSkillCategory(selectedSkill.category);
                          setSkillDescription(selectedSkill.shortDescription);
                          setSkillInstruction(selectedSkill.promptInstruction ?? selectedSkill.fullDescription);
                          setSelectedSkill(null);
                          setAddSkillModalOpen(true);
                        }}>
                        <Pencil className="w-4 h-4" /> Edit
                      </button>
                      <button type="button" className="min-h-[44px] px-4 rounded-xl border text-sm font-medium"
                        style={{ borderColor: 'var(--md-outline-variant)' }}
                        onClick={async () => {
                          const ok = await updateCustomSkill(selectedSkill.id, {
                            name: selectedSkill.name, handle: selectedSkill.handle ?? '',
                            category: selectedSkill.category, shortDescription: selectedSkill.shortDescription,
                            promptInstruction: selectedSkill.promptInstruction ?? selectedSkill.fullDescription,
                            enabled: selectedSkill.enabled === false,
                          });
                          if (ok) setSelectedSkill(null);
                        }}>
                        {selectedSkill.enabled === false ? 'Aktifkan skill' : 'Nonaktifkan skill'}
                      </button>
                      <button type="button" className="min-h-[44px] px-4 rounded-xl border text-sm font-medium inline-flex items-center gap-2"
                        style={{ borderColor: 'var(--md-outline-variant)', color: 'var(--md-error)' }}
                        onClick={async () => { if (await deleteCustomSkill(selectedSkill.id)) setSelectedSkill(null); }}>
                        <Trash2 className="w-4 h-4" /> Hapus
                      </button>
                    </div>
                  )}
                  <div className="flex justify-end gap-2.5 pt-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedSkill(null)}
                      style={{
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[44px] px-4 rounded-xl border text-sm font-medium nawak-row-interactive"
                    >
                      {t.closeLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedSkill;
                        setSelectedSkill(null);
                        useSkill(target);
                      }}
                      style={{
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="min-h-[44px] px-5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 m3-transition m3-pressable"
                    >
                      <span>
                        {selectedSkill.id === 'skill-nawak-clone'
                          ? 'Jalankan Nawak Clone'
                          : 'Gunakan Skill'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  const addSkillModal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {addSkillModalOpen && (
              <motion.div
                key="add-skill-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setAddSkillModalOpen(false);
                }}
                style={{ backgroundColor: 'rgba(6, 10, 18, 0.62)' }}
                className="fixed inset-0 z-[120] backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
              >
                <motion.form
                  initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
                  transition={
                    reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
                  }
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!skillName.trim() || savingSkill) return;
                    setSavingSkill(true);
                    const payload = {
                      name: skillName, handle: skillHandle, category: skillCategory,
                      shortDescription: skillDescription, promptInstruction: skillInstruction,
                    };
                    const ok = editingSkill
                      ? await updateCustomSkill(editingSkill.id, { ...payload, enabled: editingSkill.enabled })
                      : Boolean(await addCustomSkill(payload));
                    setSavingSkill(false);
                    if (!ok) return;
                    setAddSkillModalOpen(false);
                    resetAddSkillForm();
                  }}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] border p-5 sm:p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between gap-3 shrink-0">
                    <h2 className="font-display font-bold text-lg">{editingSkill ? 'Edit Skill Pribadi' : 'Tambah Skill Pribadi'}</h2>
                    <button
                      type="button"
                      onClick={() => setAddSkillModalOpen(false)}
                      aria-label={t.closeLabel}
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive m3-transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto space-y-3.5 pr-0.5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">Nama Skill</label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={skillName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSkillName(val);
                          if (!handleEditedManually) {
                            const slug = val
                              .trim()
                              .toLowerCase()
                              .replace(/[^a-z0-9\s-_]/g, '')
                              .replace(/\s+/g, '-')
                              .replace(/-+/g, '-')
                              .replace(/^-+|-+$/g, '');
                            setSkillHandle(slug);
                          }
                        }}
                        placeholder="Contoh: Ringkas Meeting"
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          borderColor: 'var(--md-outline-variant)',
                          color: 'var(--md-on-surface)',
                        }}
                        className="w-full min-h-[44px] px-3.5 rounded-2xl border text-sm focus:outline-none focus:border-[var(--md-primary)]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">Handle @mention</label>
                      <div
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          borderColor: 'var(--md-outline-variant)',
                        }}
                        className="flex items-center min-h-[44px] px-3.5 rounded-2xl border focus-within:border-[var(--md-primary)]"
                      >
                        <span
                          style={{ color: 'var(--md-primary)' }}
                          className="text-sm font-mono font-semibold mr-1"
                        >
                          @
                        </span>
                        <input
                          type="text"
                          value={skillHandle}
                          onChange={(e) => {
                            setHandleEditedManually(true);
                            setSkillHandle(
                              e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '-')
                            );
                          }}
                          placeholder="ringkas-meeting"
                          style={{ color: 'var(--md-on-surface)' }}
                          className="w-full bg-transparent text-sm font-mono focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">Kategori</label>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.filter((c): c is SkillCategory => c !== 'All').map((cat) => {
                          const active = skillCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setSkillCategory(cat)}
                              style={
                                active
                                  ? {
                                      backgroundColor: 'var(--md-primary)',
                                      color: 'var(--md-on-primary)',
                                      borderColor: 'var(--md-primary)',
                                    }
                                  : {
                                      backgroundColor: 'var(--md-surface-container)',
                                      borderColor: 'var(--md-outline-variant)',
                                      color: 'var(--md-on-surface-variant)',
                                    }
                              }
                              className="min-h-[34px] px-3 rounded-xl border text-xs font-medium m3-transition"
                            >
                              {CATEGORY_LABELS[cat] ?? cat}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">Deskripsi Singkat</label>
                      <input
                        type="text"
                        value={skillDescription}
                        onChange={(e) => setSkillDescription(e.target.value)}
                        placeholder="Ringkas catatan rapat menjadi poin & action items."
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          borderColor: 'var(--md-outline-variant)',
                          color: 'var(--md-on-surface)',
                        }}
                        className="w-full min-h-[44px] px-3.5 rounded-2xl border text-sm focus:outline-none focus:border-[var(--md-primary)]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">
                        Instruksi / Prompt Skill
                      </label>
                      <textarea
                        rows={3}
                        enterKeyHint="enter"
                        value={skillInstruction}
                        onChange={(e) => setSkillInstruction(e.target.value)}
                        placeholder="Ekstrak keputusan utama, PIC, tenggat waktu, dan daftar tindak lanjut secara rapi..."
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          borderColor: 'var(--md-outline-variant)',
                          color: 'var(--md-on-surface)',
                        }}
                        className="w-full px-3.5 py-2.5 rounded-2xl border text-sm resize-none focus:outline-none focus:border-[var(--md-primary)]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2.5 pt-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAddSkillModalOpen(false)}
                      style={{
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[44px] px-4 rounded-xl border text-sm font-medium nawak-row-interactive"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={!skillName.trim()}
                      style={{
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="min-h-[44px] px-5 rounded-xl text-sm font-semibold disabled:opacity-50 m3-transition m3-pressable hover:opacity-95"
                    >
                      {savingSkill ? 'Menyimpan…' : editingSkill ? 'Simpan Perubahan' : 'Simpan Skill'}
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 nawak-footer-pad space-y-5">
      <div className="space-y-1">
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
          Katalog kapabilitas NawakAi · Terhubung ke Ngobrol, Studio, &amp; Tugas Terpadu
        </p>
        <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {t.navSkills}
        </h1>
      </div>

      <section aria-label="NawakSkill pribadi" style={{ backgroundColor: 'var(--md-surface-container-low)', borderColor: 'var(--md-outline-variant)' }} className="rounded-3xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-base">NawakSkill Pribadi</h2>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs leading-relaxed mt-1">
            {!personalSkillsEligible
              ? 'Hanya untuk akun terdaftar. Tamu tidak bisa membuat atau memakai skill pribadi.'
              : personalSkillsEnabled
                ? 'Aktif. Panggil skillmu di Ngobrol dengan @handle. Jangan isi password, PIN, OTP, NIK, atau token.'
                : 'Nonaktif (opt-in). Aktifkan untuk membuat skill sendiri dan memanggilnya dengan @handle di Ngobrol.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {personalSkillsEnabled && (
            <button type="button" onClick={() => { resetAddSkillForm(); setAddSkillModalOpen(true); }}
              style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 m3-pressable">
              <Plus className="w-4 h-4" /> Tambah
            </button>
          )}
          <button type="button" role="switch" aria-checked={Boolean(personalSkillsEnabled)}
            aria-label="Aktifkan NawakSkill pribadi" disabled={!personalSkillsEligible || personalSkillsEnabled === null}
            onClick={() => void setPersonalSkillsEnabled(!personalSkillsEnabled)}
            style={{ backgroundColor: personalSkillsEnabled ? 'var(--md-primary)' : 'var(--md-surface-container-highest)' }}
            className="w-12 h-7 rounded-full p-1 m3-transition shrink-0 disabled:opacity-50">
            <div style={{ backgroundColor: personalSkillsEnabled ? 'var(--md-on-primary)' : 'var(--md-on-surface-variant)' }}
              className={`w-5 h-5 rounded-full m3-transition ${personalSkillsEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      </section>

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
            placeholder="Cari skill, modul Nawak Clone, atau kategori..."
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
                {CATEGORY_LABELS[cat] ?? cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Highlighted Top Featured Card: Nawak Clone (11-Stage Autonomous Suite) */}
      {showFeaturedBanner && featuredSkill && (
        <section
          aria-label="Skill Unggulan Nawak Clone"
          style={{
            background:
              'linear-gradient(135deg, var(--md-primary-container), var(--md-surface-container-low))',
            borderColor: 'var(--md-primary)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-3xl border-2 p-4 sm:p-6 space-y-4 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs"
              >
                <Layers className="w-6 h-6" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase"
                  >
                    NAWAK CLONE · {featuredSkill.badge || '11 Aspek Panduan'}
                  </span>
                  <span
                    style={{
                      color: settings.nawakCloneEnabled
                        ? 'var(--md-success)'
                        : 'var(--md-on-surface-variant)',
                    }}
                    className="text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {settings.nawakCloneEnabled ? 'Mode Otomatis Aktif' : 'Siap Dijalankan'}
                  </span>
                </div>
                <h2 className="font-display font-bold text-xl tracking-tight">
                  {featuredSkill.name}
                </h2>
                <p
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs sm:text-sm leading-relaxed"
                >
                  {featuredSkill.shortDescription}
                </p>
              </div>
            </div>

            {/* Active Mode Toggle */}
            <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs font-medium"
              >
                Otomatis
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.nawakCloneEnabled}
                aria-label="Aktifkan pipeline otomatis Nawak Clone"
                onClick={() => toggleNawakClone()}
                style={{
                  backgroundColor: settings.nawakCloneEnabled
                    ? 'var(--md-primary)'
                    : 'var(--md-surface-container-highest)',
                }}
                className="w-12 h-7 rounded-full p-1 m3-transition shrink-0"
              >
                <div
                  style={{
                    backgroundColor: settings.nawakCloneEnabled
                      ? 'var(--md-on-primary)'
                      : 'var(--md-on-surface-variant)',
                  }}
                  className={`w-5 h-5 rounded-full m3-transition ${
                    settings.nawakCloneEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Compact 11 Sub-Skill Pipeline Strip */}
          {featuredSkill.subSkills && (
            <div className="flex flex-wrap gap-1.5">
              {featuredSkill.subSkills.map((sub, idx) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSkill(featuredSkill)}
                  style={{
                    backgroundColor:
                      'rgba(var(--md-surface-container-low-rgb), 0.84)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="px-2.5 py-1 rounded-xl border text-[11px] font-medium inline-flex items-center gap-1 hover:border-[var(--md-primary)] m3-transition"
                >
                  <span style={{ color: 'var(--md-primary)' }} className="font-mono font-semibold">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{sub.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Live Background Pipeline Banner when Running */}
          {activeCloneTask && (
            <button
              type="button"
              onClick={() => {
                setActiveTaskId(activeCloneTask.id);
                navigate('tasks');
              }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-primary)',
              }}
              className="w-full p-3 rounded-2xl border flex items-center justify-between gap-3 text-left nawak-row-interactive m3-transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2
                  style={{ color: 'var(--md-primary)' }}
                  className={`w-4 h-4 shrink-0 ${reducedMotion ? '' : 'animate-pulse'}`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">
                    Latar belakang berjalan: {activeCloneTask.title}
                  </div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px]">
                    Tahap {activeCloneTask.planSteps.filter((s) => s.done).length} /{' '}
                    {activeCloneTask.planSteps.length} selesai · Layar tetap bebas digunakan
                  </div>
                </div>
              </div>
              <span
                style={{ color: 'var(--md-primary)' }}
                className="text-xs font-semibold shrink-0 inline-flex items-center gap-1"
              >
                Pantau
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setSelectedSkill(featuredSkill)}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[42px] px-4 rounded-xl border text-xs font-semibold nawak-row-interactive m3-transition m3-pressable"
            >
              Detail 11 Aspek
            </button>
            <button
              type="button"
              onClick={() => useSkill(featuredSkill)}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[42px] px-5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 shadow-xs m3-transition m3-pressable hover:opacity-95"
            >
              <span>Jalankan Nawak Clone</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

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
          {regularSkills.map((sk) => (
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
                          : 'var(--md-primary)',
                    }}
                    className="text-xs font-semibold"
                  >
                    {sk.personal ? (sk.enabled === false ? 'Pribadi · Nonaktif' : `Pribadi · @${sk.handle}`) : sk.availability === 'Built-in' ? 'Bawaan' : sk.availability}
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
                <span className="truncate">{CATEGORY_LABELS[sk.category] ?? sk.category}</span>
                <span style={{ color: 'var(--md-primary)' }} className="font-medium shrink-0 ml-2">
                  Detail
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {skillDetailModal}
      {addSkillModal}
    </div>
  );
};
