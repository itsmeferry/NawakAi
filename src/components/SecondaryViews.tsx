import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Download,
  Loader2,
  Pin,
  Plus,
  RefreshCw,
  Share2,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { NAWAK_APP_VERSION } from '../lib/appVersion';
import {
  DEFAULT_SAVED_PROMPTS,
  EXPRESSION_OPTIONS,
  NawakStrings,
  PALETTE_OPTIONS,
  PERSONALITY_OPTIONS,
} from '../lib/nawakStrings';
import {
  ApkCheckResult,
  ApkDownloadProgress,
  checkForLatestApkRelease,
  downloadApkWithProgress,
  loadAutoCheckApkPref,
  loadCachedApkCheck,
  saveAutoCheckApkPref,
  triggerApkInstall,
} from '../services/apkUpdateService';
import {
  ConversationItem,
  HistoryFilter,
  LanguageCode,
  NawakDestination,
  NawakExpression,
  NawakLauncherPalette,
  NawakSurfaceStyle,
  NawakThemeMode,
  OmniBrainStatusResponse,
  PersonalityMode,
  SavedPromptItem,
  SkillModuleItem,
  VoiceOrbThemeKey,
  WorkspaceProjectItem,
} from '../types/nawak';
import { ApkUpdateModal } from './ApkUpdateModal';
import { NawakMascotAvatar } from './NawakMascotAvatar';
import { PWAInstallButton } from './PWAControls';

/* -------------------- 1. Workspace View -------------------- */

interface WorkspaceViewProps {
  workspaces: WorkspaceProjectItem[];
  activeWorkspaceId: string;
  onSelectWorkspace: (ws: WorkspaceProjectItem) => void;
  onAddWorkspace: (ws: WorkspaceProjectItem) => void;
  onRunSavedPrompt: (tpl: SavedPromptItem) => void;
}

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onAddWorkspace,
  onRunSavedPrompt,
}) => {
  const [showNewForm, setShowNewForm] = useState(false);
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [brief, setBrief] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !brief.trim()) return;
    const item: WorkspaceProjectItem = {
      id: `ws-${Date.now()}`,
      name: name.trim(),
      subtitle: subtitle.trim() || 'Proyek Kustom',
      status: 'Aktif',
      brief: brief.trim(),
      paletteBadge: 'Nebula Lavender',
    };
    onAddWorkspace(item);
    setName('');
    setSubtitle('');
    setBrief('');
    setShowNewForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--nawak-text)]">Workspace</h1>
          <p className="mt-1 text-sm text-[var(--nawak-text-muted)]">
            {workspaces.length} Proyek Aktif · Tersimpan di perangkat
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 py-2 text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Proyek Baru</span>
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3"
        >
          <div className="text-sm font-semibold text-[var(--nawak-text)]">Tambah Proyek Workspace</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama proyek (mis. Katalog Produk)"
              required
              className="min-h-[42px] rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
            />
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Subjudul (mis. Desain & Konten)"
              className="min-h-[42px] rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
            />
          </div>
          <textarea
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="Ringkasan konteks proyek untuk disuntikkan ke sesi obrolan..."
            rows={2}
            required
            className="w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-3.5 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="min-h-[40px] rounded-full px-4 text-xs font-medium text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-full bg-[var(--nawak-primary)] px-5 text-xs font-semibold text-[var(--nawak-on-primary)] cursor-pointer"
            >
              Simpan Proyek
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {workspaces.map((ws) => {
          const selected = ws.id === activeWorkspaceId;
          return (
            <button
              key={ws.id}
              type="button"
              onClick={() => onSelectWorkspace(ws)}
              className={`w-full rounded-3xl border p-4 text-left transition cursor-pointer ${
                selected
                  ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)] shadow-sm'
                  : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] hover:bg-[var(--nawak-surface)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-semibold text-[var(--nawak-text)]">{ws.name}</span>
                <span className="text-xs font-semibold text-[var(--nawak-primary)]">
                  {selected ? 'Dipilih · ' : ''}
                  {ws.status}
                </span>
              </div>
              <div className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
                {ws.subtitle} · {ws.paletteBadge}
              </div>
              <p className="mt-2 text-sm text-[var(--nawak-text)]">{ws.brief}</p>
            </button>
          );
        })}
      </div>

      <section className="space-y-3 pt-2">
        <h2 className="text-lg font-bold text-[var(--nawak-text)]">
          Prompt Tersimpan & Template
        </h2>
        <div className="space-y-3">
          {DEFAULT_SAVED_PROMPTS.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col gap-3 rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[var(--nawak-text)]">{tpl.title}</div>
                <p className="mt-0.5 truncate text-xs text-[var(--nawak-text-muted)]">{tpl.prompt}</p>
              </div>
              <button
                type="button"
                onClick={() => onRunSavedPrompt(tpl)}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 py-2 text-xs font-semibold text-[var(--nawak-on-primary)] transition hover:opacity-90 whitespace-nowrap cursor-pointer"
              >
                <span>Jalankan di Studio</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

/* -------------------- 2. Explore Skills View -------------------- */

interface SkillsViewProps {
  skills: SkillModuleItem[];
  onToggleSkill: (skillId: string) => void;
  onAddSkill: (skill: SkillModuleItem) => void;
}

export const SkillsView: React.FC<SkillsViewProps> = ({
  skills,
  onToggleSkill,
  onAddSkill,
}) => {
  const [filter, setFilter] = useState<'Semua' | 'Aktif' | 'Coding' | 'Kreatif'>('Semua');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [instruction, setInstruction] = useState('');
  const [category, setCategory] = useState<'Coding' | 'Kreatif' | 'Produktivitas'>('Kreatif');

  const activeCount = skills.filter((s) => s.active).length;

  const filtered = skills.filter((s) => {
    if (filter === 'Aktif') return s.active;
    if (filter === 'Coding' || filter === 'Kreatif') return s.category === filter;
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !instruction.trim()) return;
    onAddSkill({
      id: `sk-${Date.now()}`,
      name: name.trim(),
      description: desc.trim() || instruction.trim(),
      category,
      active: true,
      instruction: instruction.trim(),
    });
    setName('');
    setDesc('');
    setInstruction('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--nawak-text)]">
            Workspace Skills
          </h1>
          <p className="mt-1 text-sm text-[var(--nawak-text-muted)] tabular-nums">
            {activeCount} skill aktif disuntikkan ke konteks Obrolan & Studio
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 py-2 text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Skill Baru</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-[var(--nawak-surface-container)] p-1">
        {(['Semua', 'Aktif', 'Coding', 'Kreatif'] as const).map((tab) => {
          const selected = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                selected
                  ? 'bg-[var(--nawak-surface)] text-[var(--nawak-primary)] shadow-xs'
                  : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
              }`}
            >
              {tab === 'Aktif' ? `Aktif (${activeCount})` : tab}
            </button>
          );
        })}
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama skill"
              required
              className="min-h-[42px] rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as 'Coding' | 'Kreatif' | 'Produktivitas')
              }
              className="min-h-[42px] rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
            >
              <option value="Kreatif">Kreatif</option>
              <option value="Coding">Coding</option>
              <option value="Produktivitas">Produktivitas</option>
            </select>
          </div>
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Deskripsi singkat"
            className="min-h-[42px] w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
          />
          <textarea
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Instruksi sistem untuk skill ini..."
            rows={2}
            required
            className="w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-3.5 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="min-h-[40px] rounded-full px-4 text-xs font-medium text-[var(--nawak-text-muted)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-full bg-[var(--nawak-primary)] px-5 text-xs font-semibold text-[var(--nawak-on-primary)] cursor-pointer"
            >
              Tambah Skill
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {filtered.map((skill) => (
          <div
            key={skill.id}
            className={`flex items-center justify-between gap-4 rounded-3xl border p-4 transition ${
              skill.active
                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)]'
                : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-[var(--nawak-text-muted)]">
                <span>{skill.category}</span>
                <span aria-hidden="true">·</span>
                <span>{skill.active ? 'Aktif' : 'Nonaktif'}</span>
              </div>
              <h3 className="mt-0.5 text-sm font-semibold text-[var(--nawak-text)]">{skill.name}</h3>
              <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">{skill.description}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={skill.active}
              aria-label={`Toggle ${skill.name}`}
              onClick={() => onToggleSkill(skill.id)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                skill.active ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  skill.active ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------------------- 3. OmniBrain View -------------------- */

interface OmniBrainViewProps {
  customGatewayUrl: string;
  onChangeCustomGatewayUrl: (url: string) => void;
}

export const OmniBrainView: React.FC<OmniBrainViewProps> = ({
  customGatewayUrl,
  onChangeCustomGatewayUrl,
}) => {
  const [status, setStatus] = useState<OmniBrainStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [probing, setProbing] = useState(false);
  const [probeMessage, setProbeMessage] = useState<string | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/omnibrain/status');
      if (res.ok) {
        const data = (await res.json()) as OmniBrainStatusResponse;
        setStatus(data);
      }
    } catch {
      setProbeMessage('Tidak dapat terhubung ke server OmniBrain.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  const handleRotate = async () => {
    setRotating(true);
    try {
      const res = await fetch('/api/omnibrain/reset-circuit', { method: 'POST' });
      if (res.ok) {
        await fetchStatus();
      }
    } catch {
      setProbeMessage('Gagal merotasi circuit breaker saat luring.');
    } finally {
      setRotating(false);
    }
  };

  const handleProbe = async () => {
    if (!customGatewayUrl.trim()) return;
    setProbing(true);
    setProbeMessage(null);
    try {
      const res = await fetch('/api/omnibrain/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: customGatewayUrl.trim() }),
      });
      const raw = await res.text();
      let data: { ok?: boolean; message?: string; error?: string } = {};
      try {
        data = JSON.parse(raw) as { ok?: boolean; message?: string; error?: string };
      } catch {
        data = { ok: false, error: `HTTP ${res.status} dari gateway.` };
      }
      setProbeMessage(data.ok ? data.message ?? 'Terhubung' : data.error ?? 'Gagal terhubung');
    } catch {
      setProbeMessage('Gagal menghubungi server lokal.');
    } finally {
      setProbing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--nawak-text)]">OmniBrain</h1>
          <p className="mt-1 text-sm text-[var(--nawak-text-muted)]">
            {status?.gateway ?? 'agent-itsmefsw gateway & NawakAi Server Bridge'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchStatus()}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 py-2 text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </button>
      </div>

      {/* Live Telemetry Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4">
          <div className="text-xs text-[var(--nawak-text-muted)]">Circuit Breaker</div>
          <div className="mt-1 font-mono text-base font-bold text-[var(--nawak-primary)] tabular-nums">
            {status?.circuitState ?? 'CLOSED'}
          </div>
        </div>
        <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4">
          <div className="text-xs text-[var(--nawak-text-muted)]">Rata-rata Latensi</div>
          <div className="mt-1 font-mono text-base font-bold text-[var(--nawak-text)] tabular-nums">
            {status?.avgLatencyMs ?? 142} ms
          </div>
        </div>
        <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4">
          <div className="text-xs text-[var(--nawak-text-muted)]">Skor Auto-Combo</div>
          <div className="mt-1 font-mono text-base font-bold text-[var(--nawak-text)] tabular-nums">
            {status?.comboScore ?? 0.94}
          </div>
        </div>
        <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4">
          <div className="text-xs text-[var(--nawak-text-muted)]">MCP Tools</div>
          <div className="mt-1 font-mono text-base font-bold text-[var(--nawak-text)] tabular-nums">
            {status?.mcpToolsCount ?? 25} aktif
          </div>
        </div>
      </div>

      {/* Auto-Combo 6-Factor Formula & Route Control */}
      <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--nawak-text)]">
              Auto-Combo 6-Factor Routing
            </h2>
            <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
              Jalur aktif: {status?.activeRoute ?? 'Primary · Gemini Hydrogen'}
            </p>
          </div>
          <button
            type="button"
            disabled={rotating}
            onClick={() => void handleRotate()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 py-1.5 text-xs font-semibold text-[var(--nawak-on-primary)] cursor-pointer"
          >
            {rotating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            <span>Putar Rute</span>
          </button>
        </div>

        <p className="font-mono text-xs text-[var(--nawak-text-muted)]">
          0.25(Health) + 0.20(Quota) + 0.20(CostInv) + 0.15(LatencyInv) + 0.10(TaskFit) + 0.10(Stability)
        </p>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--nawak-border)]">
          <div
            className="h-full rounded-full bg-[var(--nawak-primary)] transition-all"
            style={{ width: `${Math.round((status?.comboScore ?? 0.94) * 100)}%` }}
          />
        </div>
      </div>

      {/* External HTTPS Gateway Probe */}
      <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--nawak-text)]">
          Cek Gateway OmniRoute Eksternal (Opsional)
        </h2>
        <p className="text-xs text-[var(--nawak-text-muted)]">
          Masukkan URL HTTPS publik node agent-itsmefsw untuk memeriksa endpoint /api/health.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="url"
            value={customGatewayUrl}
            onChange={(e) => onChangeCustomGatewayUrl(e.target.value)}
            placeholder="https://gateway-kamu.example.com"
            className="min-h-[44px] flex-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
          />
          <button
            type="button"
            disabled={probing || !customGatewayUrl.trim()}
            onClick={() => void handleProbe()}
            className="min-h-[44px] shrink-0 rounded-full bg-[var(--nawak-primary)] px-5 text-xs font-semibold text-[var(--nawak-on-primary)] disabled:opacity-50 cursor-pointer"
          >
            {probing ? 'Mengecek...' : 'Cek Koneksi'}
          </button>
        </div>
        {probeMessage && (
          <p className="text-xs font-medium text-[var(--nawak-text)]">{probeMessage}</p>
        )}
      </div>

      {/* Recent Telemetry Events */}
      {status && status.recentEvents.length > 0 && (
        <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 space-y-2">
          <h2 className="text-sm font-bold text-[var(--nawak-text)]">Log Permintaan Terakhir</h2>
          <div className="divide-y divide-[var(--nawak-border)]">
            {status.recentEvents.slice(0, 6).map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <div className="truncate font-mono text-[var(--nawak-text)]">
                  {ev.endpoint} · {ev.model}
                </div>
                <div className="shrink-0 font-mono text-[var(--nawak-text-muted)] tabular-nums">
                  {ev.ok ? 'OK' : 'ERR'} · {ev.latencyMs}ms
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------- 4. History View -------------------- */

interface HistoryViewProps {
  conversations: ConversationItem[];
  query: string;
  onQueryChange: (q: string) => void;
  filter: HistoryFilter;
  onFilterChange: (f: HistoryFilter) => void;
  onOpenConversation: (conv: ConversationItem) => void;
  onTogglePin: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onNewChat: () => void;
  strings: NawakStrings;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  conversations,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  onOpenConversation,
  onTogglePin,
  onDeleteConversation,
  onNewChat,
  strings,
}) => {
  const q = query.trim().toLowerCase();
  const filtered = conversations
    .filter((c) => {
      const matchesType =
        filter === 'semua'
          ? true
          : filter === 'obrolan'
            ? c.mode === 'obrolan'
            : filter === 'studio'
              ? c.mode === 'studio'
              : c.pinned;
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--nawak-text)]">History</h1>
        <button
          type="button"
          onClick={onNewChat}
          className="min-h-[42px] rounded-full bg-[var(--nawak-primary)] px-4 py-2 text-xs font-semibold text-[var(--nawak-on-primary)] cursor-pointer"
        >
          + {strings.newChat}
        </button>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder={strings.searchHistoryPlaceholder}
        className="min-h-[44px] w-full rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
      />

      <div className="inline-flex gap-1 rounded-2xl bg-[var(--nawak-surface-container)] p-1">
        {(['semua', 'obrolan', 'studio', 'pin'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => onFilterChange(f)}
            className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold capitalize cursor-pointer ${
              filter === f
                ? 'bg-[var(--nawak-surface)] text-[var(--nawak-primary)] shadow-xs'
                : 'text-[var(--nawak-text-muted)]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filtered.map((conv) => (
          <div
            key={conv.id}
            className="flex items-center justify-between gap-3 rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4"
          >
            <button
              type="button"
              onClick={() => onOpenConversation(conv)}
              className="min-w-0 flex-1 text-left cursor-pointer"
            >
              <div className="truncate text-sm font-semibold text-[var(--nawak-text)]">
                {conv.title}
              </div>
              <div className="mt-0.5 text-xs text-[var(--nawak-text-muted)] tabular-nums">
                {conv.mode === 'studio' ? 'Studio' : 'Obrolan'} · {conv.messages.length} pesan ·{' '}
                {conv.bucket}
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => onTogglePin(conv.id)}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-[var(--nawak-surface-container)] cursor-pointer ${
                  conv.pinned ? 'text-[var(--nawak-primary)]' : 'text-[var(--nawak-text-muted)]'
                }`}
                aria-label={conv.pinned ? 'Lepas pin' : 'Pin percakapan'}
              >
                <Pin className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteConversation(conv.id)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                aria-label="Hapus percakapan"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-6 text-center text-sm text-[var(--nawak-text-muted)]">
            Belum ada riwayat percakapan yang sesuai.
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------- 5. Settings View -------------------- */

interface SettingsViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  palette: NawakLauncherPalette;
  onPaletteChange: (p: NawakLauncherPalette) => void;
  expression: NawakExpression;
  onExpressionChange: (expr: NawakExpression) => void;
  voiceOrbTheme: VoiceOrbThemeKey;
  onVoiceOrbThemeChange: (theme: VoiceOrbThemeKey) => void;
  themeMode: NawakThemeMode;
  onThemeModeChange: (m: NawakThemeMode) => void;
  surfaceStyle: NawakSurfaceStyle;
  onSurfaceStyleChange: (s: NawakSurfaceStyle) => void;
  personality: PersonalityMode;
  onPersonalityChange: (p: PersonalityMode) => void;
  onOpenDestination: (dest: NawakDestination) => void;
  onShowOnboarding: () => void;
  onHandoffShare: () => void;
  strings: NawakStrings;
}

const ORB_THEME_OPTIONS: Array<{
  id: VoiceOrbThemeKey;
  label: string;
  swatch: string;
}> = [
  { id: 'auto', label: 'Ikuti Palet', swatch: 'linear-gradient(135deg, #B78DF2, #EC4899)' },
  { id: 'lavenderIndigo', label: 'Lavender', swatch: 'linear-gradient(135deg, #B78DF2, #6366F1)' },
  { id: 'deepVioletBlue', label: 'Deep Violet', swatch: 'linear-gradient(135deg, #6863F2, #150259)' },
  { id: 'goldenrodAmber', label: 'Goldenrod', swatch: 'linear-gradient(135deg, #FBBF24, #8C4E03)' },
  { id: 'neonNebula', label: 'Neon Nebula', swatch: 'linear-gradient(135deg, #C084FC, #38BDF8)' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  onLanguageChange,
  palette,
  onPaletteChange,
  expression,
  onExpressionChange,
  voiceOrbTheme,
  onVoiceOrbThemeChange,
  themeMode,
  onThemeModeChange,
  surfaceStyle,
  onSurfaceStyleChange,
  personality,
  onPersonalityChange,
  onOpenDestination,
  onShowOnboarding,
  onHandoffShare,
  strings,
}) => {
  const [autoCheckApk, setAutoCheckApk] = useState<boolean>(() => loadAutoCheckApkPref());
  const [apkModalOpen, setApkModalOpen] = useState(false);
  const [checkingApk, setCheckingApk] = useState(false);
  const [apkCheck, setApkCheck] = useState<ApkCheckResult>(
    () =>
      loadCachedApkCheck() ?? {
        status: 'idle',
        release: null,
        checkedAt: '',
      }
  );
  const [downloadProgress, setDownloadProgress] = useState<ApkDownloadProgress>({
    phase: 'idle',
    percent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBps: 0,
  });
  const downloadAbortRef = useRef<AbortController | null>(null);

  const handleCheckApk = async (openModal = false) => {
    if (checkingApk) return;
    setCheckingApk(true);
    try {
      const res = await checkForLatestApkRelease(NAWAK_APP_VERSION);
      setApkCheck(res);
      if (openModal) setApkModalOpen(true);
    } finally {
      setCheckingApk(false);
    }
  };

  useEffect(() => {
    if (autoCheckApk && apkCheck.status === 'idle') {
      void handleCheckApk(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartApkDownload = async () => {
    const release = apkCheck.release;
    if (!release || downloadProgress.phase === 'downloading') return;
    const ctrl = new AbortController();
    downloadAbortRef.current = ctrl;
    setDownloadProgress({
      phase: 'downloading',
      percent: 0,
      downloadedBytes: 0,
      totalBytes: release.apkSizeBytes,
      speedBps: 0,
      filename: release.apkName,
    });
    try {
      const { objectUrl, filename } = await downloadApkWithProgress(
        release.apkDownloadUrl,
        release.apkSizeBytes,
        release.apkName,
        (prog) => setDownloadProgress(prog),
        ctrl.signal
      );
      triggerApkInstall(objectUrl, filename);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setDownloadProgress({
          phase: 'idle',
          percent: 0,
          downloadedBytes: 0,
          totalBytes: 0,
          speedBps: 0,
        });
        return;
      }
      setDownloadProgress({
        phase: 'error',
        percent: 0,
        downloadedBytes: 0,
        totalBytes: release.apkSizeBytes,
        speedBps: 0,
        filename: release.apkName,
        errorMessage:
          err instanceof Error
            ? err.message
            : 'Gagal mengunduh APK dari GitHub Releases.',
      });
    } finally {
      downloadAbortRef.current = null;
    }
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <NawakMascotAvatar size={44} palette={palette} expression={expression} />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--nawak-text)]">
              {strings.settingsTitle}
            </h1>
            <p className="text-xs text-[var(--nawak-text-muted)] tabular-nums">
              NawakAi v{NAWAK_APP_VERSION} · itsmefsw
            </p>
          </div>
        </div>

        <div className="inline-flex gap-1 rounded-2xl bg-[var(--nawak-surface-container)] p-1">
          {(['id', 'en', 'jv'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onLanguageChange(code)}
              className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold uppercase cursor-pointer ${
                language === code
                  ? 'bg-[var(--nawak-surface)] text-[var(--nawak-primary)] shadow-xs'
                  : 'text-[var(--nawak-text-muted)]'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* 13 Official v3 Launcher Palettes + Material You Dinamis + Theme + Surface */}
      <div className="rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--nawak-text)]">
              Tema &amp; Ikon Launcher v3
            </h2>
            <p className="text-[11px] text-[var(--nawak-text-muted)]">
              13 Palet Resmi 600 DPI + Material You Dinamis · Aktif:{' '}
              {PALETTE_OPTIONS.find((p) => p.id === palette)?.fullName ?? palette}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-7">
          {PALETTE_OPTIONS.map((opt) => {
            const active = palette === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.fullName}
                onClick={() => onPaletteChange(opt.id)}
                className={`flex flex-col items-center gap-1.5 rounded-[20px] px-1.5 py-2.5 transition cursor-pointer ${
                  active
                    ? 'bg-[var(--nawak-surface)] ring-1.5 ring-[var(--nawak-primary)] shadow-xs'
                    : 'hover:bg-[var(--nawak-surface)]/75'
                }`}
              >
                <span
                  className={`relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 transition ${
                    active ? 'border-[var(--nawak-primary)] scale-105' : 'border-[var(--nawak-border)]/70'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${opt.swatch} 0%, ${opt.accent} 100%)`,
                  }}
                >
                  {opt.id === 'dinamis' ? (
                    <NawakMascotAvatar
                      size={32}
                      palette="hyper_lavender"
                      animated={false}
                    />
                  ) : (
                    <NawakMascotAvatar
                      size={32}
                      palette={opt.id}
                      animated={false}
                    />
                  )}
                  {active && (
                    <span className="absolute right-0 bottom-0 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow-xs">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate text-center text-[10.5px] font-semibold leading-tight text-[var(--nawak-text)]">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="inline-flex gap-1 rounded-2xl bg-[var(--nawak-surface)] p-1 border border-[var(--nawak-border)]">
            {([
              { id: 'light', label: 'Terang' },
              { id: 'dark', label: 'Gelap' },
              { id: 'system', label: 'Otomatis' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onThemeModeChange(m.id)}
                className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold cursor-pointer ${
                  themeMode === m.id
                    ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                    : 'text-[var(--nawak-text-muted)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="inline-flex gap-1 rounded-2xl bg-[var(--nawak-surface)] p-1 border border-[var(--nawak-border)]">
            {([
              { id: 'kaca', label: 'Kaca' },
              { id: 'solid', label: 'Solid' },
            ] as const).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSurfaceStyleChange(s.id)}
                className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold cursor-pointer ${
                  surfaceStyle === s.id
                    ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                    : 'text-[var(--nawak-text-muted)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 12 NawakAi Animated Expressions */}
      <div className="rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--nawak-text)]">
              Ekspresi NawakAi (12 Ekspresi · Animated HD)
            </h2>
            <p className="text-[11px] text-[var(--nawak-text-muted)]">
              Otomatis mengikuti palet aktif &amp; konteks obrolan · Aktif:{' '}
              {EXPRESSION_OPTIONS.find((e) => e.id === expression)?.label ?? 'Hopeful'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {EXPRESSION_OPTIONS.map((opt) => {
            const active = expression === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.mood}
                onClick={() => onExpressionChange(opt.id)}
                className={`flex flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 transition cursor-pointer ${
                  active
                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)] shadow-xs'
                    : 'border-[var(--nawak-border)]/70 bg-[var(--nawak-surface)]/55 hover:bg-[var(--nawak-surface)]'
                }`}
              >
                <NawakMascotAvatar size={46} palette={palette} expression={opt.id} animated />
                <span className="text-[11px] font-semibold text-[var(--nawak-text)]">
                  {opt.label}
                </span>
                <span className="line-clamp-1 text-[10px] text-[var(--nawak-text-muted)]">
                  {opt.mood}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Voice Orb 3D Theme Preset */}
      <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[var(--nawak-text)]">
            Tema Voice Orb 3D (NawakLive)
          </h2>
          <p className="text-[11px] text-[var(--nawak-text-muted)]">
            Fibonacci 3D sphere dotted-mesh dengan reaksi FFT bass/mid/treble.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ORB_THEME_OPTIONS.map((opt) => {
            const active = voiceOrbTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onVoiceOrbThemeChange(opt.id)}
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] shadow-xs'
                    : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)]/60 text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ background: opt.swatch }}
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Personality */}
      <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--nawak-text)]">Kepribadian NawakAi</h2>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {PERSONALITY_OPTIONS.map((p) => {
            const active = personality === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onPersonalityChange(p.id)}
                className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)]'
                    : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)]/50 hover:bg-[var(--nawak-surface)]'
                }`}
              >
                <div className="text-xs font-bold text-[var(--nawak-primary)]">{p.label}</div>
                <p className="mt-1 text-xs leading-snug text-[var(--nawak-text-muted)]">{p.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Update APK (Android Release + Auto-Install Bridge) */}
      <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--nawak-text)]">
                Update APK Android
              </h2>
              <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)] tabular-nums">
                {apkCheck.status === 'update-available' && apkCheck.release
                  ? `Rilis baru v${apkCheck.release.version} siap diunduh · Terpasang v${NAWAK_APP_VERSION}`
                  : apkCheck.status === 'up-to-date'
                    ? `Versi terbaru aktif (v${NAWAK_APP_VERSION})`
                    : `Rilis resmi GitHub Releases · v${NAWAK_APP_VERSION}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checkingApk}
              onClick={() => void handleCheckApk(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-high)] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingApk ? 'animate-spin' : ''}`} />
              <span>{checkingApk ? 'Mengecek...' : 'Cek Update APK'}</span>
            </button>

            {apkCheck.release && (
              <button
                type="button"
                onClick={() => setApkModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nawak-on-primary)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {apkCheck.status === 'update-available'
                    ? `Update v${apkCheck.release.version}`
                    : 'Unduh APK'}
                </span>
              </button>
            )}
          </div>
        </div>

        <label className="flex min-h-[36px] items-center justify-between gap-3 border-t border-[var(--nawak-border)]/70 pt-3 cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-[var(--nawak-text)]">
              Cek Rilis APK Otomatis
            </div>
            <div className="text-[11px] text-[var(--nawak-text-muted)]">
              Di aplikasi APK Android, unduhan juga memicu pemasangan otomatis (Auto-Install).
            </div>
          </div>
          <input
            type="checkbox"
            checked={autoCheckApk}
            onChange={(e) => {
              const next = e.target.checked;
              setAutoCheckApk(next);
              saveAutoCheckApkPref(next);
            }}
            className="h-5 w-5 shrink-0 accent-[var(--nawak-primary)] cursor-pointer"
          />
        </label>
      </div>

      {/* Shortcuts & PWA */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => onOpenDestination('omnibrain')}
          className="min-h-[42px] rounded-full bg-[var(--nawak-primary)] px-4 py-2 text-xs font-semibold text-[var(--nawak-on-primary)] cursor-pointer"
        >
          Buka OmniBrain
        </button>
        <button
          type="button"
          onClick={onShowOnboarding}
          className="min-h-[42px] rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 py-2 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
        >
          Tampilkan Onboarding
        </button>
        <button
          type="button"
          onClick={onHandoffShare}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 py-2 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Handoff Sesi</span>
        </button>
        <PWAInstallButton />
      </div>

      <ApkUpdateModal
        open={apkModalOpen}
        onClose={() => setApkModalOpen(false)}
        checkResult={apkCheck}
        checking={checkingApk}
        downloadProgress={downloadProgress}
        onCheckAgain={() => void handleCheckApk(false)}
        onStartDownload={() => void handleStartApkDownload()}
        onCancelDownload={() => downloadAbortRef.current?.abort()}
      />
    </div>
  );
};
