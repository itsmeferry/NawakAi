// P2 Riset Mendalam NawakNgobrol: rencana riset ditampilkan dulu dan
// bisa diedit (judul/pencarian tiap langkah, tambah/hapus/geser) sebelum
// dijalankan. Laporan hasil langkah-langkah itu bersitasi dan bisa
// diunduh sebagai berkas .md atau disalin. Bukan gimmick: menjalankan
// rencana memanggil route server /research/deep/run yang memakai jalur
// pencarian bersitasi existing; langkah tanpa sumber dilaporkan jujur.
import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  Copy,
  Download,
  Loader2,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  bffClient,
  type DeepResearchReport,
  type DeepResearchStep,
} from '../services/bffClient';
import {
  DEEP_RESEARCH_MAX_STEPS,
  isDeepResearchPlanValid,
  moveDeepResearchStep,
} from '../services/deepResearch';

interface DeepResearchSheetProps {
  topic: string;
  onClose: () => void;
  onToast: (message: string) => void;
}

type Phase = 'memuat-rencana' | 'rencana' | 'menjalankan' | 'laporan';


export default function DeepResearchSheet({ topic, onClose, onToast }: DeepResearchSheetProps) {
  const [phase, setPhase] = useState<Phase>('memuat-rencana');
  const [steps, setSteps] = useState<DeepResearchStep[]>([]);
  const [report, setReport] = useState<DeepResearchReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    bffClient
      .deepResearchPlan(topic)
      .then(({ plan }) => {
        if (!alive) return;
        setSteps(plan.steps);
        setPhase('rencana');
      })
      .catch(() => {
        if (!alive) return;
        setError('Rencana riset gagal dibuat. Periksa koneksi lalu coba lagi.');
        setPhase('rencana');
      });
    return () => {
      alive = false;
    };
  }, [topic]);

  const updateStep = (index: number, patch: Partial<DeepResearchStep>) =>
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  const moveStep = (index: number, dir: -1 | 1) =>
    setSteps((prev) => moveDeepResearchStep(prev, index, dir));

  const planValid = isDeepResearchPlanValid(steps);

  const runPlan = async () => {
    if (!planValid || phase === 'menjalankan') return;
    setPhase('menjalankan');
    setError(null);
    try {
      const { report: result } = await bffClient.deepResearchRun({ topic, steps });
      setReport(result);
      setPhase('laporan');
    } catch (err) {
      setError(
        err instanceof Error && /quota|kuota/i.test(err.message)
          ? 'Kuota riset hari ini habis. Coba lagi besok.'
          : 'Riset gagal dijalankan. Periksa koneksi lalu coba lagi.'
      );
      setPhase('rencana');
    }
  };

  const downloadReport = () => {
    if (!report) return;
    const blob = new Blob([report.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = report.filename;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Laporan riset diunduh');
  };

  const copyReport = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(report.markdown);
      onToast('Laporan riset disalin');
    } catch {
      onToast('Gagal menyalin laporan');
    }
  };

  const inputStyle: React.CSSProperties = {
    backgroundColor: 'var(--md-surface-container)',
    color: 'var(--md-on-surface)',
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Riset Mendalam"
    >
      <button
        type="button"
        aria-label="Tutup Riset Mendalam"
        className="absolute inset-0"
        style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
        onClick={onClose}
      />
      <div
        style={{ backgroundColor: 'var(--md-surface)', color: 'var(--md-on-surface)' }}
        className="relative w-full max-w-2xl h-[86vh] rounded-t-[28px] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-semibold text-sm min-w-0">
            <Compass style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
            <span className="truncate">Riset Mendalam</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pb-2 text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
          Topik: <span style={{ color: 'var(--md-on-surface)' }}>{topic}</span>
        </div>

        {error && (
          <div className="px-4 py-2 text-xs" style={{ color: 'var(--md-error)' }} role="alert">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {phase === 'memuat-rencana' && (
            <div className="flex items-center gap-2 text-sm py-8 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              Menyusun rencana riset…
            </div>
          )}

          {(phase === 'rencana' || phase === 'menjalankan') && (
            <>
              <p className="text-xs pb-3" style={{ color: 'var(--md-on-surface-variant)' }}>
                Periksa dan edit rencana ini dulu. Riset baru berjalan setelah kamu menekan
                Jalankan, dan memakai 1 kuota riset.
              </p>
              <div className="space-y-2">
                {steps.map((step, i) => (
                  <div
                    key={step.id}
                    className="rounded-[20px] p-3"
                    style={{ backgroundColor: 'var(--md-surface-container-low, var(--md-surface-container))' }}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-6 h-6 rounded-full text-[11px] font-semibold inline-flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--md-primary-container)',
                          color: 'var(--md-on-primary-container)',
                        }}
                      >
                        {i + 1}
                      </span>
                      <input
                        value={step.title}
                        disabled={phase === 'menjalankan'}
                        onChange={(e) => updateStep(i, { title: e.target.value })}
                        aria-label={`Judul langkah ${i + 1}`}
                        className="flex-1 h-8 px-3 rounded-full text-xs font-semibold focus:outline-none min-w-0"
                        style={inputStyle}
                      />
                      <button
                        type="button"
                        aria-label="Geser langkah ke atas"
                        disabled={i === 0 || phase === 'menjalankan'}
                        onClick={() => moveStep(i, -1)}
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Geser langkah ke bawah"
                        disabled={i === steps.length - 1 || phase === 'menjalankan'}
                        onClick={() => moveStep(i, 1)}
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Hapus langkah"
                        disabled={steps.length <= 1 || phase === 'menjalankan'}
                        onClick={() => setSteps((prev) => prev.filter((_, j) => j !== i))}
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      value={step.query}
                      disabled={phase === 'menjalankan'}
                      onChange={(e) => updateStep(i, { query: e.target.value })}
                      aria-label={`Pencarian langkah ${i + 1}`}
                      placeholder="Kata kunci pencarian…"
                      className="w-full h-8 px-3 mt-2 rounded-full text-xs focus:outline-none"
                      style={inputStyle}
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={steps.length >= DEEP_RESEARCH_MAX_STEPS || phase === 'menjalankan'}
                onClick={() =>
                  setSteps((prev) => [
                    ...prev,
                    { id: `langkah-${Date.now()}`, title: 'Langkah baru', query: topic },
                  ])
                }
                className="mt-3 h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-30"
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  color: 'var(--md-on-surface-variant)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah langkah ({steps.length}/{DEEP_RESEARCH_MAX_STEPS})
              </button>
            </>
          )}

          {phase === 'laporan' && report && (
            <>
              <p className="text-xs pb-3" style={{ color: 'var(--md-on-surface-variant)' }}>
                {report.stepsRun} langkah dijalankan · {report.citations.length} sumber
                {report.stepsFailed > 0 ? ` · ${report.stepsFailed} langkah gagal` : ''}
              </p>
              <pre
                className="whitespace-pre-wrap break-words text-[13px] leading-relaxed font-sans rounded-[20px] p-4"
                style={{ backgroundColor: 'var(--md-surface-container-low, var(--md-surface-container))' }}
              >
                {report.markdown}
              </pre>
            </>
          )}
        </div>

        <div
          className="px-4 pt-2 flex gap-2"
          style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
        >
          {phase !== 'laporan' ? (
            <button
              type="button"
              disabled={!planValid || phase === 'menjalankan' || phase === 'memuat-rencana'}
              onClick={runPlan}
              className="flex-1 h-11 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40"
              style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
            >
              {phase === 'menjalankan' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Meriset {steps.length} langkah…
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Jalankan riset
                </>
              )}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={downloadReport}
                className="flex-1 h-11 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2"
                style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
              >
                <Download className="w-4 h-4" />
                Unduh laporan
              </button>
              <button
                type="button"
                onClick={copyReport}
                className="h-11 px-4 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2"
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  color: 'var(--md-on-surface-variant)',
                }}
              >
                <Copy className="w-4 h-4" />
                Salin
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
