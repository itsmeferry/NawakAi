import React, { useState } from 'react';
import {
  AudioWaveform,
  Check,
  ChevronDown,
  Copy,
  Menu,
  MessageCircle,
  Plus,
  Sparkles,
} from 'lucide-react';
import { AGENT_PERSONAS, CORE_MODE_OPTIONS } from '../lib/nawakStrings';
import {
  AgentPersonaId,
  NawakCoreMode,
  NawakExpression,
  NawakLauncherPalette,
} from '../types/nawak';
import { NawakMascotAvatar } from './NawakMascotAvatar';

/* -------------------- 1. Expressive Top Bar -------------------- */

interface NawakExpressiveTopBarProps {
  activeMode: NawakCoreMode;
  palette: NawakLauncherPalette;
  expression?: NawakExpression;
  agentPersona?: AgentPersonaId;
  onChangeAgentPersona?: (id: AgentPersonaId) => void;
  onOpenDrawer: () => void;
  onSwitchCoreMode: (mode: NawakCoreMode) => void;
  onNewAction: () => void;
  newActionLabel?: string;
  trailingExtra?: React.ReactNode;
}

export const NawakExpressiveTopBar: React.FC<NawakExpressiveTopBarProps> = ({
  activeMode,
  palette,
  expression = 'hopeful',
  agentPersona,
  onChangeAgentPersona,
  onOpenDrawer,
  onSwitchCoreMode,
  onNewAction,
  newActionLabel = 'Obrolan Baru',
  trailingExtra,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const activeTitle =
    activeMode === 'studio'
      ? 'NawakStudio'
      : activeMode === 'live'
        ? 'NawakLive'
        : 'NawakNgobrol';

  const activePersona = AGENT_PERSONAS.find((a) => a.id === agentPersona);
  const mascotExpr = activePersona?.expression ?? expression;

  return (
    <header className="relative z-20 mx-auto flex w-full max-w-[820px] shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2">
      {/* Left: Menu ≡ */}
      <button
        type="button"
        onClick={onOpenDrawer}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/90 text-[var(--nawak-text)] shadow-xs transition hover:border-[var(--nawak-primary)] hover:bg-[var(--nawak-surface-high)] cursor-pointer"
        aria-label="Buka menu navigasi"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Center: Expressive Mode / Assistant Selector Pill */}
      <div className="relative mx-auto flex items-center">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/95 pl-1.5 pr-3.5 text-xs font-bold text-[var(--nawak-text)] shadow-xs transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-2xs">
            <NawakMascotAvatar size={22} palette={palette} expression={mascotExpr} />
          </span>
          <span>{activeTitle}</span>
          {activeMode === 'ngobrol' && activePersona && (
            <span className="hidden sm:inline-flex rounded-full bg-[var(--nawak-primary-container)] px-2 py-0.5 text-[10px] font-bold text-[var(--nawak-on-primary-container)]">
              {activePersona.name}
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-[var(--nawak-text-muted)] transition-transform ${
              menuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {menuOpen && (
          <>
            <button
              type="button"
              aria-label="Tutup pemilih mode"
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-20 cursor-default"
            />
            <div className="absolute left-1/2 top-12 z-30 w-72 -translate-x-1/2 space-y-2 rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2.5 shadow-2xl">
              <div className="space-y-1">
                {CORE_MODE_OPTIONS.map((m) => {
                  const isCurrent = m.id === activeMode;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSwitchCoreMode(m.id);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left transition cursor-pointer ${
                        isCurrent
                          ? 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                          : 'text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                      }`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--nawak-surface)]/80">
                        {m.id === 'ngobrol' ? (
                          <MessageCircle className="h-4 w-4 text-[var(--nawak-primary)]" />
                        ) : m.id === 'studio' ? (
                          <Sparkles className="h-4 w-4 text-[var(--nawak-primary)]" />
                        ) : (
                          <AudioWaveform className="h-4 w-4 text-[var(--nawak-primary)]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold">{m.label}</div>
                        <div className="truncate text-[10.5px] opacity-75">{m.subtitle}</div>
                      </div>
                      {isCurrent && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {activeMode === 'ngobrol' && onChangeAgentPersona && (
                <div className="border-t border-[var(--nawak-border)]/70 pt-2">
                  <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--nawak-text-muted)]">
                    Gaya Asisten Nawak
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {AGENT_PERSONAS.map((a) => {
                      const active = a.id === agentPersona;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            onChangeAgentPersona(a.id);
                            setMenuOpen(false);
                          }}
                          className={`flex items-center gap-2 rounded-2xl px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                            active
                              ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] font-bold'
                              : 'bg-[var(--nawak-surface-container)] text-[var(--nawak-text)] hover:brightness-95'
                          }`}
                        >
                          <NawakMascotAvatar size={18} palette={palette} expression={a.expression} />
                          <span className="truncate">{a.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Right: Optional Trailing Extra + New Chat (+) */}
      <div className="flex shrink-0 items-center gap-1.5">
        {trailingExtra}
        <button
          type="button"
          onClick={onNewAction}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/90 text-[var(--nawak-text)] shadow-xs transition hover:border-[var(--nawak-primary)] hover:bg-[var(--nawak-surface-high)] cursor-pointer"
          aria-label={newActionLabel}
          title={newActionLabel}
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
};

/* -------------------- 2. Grouped M3 Expressive Settings Cards -------------------- */

export type NawakGroupedPosition = 'top' | 'middle' | 'bottom' | 'single';

export const NawakSettingsGroup: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <section className="space-y-1.5">
    <h2 className="px-3 text-xs font-bold tracking-wide text-[var(--nawak-primary)]">
      {title}
    </h2>
    <div className="space-y-[3px]">{children}</div>
  </section>
);

export const NawakGroupedItem: React.FC<{
  position: NawakGroupedPosition;
  title?: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onClick?: () => void;
  children?: React.ReactNode;
}> = ({ position, title, subtitle, leading, trailing, onClick, children }) => {
  const shapeClass =
    position === 'top'
      ? 'nawak-group-card-top'
      : position === 'middle'
        ? 'nawak-group-card-middle'
        : position === 'bottom'
          ? 'nawak-group-card-bottom'
          : 'nawak-group-card-single';

  return (
    <div
      className={`${shapeClass} border border-[var(--nawak-border)]/75 bg-[var(--nawak-surface-container)] transition`}
      style={{ padding: 'var(--nawak-row-py) var(--nawak-card-pad)' }}
    >
      {(title || leading || trailing) && (
        <div
          onClick={onClick}
          role={onClick ? 'button' : undefined}
          tabIndex={onClick ? 0 : undefined}
          onKeyDown={
            onClick
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onClick();
                  }
                }
              : undefined
          }
          className={`flex items-center justify-between gap-3 ${onClick ? 'cursor-pointer' : ''}`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {leading && <div className="shrink-0 text-[var(--nawak-primary)]">{leading}</div>}
            <div className="min-w-0 flex-1">
              {title && (
                <div className="text-sm font-semibold text-[var(--nawak-text)]">{title}</div>
              )}
              {subtitle && (
                <div className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">{subtitle}</div>
              )}
            </div>
          </div>
          {trailing && <div className="shrink-0">{trailing}</div>}
        </div>
      )}
      {children && <div className={title ? 'mt-3 space-y-3' : 'space-y-3'}>{children}</div>}
    </div>
  );
};

/* -------------------- 3. Code Block Card with 1-Tap Copy -------------------- */

export const NawakCodeBlock: React.FC<{
  lang?: string;
  title?: string;
  code: string;
  onCopy?: (code: string) => void;
}> = ({ lang = 'code', title, code, onCopy }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (onCopy) {
      onCopy(code);
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="overflow-hidden rounded-[20px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-low)]">
      <div className="flex items-center justify-between border-b border-[var(--nawak-border)]/80 bg-[var(--nawak-surface-container)]/70 px-3.5 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded-md bg-[var(--nawak-primary-container)] px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase text-[var(--nawak-on-primary-container)]">
            {lang || 'text'}
          </span>
          {title && (
            <span className="truncate font-mono text-[11px] text-[var(--nawak-text-muted)]">
              {title}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nawak-primary)] transition hover:brightness-95 cursor-pointer"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? 'Tersalin' : 'Salin'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[var(--nawak-text)]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

/* -------------------- 4. Rich Markdown Renderer (LastChat Style) -------------------- */

export function normalizeLatexSymbols(raw: string): string {
  const replacements: Array<[RegExp, string]> = [
    [/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)'],
    [/\\sqrt\{([^{}]+)\}/g, '√($1)'],
    [/\\sum/g, '∑'],
    [/\\prod/g, '∏'],
    [/\\int/g, '∫'],
    [/\\infty/g, '∞'],
    [/\\alpha/g, 'α'],
    [/\\beta/g, 'β'],
    [/\\gamma/g, 'γ'],
    [/\\delta/g, 'δ'],
    [/\\theta/g, 'θ'],
    [/\\lambda/g, 'λ'],
    [/\\mu/g, 'μ'],
    [/\\pi/g, 'π'],
    [/\\sigma/g, 'σ'],
    [/\\omega/g, 'ω'],
    [/\\Delta/g, 'Δ'],
    [/\\Sigma/g, 'Σ'],
    [/\\Omega/g, 'Ω'],
    [/\\times/g, '×'],
    [/\\cdot/g, '·'],
    [/\\div/g, '÷'],
    [/\\pm/g, '±'],
    [/\\approx/g, '≈'],
    [/\\neq|\\ne(?![a-zA-Z])/g, '≠'],
    [/\\leq|\\le(?![a-zA-Z])/g, '≤'],
    [/\\geq|\\ge(?![a-zA-Z])/g, '≥'],
    [/\\to|\\rightarrow/g, '→'],
    [/\\leftarrow/g, '←'],
    [/\\Rightarrow/g, '⇒'],
    [/\\in(?![a-zA-Z])/g, '∈'],
    [/\\forall/g, '∀'],
    [/\\exists/g, '∃'],
    [/\\partial/g, '∂'],
    [/\\nabla/g, '∇'],
    [/\\degree|\^\\circ/g, '°'],
    [/\^2(?![0-9])/g, '²'],
    [/\^3(?![0-9])/g, '³'],
  ];

  let out = raw;
  for (const [pattern, rep] of replacements) {
    out = out.replace(pattern, rep);
  }
  return out.replace(/\$\$([\s\S]*?)\$\$/g, (_, inner: string) => inner.trim()).replace(/\$([^$\n]+)\$/g, '$1');
}

function renderInlineRich(text: string): React.ReactNode[] {
  const normalized = normalizeLatexSymbols(text);
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    if (match.index > lastIdx) {
      parts.push(normalized.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="rounded-md bg-[var(--nawak-surface-container)] px-1.5 py-0.5 font-mono text-[0.86em] text-[var(--nawak-primary)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-bold text-[var(--nawak-text)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (match[2] && match[3]) {
      parts.push(
        <a
          key={key++}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[var(--nawak-primary)] underline underline-offset-2 hover:opacity-80"
        >
          {match[2]}
        </a>
      );
    }
    lastIdx = tokenRegex.lastIndex;
  }

  if (lastIdx < normalized.length) {
    parts.push(normalized.slice(lastIdx));
  }
  return parts;
}

type RichBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'math'; expr: string }
  | { type: 'quote'; lines: string[] }
  | { type: 'list'; items: Array<{ indent: number; marker: string; text: string }> }
  | { type: 'table'; headers: string[]; rows: string[][] };

function parseMarkdownBlocks(markdown: string): RichBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: RichBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim() || 'text';
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // Display Math $$...$$
    if (trimmed.startsWith('$$')) {
      if (trimmed.endsWith('$$') && trimmed.length > 4) {
        blocks.push({ type: 'math', expr: trimmed.slice(2, -2).trim() });
        i++;
        continue;
      }
      i++;
      const mathLines: string[] = [];
      while (i < lines.length && !lines[i].trim().endsWith('$$')) {
        mathLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        const tail = lines[i].trim().replace(/\$\$$/, '').trim();
        if (tail) mathLines.push(tail);
        i++;
      }
      blocks.push({ type: 'math', expr: mathLines.join('\n').trim() });
      continue;
    }

    // Markdown Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(lines[i + 1].trim())
    ) {
      const splitRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Heading
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      blocks.push({ type: 'heading', level: hMatch[1].length, text: hMatch[2] });
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'quote', lines: qLines });
      continue;
    }

    // Nested Bullet or Numbered List
    const listMatch = line.match(/^(\s*)([-*•]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      const items: Array<{ indent: number; marker: string; text: string }> = [];
      while (i < lines.length) {
        const m = lines[i].match(/^(\s*)([-*•]|\d+\.)\s+(.+)$/);
        if (!m) break;
        const level = Math.min(3, Math.floor(m[1].length / 2));
        items.push({ indent: level, marker: m[2] === '-' || m[2] === '*' ? '•' : m[2], text: m[3] });
        i++;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    // Paragraph
    const pLines: string[] = [];
    while (i < lines.length) {
      const t = lines[i].trim();
      if (
        !t ||
        t.startsWith('```') ||
        t.startsWith('$$') ||
        t.startsWith('>') ||
        /^#{1,4}\s+/.test(t) ||
        /^(\s*)([-*•]|\d+\.)\s+/.test(lines[i])
      ) {
        break;
      }
      if (
        t.includes('|') &&
        i + 1 < lines.length &&
        /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(lines[i + 1].trim())
      ) {
        break;
      }
      pLines.push(t);
      i++;
    }
    if (pLines.length > 0) {
      blocks.push({ type: 'paragraph', text: pLines.join(' ') });
    }
  }

  return blocks;
}

export const NawakRichMarkdown: React.FC<{
  content: string;
  onCopy?: (code: string) => void;
}> = ({ content, onCopy }) => {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-[var(--nawak-text)]">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          const sizeClass =
            block.level === 1
              ? 'text-lg font-bold'
              : block.level === 2
                ? 'text-base font-bold'
                : 'text-sm font-bold';
          return (
            <div key={idx} className={`${sizeClass} tracking-tight text-[var(--nawak-text)] pt-1`}>
              {renderInlineRich(block.text)}
            </div>
          );
        }

        if (block.type === 'code') {
          return <NawakCodeBlock key={idx} lang={block.lang} code={block.code} onCopy={onCopy} />;
        }

        if (block.type === 'math') {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/70 px-4 py-2.5 text-center font-mono text-sm font-medium text-[var(--nawak-primary)]"
            >
              {normalizeLatexSymbols(block.expr)}
            </div>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={idx}
              className="rounded-r-2xl border-l-4 border-[var(--nawak-primary)] bg-[var(--nawak-surface-container)]/55 px-3.5 py-2.5 text-sm text-[var(--nawak-text-muted)]"
            >
              {block.lines.map((l, qIdx) => (
                <p key={qIdx} className={qIdx > 0 ? 'mt-1' : ''}>
                  {renderInlineRich(l)}
                </p>
              ))}
            </blockquote>
          );
        }

        if (block.type === 'list') {
          return (
            <ul key={idx} className="space-y-1.5">
              {block.items.map((item, lIdx) => (
                <li
                  key={lIdx}
                  className="flex items-start gap-2 text-[14.5px]"
                  style={{ paddingLeft: `${item.indent * 16}px` }}
                >
                  <span className="mt-[2px] shrink-0 text-xs font-bold text-[var(--nawak-primary)]">
                    {item.marker}
                  </span>
                  <span className="min-w-0 flex-1">{renderInlineRich(item.text)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-low)]"
            >
              <table className="min-w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]">
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="border-r border-[var(--nawak-border)]/50 px-3 py-2 font-bold text-[var(--nawak-text)] last:border-r-0"
                      >
                        {renderInlineRich(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="border-b border-[var(--nawak-border)]/50 last:border-b-0 even:bg-[var(--nawak-surface-container)]/35"
                    >
                      {block.headers.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className="border-r border-[var(--nawak-border)]/40 px-3 py-2 text-[var(--nawak-text)] last:border-r-0"
                        >
                          {renderInlineRich(row[cIdx] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-wrap">
            {renderInlineRich(block.text)}
          </p>
        );
      })}
    </div>
  );
};
