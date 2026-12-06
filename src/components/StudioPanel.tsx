import React from 'react';
import { Copy, ExternalLink, Loader2, Sparkles } from 'lucide-react';
import { StudioAgentResultItem } from '../types/nawak';

interface StudioPanelProps {
  systemInstruction: string;
  onSystemInstructionChange: (val: string) => void;
  prompt: string;
  onPromptChange: (val: string) => void;
  useJsonSchema: boolean;
  onToggleJsonSchema: (val: boolean) => void;
  useGrounding: boolean;
  onToggleGrounding: (val: boolean) => void;
  running: boolean;
  error: string | null;
  results: StudioAgentResultItem[];
  onRunStudio: () => void;
  onCopyText: (text: string) => void;
  onApplyToChat?: (text: string) => void;
  placeholder: string;
  compact?: boolean;
}

export const StudioPanel: React.FC<StudioPanelProps> = ({
  systemInstruction,
  onSystemInstructionChange,
  prompt,
  onPromptChange,
  useJsonSchema,
  onToggleJsonSchema,
  useGrounding,
  onToggleGrounding,
  running,
  error,
  results,
  onRunStudio,
  onCopyText,
  onApplyToChat,
  placeholder,
  compact = false,
}) => {
  return (
    <div className="space-y-4">
      {!compact && (
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--nawak-text)]">
            NawakStudio
          </h1>
          <p className="mt-1 text-sm text-[var(--nawak-text-muted)]">
            Eksekusi 3 agen paralel dengan kontrol System Instruction, JSON Schema, dan Search Grounding.
          </p>
        </div>
      )}

      {/* System Instruction */}
      <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4">
        <label
          htmlFor={compact ? 'studio-sys-compact' : 'studio-sys-main'}
          className="block text-sm font-semibold text-[var(--nawak-text)]"
        >
          System Instruction
        </label>
        <textarea
          id={compact ? 'studio-sys-compact' : 'studio-sys-main'}
          value={systemInstruction}
          onChange={(e) => onSystemInstructionChange(e.target.value)}
          rows={2}
          className="mt-2 w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-3 text-sm text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:border-[var(--nawak-primary)] focus:outline-none"
        />
      </div>

      {/* Mode Toggles */}
      <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-3">
        <div className="text-sm font-semibold text-[var(--nawak-text)]">Opsi Eksekusi</div>

        <label className="flex min-h-[40px] items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[var(--nawak-text)]">JSON Schema</div>
            <div className="text-xs text-[var(--nawak-text-muted)]">
              Format terstruktur untuk ringkasan dan poin aksi
            </div>
          </div>
          <input
            type="checkbox"
            checked={useJsonSchema}
            onChange={(e) => onToggleJsonSchema(e.target.checked)}
            className="h-5 w-5 accent-[var(--nawak-primary)] cursor-pointer"
          />
        </label>

        <div className="border-t border-[var(--nawak-border)]" />

        <label className="flex min-h-[40px] items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[var(--nawak-text)]">
              Grounding (Google Search)
            </div>
            <div className="text-xs text-[var(--nawak-text-muted)]">
              Sertakan referensi web terbaru saat JSON Schema nonaktif
            </div>
          </div>
          <input
            type="checkbox"
            checked={useGrounding}
            onChange={(e) => onToggleGrounding(e.target.checked)}
            className="h-5 w-5 accent-[var(--nawak-primary)] cursor-pointer"
          />
        </label>
      </div>

      {/* Prompt & Action */}
      <div className="space-y-3">
        <textarea
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="w-full rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 text-sm text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:border-[var(--nawak-primary)] focus:outline-none"
        />

        <button
          type="button"
          disabled={running || !prompt.trim()}
          onClick={onRunStudio}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--nawak-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--nawak-on-primary)] transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {running ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menjalankan 3 Agen Paralel...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Run 3 Agents Parallel</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Agent Results */}
      {results.length > 0 && (
        <div className="space-y-3">
          {results.map((agent) => (
            <article
              key={agent.id}
              className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--nawak-primary)]">{agent.label}</h3>
                <span className="font-mono text-xs text-[var(--nawak-text-muted)] tabular-nums">
                  {agent.model} · {agent.latencyMs}ms
                </span>
              </div>

              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--nawak-text)]">
                {agent.text}
              </pre>

              {agent.sources && agent.sources.length > 0 && (
                <div className="flex flex-wrap gap-3 pt-1 text-xs">
                  {agent.sources.map((src) => (
                    <a
                      key={src.uri}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--nawak-tertiary)] underline-offset-2 hover:underline"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onCopyText(agent.text)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] px-3 py-1 text-xs font-medium text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin</span>
                </button>
                {onApplyToChat && (
                  <button
                    type="button"
                    onClick={() => onApplyToChat(agent.text)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] px-3 py-1 text-xs font-medium text-[var(--nawak-primary)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                  >
                    <span>Kirim ke Obrolan</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
