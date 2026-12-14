import React, { useEffect, useState } from 'react';
import { Brain, CheckCircle2, Play, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { getBffBaseUrl } from '../services/bffClient';

interface MemoryItem {
  id: string;
  content: string;
  category: string;
}

interface AuditCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn';
  detail: string;
}

interface EvalReport {
  total: number;
  passed: number;
  scorePercent: number;
  allGreen: boolean;
}

export const AgentPrivacyToolsCard: React.FC = () => {
  const [memoryEnabled, setMemoryEnabled] = useState(false);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [newMemory, setNewMemory] = useState('');
  const [evalReport, setEvalReport] = useState<EvalReport | null>(null);
  const [auditChecks, setAuditChecks] = useState<AuditCheck[] | null>(null);
  const [busy, setBusy] = useState(false);

  const loadMemory = async () => {
    try {
      const res = await fetch(`${getBffBaseUrl()}/memory`);
      if (!res.ok) return;
      const json = (await res.json()) as { enabled: boolean; items: MemoryItem[] };
      setMemoryEnabled(Boolean(json.enabled));
      setMemories(Array.isArray(json.items) ? json.items : []);
    } catch {
      // Ignore offline error
    }
  };

  useEffect(() => {
    void loadMemory();
  }, []);

  const toggleConsent = async () => {
    const next = !memoryEnabled;
    try {
      const res = await fetch(`${getBffBaseUrl()}/memory/consent`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: next }),
      });
      if (res.ok) setMemoryEnabled(next);
    } catch {
      // Ignore offline error
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemory.trim() || !memoryEnabled) return;
    try {
      const res = await fetch(`${getBffBaseUrl()}/memory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newMemory.trim(), category: 'preference' }),
      });
      if (res.ok) {
        setNewMemory('');
        await loadMemory();
      }
    } catch {
      // Ignore
    }
  };

  const handleDeleteMemory = async (id: string) => {
    try {
      await fetch(`${getBffBaseUrl()}/memory/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await loadMemory();
    } catch {
      // Ignore
    }
  };

  const runEvals = async () => {
    setBusy(true);
    try {
      const res = await fetch(`${getBffBaseUrl()}/evals/run`, { method: 'POST' });
      if (res.ok) setEvalReport((await res.json()) as EvalReport);
    } finally {
      setBusy(false);
    }
  };

  const runAudit = async () => {
    setBusy(true);
    try {
      const res = await fetch(`${getBffBaseUrl()}/security/audit`);
      if (res.ok) {
        const json = (await res.json()) as { checks: AuditCheck[] };
        setAuditChecks(json.checks ?? []);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--md-surface-container-low)',
        borderColor: 'var(--md-outline-variant)',
        color: 'var(--md-on-surface)',
      }}
      className="rounded-[28px] border p-5 sm:p-6 space-y-5 nawak-card-surface"
    >
      {/* Opt-In Memory (Task #14) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Brain style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
            <h3 className="font-display font-semibold text-sm">Memory Jangka Panjang (Opt-In)</h3>
          </div>
          <button
            type="button"
            onClick={() => void toggleConsent()}
            style={
              memoryEnabled
                ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                : { backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface-variant)' }
            }
            className="min-h-[32px] px-3 rounded-full text-xs font-semibold m3-pressable"
          >
            {memoryEnabled ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        {memoryEnabled && (
          <form onSubmit={(e) => void handleAddMemory(e)} className="flex gap-2">
            <input
              type="text"
              value={newMemory}
              onChange={(e) => setNewMemory(e.target.value)}
              placeholder="Simpan preferensi kerja..."
              style={{
                backgroundColor: 'var(--md-surface-container)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="flex-1 min-h-[38px] px-3 rounded-xl border text-xs focus:outline-none"
            />
            <button
              type="submit"
              style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
              className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold"
            >
              Simpan
            </button>
          </form>
        )}

        {memories.length > 0 && (
          <div className="space-y-1.5">
            {memories.slice(0, 5).map((m) => (
              <div
                key={m.id}
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs"
              >
                <span className="truncate">{m.content}</span>
                <button
                  type="button"
                  onClick={() => void handleDeleteMemory(m.id)}
                  aria-label="Hapus memory"
                  style={{ color: 'var(--md-error)' }}
                  className="p-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Eval Suite & Security Audit (Tasks #15 & #18) */}
      <div
        style={{ borderColor: 'var(--md-divider)' }}
        className="pt-4 border-t space-y-3"
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void runEvals()}
            style={{
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 nawak-row-interactive m3-pressable"
          >
            <Play className="w-3.5 h-3.5" />
            Jalankan Uji Evaluasi
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAudit()}
            style={{
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 nawak-row-interactive m3-pressable"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Audit Keamanan Rilis
          </button>
        </div>

        {evalReport && (
          <div
            style={{
              backgroundColor: evalReport.allGreen ? 'var(--md-success-container)' : 'var(--md-warning-container)',
              color: evalReport.allGreen ? 'var(--md-on-success-container)' : 'var(--md-on-warning-container)',
            }}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Evaluasi Otomatis: {evalReport.passed}/{evalReport.total} lolos ({evalReport.scorePercent}%)
            </span>
          </div>
        )}

        {auditChecks && (
          <div className="space-y-1.5">
            {auditChecks.map((c) => (
              <div
                key={c.id}
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="px-3 py-2 rounded-xl border flex items-start gap-2 text-xs"
              >
                {c.status === 'pass' ? (
                  <ShieldCheck style={{ color: 'var(--md-success)' }} className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert style={{ color: 'var(--md-warning)' }} className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold">{c.label}</div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px]">
                    {c.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
