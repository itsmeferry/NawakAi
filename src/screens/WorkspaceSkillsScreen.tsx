import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  FileCheck2,
  FolderOpen,
  HardDrive,
  Mail,
  Plus,
  RefreshCw,
  Search,
  StickyNote,
  Terminal,
  X,
} from 'lucide-react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import {
  MemoryEntryItem,
  NawakLauncherPalette,
  SkillModuleItem,
  WorkspaceConnectorItem,
  WorkspaceProjectItem,
} from '../types/nawak';

interface WorkspaceSkillsScreenProps {
  initialTab?: 'skills' | 'workspace' | 'memory';
  palette: NawakLauncherPalette;
  skills: SkillModuleItem[];
  onToggleSkill: (skillId: string) => void;
  onAddSkill: (skill: SkillModuleItem) => void;
  connectors: WorkspaceConnectorItem[];
  onToggleConnector: (id: WorkspaceConnectorItem['id']) => void;
  workspaces: WorkspaceProjectItem[];
  activeWorkspaceId: string;
  onSelectWorkspace: (ws: WorkspaceProjectItem) => void;
  memories: MemoryEntryItem[];
  onSyncMemories: () => void;
  onScopedFilesPicked: (names: string[]) => void;
  onBack: () => void;
}

const CONNECTOR_ICONS: Record<WorkspaceConnectorItem['id'], React.ComponentType<{ className?: string }>> = {
  drive: HardDrive,
  gmail: Mail,
  calendar: Calendar,
  keep: StickyNote,
  termux: Terminal,
};

export const WorkspaceSkillsScreen: React.FC<WorkspaceSkillsScreenProps> = ({
  initialTab = 'skills',
  palette,
  skills,
  onToggleSkill,
  onAddSkill,
  connectors,
  onToggleConnector,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  memories,
  onSyncMemories,
  onScopedFilesPicked,
  onBack,
}) => {
  const [tab, setTab] = useState<'skills' | 'workspace' | 'memory'>(initialTab);
  const [skillFilter, setSkillFilter] = useState<'Semua' | 'Produktivitas' | 'Kreatif' | 'Dev'>('Semua');
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newInstruction, setNewInstruction] = useState('');
  const [newCat, setNewCat] = useState<'Produktivitas' | 'Kreatif' | 'Dev'>('Produktivitas');
  const [pickedFiles, setPickedFiles] = useState<string[]>([]);
  const scopedPickerRef = useRef<HTMLInputElement | null>(null);

  const activeSkillsCount = skills.filter((s) => s.active).length;
  const q = search.trim().toLowerCase();

  const filteredSkills = skills.filter((s) => {
    const matchFilter =
      skillFilter === 'Semua'
        ? true
        : skillFilter === 'Dev'
          ? s.category === 'Dev' || s.category === 'Coding'
          : s.category === skillFilter;
    const matchQuery =
      !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
    return matchFilter && matchQuery;
  });

  const filteredConnectors = connectors.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.detail.toLowerCase().includes(q)
  );

  const filteredMemories = memories.filter(
    (m) => !q || m.title.toLowerCase().includes(q) || m.items.toLowerCase().includes(q)
  );

  const handleCreateSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newInstruction.trim()) return;
    onAddSkill({
      id: `sk-${Date.now()}`,
      name: newName.trim(),
      description: newDesc.trim() || 'Skill kustom Workspace NawakAi.',
      category: newCat,
      badge: 'Kustom',
      active: true,
      instruction: newInstruction.trim(),
    });
    setNewName('');
    setNewDesc('');
    setNewInstruction('');
    setShowAddModal(false);
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []).map((f) => f.name);
    if (list.length > 0) {
      setPickedFiles((prev) => [...list, ...prev].slice(0, 5));
      onScopedFilesPicked(list);
    }
    e.target.value = '';
  };

  return (
    <div className="mx-auto w-full max-w-[740px] space-y-4 pb-8">
      <input
        ref={scopedPickerRef}
        type="file"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* Mockup 07 Top Header: ← | Workspace & Skills + subtitle | + Skill */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-[var(--nawak-text)]">
              Workspace &amp; Skills
            </h1>
            <p className="truncate text-xs text-[var(--nawak-text-muted)] tabular-nums">
              {activeSkillsCount} skill aktif · Terhubung ke Google
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-bold text-[var(--nawak-on-primary)] shadow-xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Skill</span>
        </button>
      </div>

      {/* Segmented Pill Tab (Skills | Workspace | Memori) */}
      <div
        role="tablist"
        aria-label="Tab Workspace dan Skills"
        className="grid grid-cols-3 gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-1"
      >
        {([
          { id: 'skills', label: 'Skills' },
          { id: 'workspace', label: 'Workspace' },
          { id: 'memory', label: 'Memori' },
        ] as const).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] rounded-full text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow-xs'
                  : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nawak-text-muted)]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari skill, koneksi Workspace, atau memori..."
          className="min-h-[44px] w-full rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] pl-11 pr-4 text-xs text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:border-[var(--nawak-primary)] focus:outline-none"
        />
      </div>

      {/* Tab 1: Skills */}
      {tab === 'skills' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(['Semua', 'Produktivitas', 'Kreatif', 'Dev'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSkillFilter(cat)}
                className={`min-h-[34px] rounded-full border px-4 text-xs font-semibold transition cursor-pointer ${
                  skillFilter === cat
                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                    : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredSkills.map((sk) => (
              <div
                key={sk.id}
                className="flex items-center gap-3.5 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-sm font-bold text-[var(--nawak-primary)]">
                  {sk.name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[var(--nawak-text)]">{sk.name}</span>
                    {sk.badge && (
                      <span className="rounded-full bg-[var(--nawak-primary-container)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--nawak-on-primary-container)]">
                        {sk.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                    {sk.description}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sk.active}
                  onClick={() => onToggleSkill(sk.id)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
                    sk.active ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      sk.active ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Workspace (Scoped Picker + Connectors + Active Project) */}
      {tab === 'workspace' && (
        <div className="space-y-3">
          {/* Android 17 Scoped Picker Hero Card (Mockup 07.2) */}
          <button
            type="button"
            onClick={() => scopedPickerRef.current?.click()}
            className="flex w-full items-center gap-3.5 rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-xs">
              <NawakMascotAvatar size={38} palette={palette} expression="proud" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-[var(--nawak-text)]">
                Android 17 Scoped Picker
              </div>
              <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
                NawakAi hanya membaca file &amp; folder yang kamu pilih secara eksplisit.
              </p>
            </div>
            <FolderOpen className="h-5 w-5 shrink-0 text-[var(--nawak-primary)]" />
          </button>

          {pickedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 px-1">
              {pickedFiles.map((fname) => (
                <span
                  key={fname}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 py-1 text-xs font-medium text-[var(--nawak-text)]"
                >
                  <FileCheck2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>{fname}</span>
                </span>
              ))}
            </div>
          )}

          {/* Google Workspace & Termux Connectors */}
          <div className="space-y-2.5">
            {filteredConnectors.map((conn) => {
              const Icon = CONNECTOR_ICONS[conn.id];
              return (
                <div
                  key={conn.id}
                  className="flex items-center gap-3.5 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-primary)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[var(--nawak-text)]">{conn.name}</div>
                    <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">{conn.detail}</p>
                    <div
                      className={`mt-1 text-[11px] font-semibold ${
                        conn.connected
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[var(--nawak-primary)]'
                      }`}
                    >
                      ● {conn.connected ? conn.scope : 'Belum aktif · Perlu Izin Lokal'}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={conn.connected}
                    onClick={() => onToggleConnector(conn.id)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
                      conn.connected ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                        conn.connected ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Workspace Project Switcher */}
          <div className="space-y-2 pt-2">
            <div className="px-1 text-xs font-bold text-[var(--nawak-text-muted)]">
              Proyek Workspace Aktif
            </div>
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                type="button"
                onClick={() => onSelectWorkspace(ws)}
                className={`w-full rounded-[22px] border p-3.5 text-left transition cursor-pointer ${
                  ws.id === activeWorkspaceId
                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)]'
                    : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--nawak-text)]">{ws.name}</span>
                  <span className="font-semibold text-[var(--nawak-primary)]">
                    {ws.id === activeWorkspaceId ? 'Aktif Dipilih' : ws.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--nawak-text-muted)]">{ws.brief}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Memori (Long-Term Memory & Sync) */}
      {tab === 'memory' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4">
            <div>
              <div className="text-sm font-bold text-[var(--nawak-text)]">
                Memori Jangka Panjang NawakAi
              </div>
              <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
                Tersimpan aman di Google Drive pribadi
              </p>
            </div>
            <button
              type="button"
              onClick={onSyncMemories}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--nawak-primary-container)] px-4 text-xs font-bold text-[var(--nawak-on-primary-container)] hover:brightness-95 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sync</span>
            </button>
          </div>

          {filteredMemories.map((mem) => (
            <div
              key={mem.id}
              className="rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--nawak-text)]">{mem.title}</span>
                <span className="text-[11px] font-semibold text-[var(--nawak-primary)]">
                  {mem.updated}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--nawak-text-muted)]">{mem.items}</p>
            </div>
          ))}
        </div>
      )}

      {/* Create Custom Skill Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Skill Kustom"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateSkill}
            className="w-full max-w-md space-y-3.5 rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--nawak-text)]">Tambah Custom Skill</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama skill (mis. Review PR Compose)"
              required
              className="min-h-[42px] w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-sm text-[var(--nawak-text)] focus:outline-none"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Deskripsi singkat"
              className="min-h-[42px] w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-sm text-[var(--nawak-text)] focus:outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              {(['Produktivitas', 'Kreatif', 'Dev'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewCat(cat)}
                  className={`min-h-[36px] rounded-xl border text-xs font-semibold cursor-pointer ${
                    newCat === cat
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <textarea
              value={newInstruction}
              onChange={(e) => setNewInstruction(e.target.value)}
              rows={3}
              required
              placeholder="Instruksi sistem yang disuntikkan ke AI..."
              className="w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3 text-xs text-[var(--nawak-text)] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-full bg-[var(--nawak-primary)] text-xs font-bold text-[var(--nawak-on-primary)] cursor-pointer"
            >
              Simpan Skill ke Workspace
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
