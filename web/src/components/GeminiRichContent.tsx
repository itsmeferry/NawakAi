import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyTextSafely } from '../utils/nativeBridge';
import { dedupeConsecutiveCodeBlocks } from '../utils/markdownDedupe';

interface GeminiCodeBlockProps {
  language?: string;
  code: string;
  onCopied?: (msg: string) => void;
}

export const GeminiCodeBlock: React.FC<GeminiCodeBlockProps> = ({
  language,
  code,
  onCopied,
}) => {
  const [copied, setCopied] = useState(false);
  const langLabel = (language || 'text').trim() || 'text';

  const handleCopyCode = async () => {
    const ok = await copyTextSafely(code);
    if (ok) {
      setCopied(true);
      onCopied?.('Kode disalin ke clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      onCopied?.('Tidak dapat menyalin otomatis di browser ini.');
    }
  };

  return (
    <div
      data-no-drawer-swipe="true"
      className="my-3 nawak-code-block nawak-card-surface"
    >
      <div className="nawak-code-block-header text-xs">
        <span className="font-mono text-[11.5px] font-medium lowercase truncate">
          {langLabel}
        </span>
        <button
          type="button"
          onClick={() => void handleCopyCode()}
          style={{ color: copied ? '#4ade80' : 'var(--nawak-text-muted)' }}
          className="inline-flex items-center gap-1.5 px-2 py-1 -my-0.5 rounded-full text-[11.5px] font-medium hover:bg-white/10 active:scale-95 transition-[transform,background-color,color] duration-150 shrink-0 touch-manipulation"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Tersalin' : 'Salin'}</span>
        </button>
      </div>
      <pre className="nawak-code-block-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const FormattedInlineText: React.FC<{ text: string }> = ({ text }) => {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\)|\*[^*\n]+\*)/g;
  const parts = text.split(tokenRegex);

  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong
              key={i}
              style={{ color: 'var(--nawak-text-heading)' }}
              className="font-semibold [overflow-wrap:anywhere]"
            >
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={i}
              className="nawak-inline-code [overflow-wrap:anywhere]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
        if (linkMatch) {
          return (
            <a
              key={i}
              href={linkMatch[2]}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--md-primary)' }}
              className="underline decoration-1 underline-offset-2 hover:opacity-85 [overflow-wrap:anywhere]"
            >
              {linkMatch[1]}
            </a>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2 && !part.startsWith('**')) {
          return (
            <em key={i} className="italic [overflow-wrap:anywhere]">
              {part.slice(1, -1)}
            </em>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
};

type MarkdownBlock =
  | { kind: 'code'; language: string; code: string }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'checklist'; items: Array<{ lineIndex: number; checked: boolean; text: string }> }
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: Array<{ num: string; text: string }> }
  | { kind: 'blockquote'; lines: string[] }
  | { kind: 'hr' }
  | { kind: 'paragraph'; lines: string[] };

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const lines = raw.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_+-]*)\s*$/);
    if (fenceMatch) {
      const language = fenceMatch[1] || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i += 1;
      }
      blocks.push({ kind: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: 'hr' });
      i += 1;
      continue;
    }

    // Markdown table: header row + separator row
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowTrim = lines[i].trim();
        if (!rowTrim || !rowTrim.includes('|') || rowTrim.startsWith('```')) break;
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ kind: 'table', headers, rows });
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({ kind: 'heading', level, text: headingMatch[2] });
      i += 1;
      continue;
    }

    // Interactive checklist (- [ ] or - [x])
    if (/^\s*-\s*\[([ xX])\]\s+.+$/.test(line)) {
      const items: Array<{ lineIndex: number; checked: boolean; text: string }> = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*-\s*\[([ xX])\]\s+(.+)$/);
        if (!m) break;
        items.push({
          lineIndex: i,
          checked: m[1].toLowerCase() === 'x',
          text: m[2],
        });
        i += 1;
      }
      blocks.push({ kind: 'checklist', items });
      continue;
    }

    // Blockquote (> ...)
    if (/^>\s?/.test(trimmed)) {
      const qLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ kind: 'blockquote', lines: qLines });
      continue;
    }

    // Unordered list (- item, * item, • item)
    if (/^\s*(?:[-*•])\s+(.+)$/.test(line) && !/^\s*-\s*\[([ xX])\]/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*(?:[-*•])\s+(.+)$/);
        if (!m || /^\s*-\s*\[([ xX])\]/.test(lines[i])) break;
        items.push(m[1]);
        i += 1;
      }
      blocks.push({ kind: 'ul', items });
      continue;
    }

    // Ordered list (1. item)
    if (/^\s*\d+\.\s+(.+)$/.test(line)) {
      const items: Array<{ num: string; text: string }> = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*(\d+)\.\s+(.+)$/);
        if (!m) break;
        items.push({ num: m[1], text: m[2] });
        i += 1;
      }
      blocks.push({ kind: 'ol', items });
      continue;
    }

    // Paragraph until blank line or next block construct
    const pLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrim = cur.trim();
      if (!curTrim) break;
      if (
        curTrim.startsWith('```') ||
        /^#{1,3}\s+/.test(curTrim) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(curTrim) ||
        /^>\s?/.test(curTrim) ||
        /^\s*-\s*\[([ xX])\]\s+/.test(cur) ||
        /^\s*(?:[-*•])\s+/.test(cur) ||
        /^\s*\d+\.\s+/.test(cur) ||
        (curTrim.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
      ) {
        break;
      }
      pLines.push(cur);
      i += 1;
    }
    if (pLines.length > 0) {
      blocks.push({ kind: 'paragraph', lines: pLines });
    } else {
      i += 1;
    }
  }

  return blocks;
}

interface GeminiRichContentProps {
  text: string;
  onToggleChecklist?: (lineIndex: number) => void;
  onToast?: (msg: string) => void;
}

export const GeminiRichContent: React.FC<GeminiRichContentProps> = ({
  text,
  onToggleChecklist,
  onToast,
}) => {
  const blocks = parseMarkdownBlocks(dedupeConsecutiveCodeBlocks(text));

  return (
    <div
      className="w-full min-w-0 nawak-prose-body space-y-3 bg-transparent"
    >
      {blocks.map((block, bIdx) => {
        if (block.kind === 'code') {
          return (
            <GeminiCodeBlock
              key={`code-${bIdx}`}
              language={block.language}
              code={block.code}
              onCopied={onToast}
            />
          );
        }

        if (block.kind === 'table') {
          return (
            <div
              key={`tbl-${bIdx}`}
              data-no-drawer-swipe="true"
              style={{
                borderColor: 'var(--md-outline-variant)',
                backgroundColor: 'var(--md-surface-container-lowest)',
              }}
              className="my-2 rounded-[18px] border overflow-hidden nawak-card-surface"
            >
              <div className="overflow-x-auto nawak-markdown-scroll">
                <table className="w-full border-collapse text-left text-[13px] tabular-nums">
                  <thead>
                    <tr
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="border-b"
                    >
                      {block.headers.map((header, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-3.5 py-2.5 font-semibold whitespace-nowrap"
                        >
                          <FormattedInlineText text={header} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        style={{ borderColor: 'var(--md-outline-variant)' }}
                        className={rIdx < block.rows.length - 1 ? 'border-b' : ''}
                      >
                        {block.headers.map((_, cIdx) => (
                          <td
                            key={cIdx}
                            style={{ color: 'var(--md-on-surface)' }}
                            className="px-3.5 py-2.5 align-top leading-relaxed min-w-[96px]"
                          >
                            <FormattedInlineText text={row[cIdx] ?? ''} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (block.kind === 'checklist') {
          return (
            <div key={`chk-grp-${bIdx}`} className="space-y-1.5 py-0.5">
              {block.items.map((item) => (
                <button
                  key={`chk-${item.lineIndex}`}
                  type="button"
                  role="checkbox"
                  aria-checked={item.checked}
                  onClick={() => onToggleChecklist?.(item.lineIndex)}
                  style={{
                    backgroundColor: item.checked
                      ? 'var(--md-surface-container)'
                      : 'var(--md-surface-container-low)',
                    borderColor: item.checked ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-2xl border flex items-start gap-2.5 nawak-row-interactive m3-transition touch-manipulation"
                >
                  <span
                    style={
                      item.checked
                        ? {
                            backgroundColor: 'var(--md-primary)',
                            borderColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }
                        : {
                            borderColor: 'var(--md-outline)',
                            backgroundColor: 'transparent',
                          }
                    }
                    className="mt-0.5 w-[18px] h-[18px] rounded-[6px] border-2 inline-flex items-center justify-center shrink-0 m3-transition"
                  >
                    {item.checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span
                    className={`min-w-0 flex-1 break-words [overflow-wrap:anywhere] ${
                      item.checked ? 'line-through opacity-60' : ''
                    }`}
                  >
                    <FormattedInlineText text={item.text} />
                  </span>
                </button>
              ))}
            </div>
          );
        }

        if (block.kind === 'heading') {
          const sizeClass =
            block.level === 1
              ? 'text-[1.15rem]'
              : block.level === 2
                ? ''
                : 'text-[0.98rem]';
          return (
            <div
              key={`hd-${bIdx}`}
              className={`font-display nawak-prose-heading break-words [overflow-wrap:anywhere] ${sizeClass}`}
            >
              <FormattedInlineText text={block.text} />
            </div>
          );
        }

        if (block.kind === 'ul') {
          return (
            <ul key={`ul-${bIdx}`} className="space-y-2 pl-1">
              {block.items.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 break-words [overflow-wrap:anywhere]"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: 'var(--md-primary)' }}
                    className="mt-[10px] w-1.5 h-1.5 rounded-full shrink-0 opacity-80"
                  />
                  <span className="min-w-0 flex-1">
                    <FormattedInlineText text={item} />
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.kind === 'ol') {
          return (
            <ol key={`ol-${bIdx}`} className="space-y-2 pl-0.5">
              {block.items.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 break-words [overflow-wrap:anywhere]"
                >
                  <span className="nawak-prose-ol-num shrink-0 min-w-[1.25rem]">
                    {item.num}.
                  </span>
                  <span className="min-w-0 flex-1">
                    <FormattedInlineText text={item.text} />
                  </span>
                </li>
              ))}
            </ol>
          );
        }

        if (block.kind === 'blockquote') {
          return (
            <blockquote
              key={`bq-${bIdx}`}
              style={{
                backgroundColor: 'color-mix(in srgb, var(--md-surface-container-low) 78%, transparent)',
                borderColor: 'color-mix(in srgb, var(--md-primary) 55%, transparent)',
                color: 'var(--md-on-surface-variant)',
              }}
              className="px-3.5 py-2.5 rounded-2xl border space-y-1 text-[14px] leading-relaxed"
            >
              {block.lines.map((ql, qIdx) => (
                <p key={qIdx} className="break-words [overflow-wrap:anywhere]">
                  <FormattedInlineText text={ql} />
                </p>
              ))}
            </blockquote>
          );
        }

        if (block.kind === 'hr') {
          return (
            <hr
              key={`hr-${bIdx}`}
              style={{ borderColor: 'var(--nawak-border-subtle)' }}
              className="my-4 border-t opacity-20"
            />
          );
        }

        return (
          <p
            key={`p-${bIdx}`}
            className="whitespace-pre-line break-words [overflow-wrap:anywhere]"
          >
            <FormattedInlineText text={block.lines.join('\n')} />
          </p>
        );
      })}
    </div>
  );
};
