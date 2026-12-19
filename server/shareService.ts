import crypto from 'node:crypto';
import { serverConfig } from './config.ts';

export type ShareSurface = 'ngobrol' | 'studio';

export interface SharedMessageItem {
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  previewUrl?: string;
}

export interface SharedFileItem {
  path: string;
  language: string;
  content: string;
}

export interface SharedConversationRecord {
  id: string;
  surface: ShareSurface;
  owner_user_id: string | null;
  conversation_id: string | null;
  title: string;
  messages: SharedMessageItem[];
  files: SharedFileItem[] | null;
  created_at: string;
  expires_at: string | null;
  is_revoked: boolean;
}

const SHARE_ID_RE = /^[A-Za-z0-9_-]{6,24}$/;
const MAX_SHARED_MESSAGES = 120;
const MAX_MESSAGE_LEN = 24_000;
const MAX_SHARED_FILES = 40;
const MAX_FILE_CONTENT_LEN = 80_000;
const MAX_TOTAL_FILES_BYTES = 600_000;

export function isValidShareId(id: string): boolean {
  return SHARE_ID_RE.test(id);
}

export function generateShareId(): string {
  return crypto.randomBytes(9).toString('base64url').slice(0, 11);
}

export function computeShareRevokeToken(shareId: string, ownerUserId: string | null): string {
  return crypto
    .createHmac('sha256', serverConfig.signedUrlSecret)
    .update(`nawak-share-revoke:${shareId}:${ownerUserId || 'anon'}`)
    .digest('base64url');
}

export function verifyShareRevokeToken(
  shareId: string,
  ownerUserId: string | null,
  providedToken: string
): boolean {
  if (!providedToken || providedToken.length < 16) return false;
  const expected = computeShareRevokeToken(shareId, ownerUserId);
  const a = Buffer.from(providedToken, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function resolvePublicShareUrl(shareId: string, requestOrigin?: string): string {
  const configured = serverConfig.appUrl.trim().replace(/\/+$/, '');
  const origin = (requestOrigin || '').trim().replace(/\/+$/, '');
  const isLocalConfigured = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(configured);
  const isLocalOrigin = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(origin);

  let base = 'https://nawakai.onrender.com';
  if (configured && /^https?:\/\/.+/i.test(configured) && !isLocalConfigured) {
    base = configured;
  } else if (origin && /^https?:\/\/.+/i.test(origin) && !isLocalOrigin) {
    base = origin;
  } else if (origin && isLocalOrigin) {
    base = origin;
  }
  return `${base}/s/${encodeURIComponent(shareId)}`;
}

const BLOCKED_FILE_SEGMENTS_RE =
  /(^|\/)(\.env(\.[^/]*)?|\.git|\.ssh|\.npmrc|\.pypirc|id_rsa|id_ed25519|node_modules|credentials\.json|service[-_]?account[^/]*\.json|google-services\.json|local\.properties|keystore\.properties|secrets?\.(json|ya?ml|toml|ts|js))$/i;

const BLOCKED_FILE_EXT_RE =
  /\.(pem|key|p12|pfx|jks|keystore|base64|crt|cer|der)$/i;

export function isSensitiveStudioFilePath(rawPath: string): boolean {
  const normalized = rawPath.trim().replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('..')) return true;
  if (BLOCKED_FILE_SEGMENTS_RE.test(normalized)) return true;
  if (BLOCKED_FILE_EXT_RE.test(normalized)) return true;
  if (/(secret|token|apikey|api_key|private_key|password|keystore)/i.test(normalized.split('/').pop() || '')) {
    return true;
  }
  return false;
}

export function sanitizeSharedText(input: string): string {
  if (!input) return '';
  let out = input;

  // 1. Remove known API keys, access tokens, JWTs, private keys, Bearer headers
  out = out.replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '[kunci-privat-dihapus]');
  out = out.replace(/\b(sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{16,})\b/g, '[api-key-dihapus]');
  out = out.replace(/\b(AIza[0-9A-Za-z_-]{20,})\b/g, '[api-key-dihapus]');
  out = out.replace(/\b(gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, '[token-dihapus]');
  out = out.replace(/\b(xox[baprs]-[A-Za-z0-9-]{16,})\b/g, '[token-dihapus]');
  out = out.replace(/\b(AKIA[0-9A-Z]{16})\b/g, '[kredensial-dihapus]');
  out = out.replace(/\bBearer\s+[A-Za-z0-9._\-]{18,}\b/gi, 'Bearer [token-dihapus]');
  out = out.replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[jwt-dihapus]');

  // 2. Redact secret env/config assignments
  out = out.replace(
    /((?:GEMINI|OPENAI|SUPABASE|CLOUDFLARE|OMNIROUTE|BFF|GITHUB|STRIPE|DATABASE|SECRET|API_?KEY|ACCESS_?TOKEN|AUTH_?TOKEN|SERVICE_?ROLE_?KEY|PASSWORD|PRIVATE_?KEY)[A-Z0-9_]*\s*[:=]\s*['"]?)([^\s'"`,;}\n]{8,})/gi,
    (_m, prefix: string) => `${prefix}[dihapus]`
  );

  // 3. Redact email addresses
  out = out.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    '[email-dihapus]'
  );

  // 4. Redact Indonesian & international phone numbers (conservative to avoid versions/IDs)
  out = out.replace(
    /(?<![\w/.-])(?:\+62|62|0)[\s-]?8\d{1,3}[\s-]?\d{3,4}[\s-]?\d{3,5}(?![\w.-])/g,
    '[nomor-dihapus]'
  );
  out = out.replace(
    /(?<![\w/.-])\+\d{1,3}[\s-]\(?\d{2,4}\)?[\s-]\d{3,4}[\s-]\d{3,4}(?![\w.-])/g,
    '[nomor-dihapus]'
  );

  return out;
}

export function sanitizePublicPreviewUrl(rawUrl?: string | null): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 2048) return undefined;
  if (/^\/api\/bff\/v1\/[A-Za-z0-9/_?&=%.\-]+$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function sanitizeSharePayload(input: {
  surface: ShareSurface;
  title: string;
  messages: Array<{
    role: string;
    content: string;
    createdAt?: string;
    previewUrl?: string | null;
  }>;
  files?: Array<{
    path: string;
    language?: string;
    content: string;
  }> | null;
}): {
  title: string;
  messages: SharedMessageItem[];
  files: SharedFileItem[] | null;
} {
  const title = sanitizeSharedText(input.title || 'Obrolan NawakAi').trim().slice(0, 140) || 'Obrolan NawakAi';

  const messages: SharedMessageItem[] = input.messages
    .filter((m) => m && typeof m.content === 'string' && m.content.trim().length > 0)
    .slice(-MAX_SHARED_MESSAGES)
    .map((m) => {
      const role: 'user' | 'assistant' = m.role === 'user' ? 'user' : 'assistant';
      const content = sanitizeSharedText(m.content).slice(0, MAX_MESSAGE_LEN);
      const createdAt = typeof m.createdAt === 'string' && m.createdAt.trim()
        ? m.createdAt.trim().slice(0, 64)
        : '';
      const previewUrl = sanitizePublicPreviewUrl(m.previewUrl);
      return {
        role,
        content,
        createdAt,
        ...(previewUrl ? { previewUrl } : {}),
      };
    });

  let files: SharedFileItem[] | null = null;
  if (input.surface === 'studio' && Array.isArray(input.files)) {
    const safeFiles: SharedFileItem[] = [];
    let totalBytes = 0;
    for (const f of input.files) {
      if (safeFiles.length >= MAX_SHARED_FILES) break;
      if (!f || typeof f.path !== 'string' || typeof f.content !== 'string') continue;
      if (isSensitiveStudioFilePath(f.path)) continue;
      const cleanPath = f.path.trim().replace(/\\/g, '/').replace(/^\/+/, '').slice(0, 180);
      const sanitizedContent = sanitizeSharedText(f.content).slice(0, MAX_FILE_CONTENT_LEN);
      totalBytes += sanitizedContent.length;
      if (totalBytes > MAX_TOTAL_FILES_BYTES) break;
      safeFiles.push({
        path: cleanPath,
        language: (f.language || cleanPath.split('.').pop() || 'txt').trim().slice(0, 32),
        content: sanitizedContent,
      });
    }
    files = safeFiles;
  }

  return { title, messages, files };
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str: string): string {
  return escapeHtml(str);
}

/**
 * Cleans Markdown markers, fenced code syntax, quotes, backticks, and long URLs,
 * normalizes whitespace, truncates safely on a word boundary, and strictly HTML-escapes
 * for safe use inside <meta>, og:title, og:description, and twitter:description attributes.
 */
export function plainTextSnippet(text: string, maxLen = 160): string {
  if (!text) return '';
  let s = String(text);

  // Strip fenced code block markers while preserving brief readable text if prose is empty
  s = s.replace(/```[a-zA-Z0-9_+#.-]*\r?\n?/g, ' ');
  s = s.replace(/```/g, ' ');
  // Convert markdown images ![alt](url) -> alt, links [label](url) -> label
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  // Strip raw long URLs (keep short domain hint removed cleanly to avoid ugly previews)
  s = s.replace(/https?:\/\/[^\s)>"']+/gi, '');
  // Strip headings, blockquotes, horizontal rules, list markers, inline backticks, emphasis
  s = s.replace(/^\s{0,3}#{1,6}\s+/gm, '');
  s = s.replace(/^\s{0,3}>\s?/gm, '');
  s = s.replace(/^\s*([-*•]|\d+\.)\s+/gm, '');
  s = s.replace(/`+/g, '');
  s = s.replace(/\*\*|__|~~|\*/g, '');
  // Replace remaining straight quotes/angle brackets cleanly after collapse
  s = s.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();

  if (maxLen > 0 && s.length > maxLen) {
    const slice = s.slice(0, maxLen);
    const lastSpace = slice.lastIndexOf(' ');
    const cut = lastSpace >= Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice;
    s = `${cut.replace(/[,:;.\-–—\s]+$/g, '')}…`;
  }

  return escapeHtml(s);
}

function renderInlineMarkdown(escapedLine: string): string {
  let s = escapedLine;
  // Inline code first using placeholders
  const codeTokens: string[] = [];
  s = s.replace(/`([^`\n]+)`/g, (_m, code: string) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code class="md-inline-code">${code}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // Safe links [label](https://...) — input is already HTML-escaped
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, label: string, url: string) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer nofollow" class="md-link">${label}</a>`;
  });

  // Bold & italic
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  // Restore inline code
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_m, i: string) => codeTokens[Number(i)] || '');
  return s;
}

export function renderMarkdownSafe(raw: string): string {
  const escaped = escapeHtml(raw || '');
  const parts: string[] = [];
  const fenceRe = /```([a-zA-Z0-9_+#.-]*)\n?([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const renderProseBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let inUl = false;
    let inOl = false;
    const closeLists = () => {
      if (inUl) {
        parts.push('</ul>');
        inUl = false;
      }
      if (inOl) {
        parts.push('</ol>');
        inOl = false;
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!line.trim()) {
        closeLists();
        continue;
      }
      const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        closeLists();
        const lvl = hMatch[1].length + 1;
        parts.push(`<h${lvl} class="md-h">${renderInlineMarkdown(hMatch[2])}</h${lvl}>`);
        continue;
      }
      const ulMatch = line.match(/^\s*[-*•]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) {
          parts.push('</ol>');
          inOl = false;
        }
        if (!inUl) {
          parts.push('<ul class="md-list">');
          inUl = true;
        }
        parts.push(`<li>${renderInlineMarkdown(ulMatch[1])}</li>`);
        continue;
      }
      const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
      if (olMatch) {
        if (inUl) {
          parts.push('</ul>');
          inUl = false;
        }
        if (!inOl) {
          parts.push('<ol class="md-list md-ol">');
          inOl = true;
        }
        parts.push(`<li>${renderInlineMarkdown(olMatch[1])}</li>`);
        continue;
      }
      closeLists();
      parts.push(`<p class="md-p">${renderInlineMarkdown(line)}</p>`);
    }
    closeLists();
  };

  while ((match = fenceRe.exec(escaped)) !== null) {
    if (match.index > lastIdx) {
      renderProseBlock(escaped.slice(lastIdx, match.index));
    }
    const lang = match[1] || 'kode';
    const code = match[2].replace(/\n$/, '');
    parts.push(
      `<div class="code-card"><div class="code-head"><span class="code-lang">${lang}</span><button type="button" class="copy-code-btn" data-copy-code="1">Salin</button></div><pre><code>${code}</code></pre></div>`
    );
    lastIdx = fenceRe.lastIndex;
  }

  if (lastIdx < escaped.length) {
    renderProseBlock(escaped.slice(lastIdx));
  }

  return parts.join('');
}

function formatShareDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function pickPreviewableHtmlFile(files: SharedFileItem[] | null): SharedFileItem | null {
  if (!files || files.length === 0) return null;
  const htmlFiles = files.filter(
    (f) => /\.html?$/i.test(f.path) && f.content.trim().length >= 80 && !/<script[^>]+src=/i.test(f.content)
  );
  if (htmlFiles.length === 0) return null;
  const fullDoc = [...htmlFiles].reverse().find((f) => /<!doctype html|<html/i.test(f.content));
  return fullDoc || htmlFiles[htmlFiles.length - 1];
}

export function buildSafeSandboxSrcDoc(rawHtml: string): string {
  const cspMeta =
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: https:; font-src data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\';">';
  if (/<head[^>]*>/i.test(rawHtml)) {
    return rawHtml.replace(/<head[^>]*>/i, (m) => `${m}${cspMeta}`);
  }
  return `<!doctype html><html><head><meta charset="utf-8" />${cspMeta}</head><body>${rawHtml}</body></html>`;
}

export function renderSharedPreviewHtml(share: SharedConversationRecord): string | null {
  if (share.surface !== 'studio') return null;
  const previewFile = pickPreviewableHtmlFile(share.files);
  if (!previewFile) return null;
  return buildSafeSandboxSrcDoc(previewFile.content);
}

export function renderSharedPageHtml(
  share: SharedConversationRecord,
  canonicalUrl: string,
  nonce: string
): string {
  const isStudio = share.surface === 'studio';
  const files = isStudio ? share.files || [] : [];
  const previewFile = isStudio ? pickPreviewableHtmlFile(files) : null;
  const safeTitle = escapeHtml(share.title);
  const ogTitle = plainTextSnippet(share.title, 100) || 'Obrolan NawakAi';
  const surfaceLabel = isStudio ? 'Proyek NawakStudio' : 'Obrolan NawakNgobrol';
  const firstAssistant = share.messages.find((m) => m.role === 'assistant')?.content || share.messages[0]?.content || '';
  const bodySnippet = plainTextSnippet(firstAssistant, 140);
  const ogDesc = bodySnippet
    ? `${escapeHtml(surfaceLabel)} — ${bodySnippet}`
    : `${escapeHtml(surfaceLabel)} (Hanya Lihat) dibagikan dari NawakAi.`;
  const safeCanonical = escapeAttr(canonicalUrl);
  const dateLabel = escapeHtml(formatShareDate(share.created_at));
  const appHomeUrl = escapeAttr(canonicalUrl.replace(/\/s\/.*$/, '') || 'https://nawakai.onrender.com');

  const messagesHtml = share.messages
    .map((m) => {
      const isUser = m.role === 'user';
      const imgHtml = m.previewUrl
        ? `<div class="msg-img-wrap"><img src="${escapeAttr(m.previewUrl)}" alt="Lampiran gambar" loading="lazy" class="msg-img" /></div>`
        : '';
      const bodyHtml = isUser
        ? `<div class="user-text">${escapeHtml(m.content).replace(/\n/g, '<br />')}</div>`
        : `<div class="assistant-md">${renderMarkdownSafe(m.content)}</div>`;
      const timeHtml = m.createdAt
        ? `<div class="msg-time">${escapeHtml(m.createdAt)}</div>`
        : '';
      return isUser
        ? `<article class="msg msg-user"><div class="bubble-user">${bodyHtml}${imgHtml}${timeHtml}</div></article>`
        : `<article class="msg msg-assistant"><div class="role-label">NawakAi</div>${bodyHtml}${imgHtml}${timeHtml}</article>`;
    })
    .join('');

  const filesHtml = files
    .map((f, idx) => {
      const activeClass = idx === 0 ? ' is-active' : '';
      return `<section class="file-panel${activeClass}" data-file-index="${idx}">
        <div class="code-card">
          <div class="code-head">
            <span class="code-lang">${escapeHtml(f.path)} · ${escapeHtml(f.language)}</span>
            <button type="button" class="copy-code-btn" data-copy-code="1">Salin</button>
          </div>
          <pre><code>${escapeHtml(f.content)}</code></pre>
        </div>
      </section>`;
    })
    .join('');

  const fileChipsHtml = files
    .map((f, idx) => {
      const activeClass = idx === 0 ? ' is-active' : '';
      return `<button type="button" class="file-chip${activeClass}" data-file-tab="${idx}">${escapeHtml(f.path)}</button>`;
    })
    .join('');

  const previewTabHtml = previewFile
    ? `<button type="button" class="tab-btn" data-main-tab="preview">Preview</button>`
    : '';
  const previewPanelHtml = previewFile
    ? `<section class="main-panel" data-main-panel="preview">
        <div class="preview-note">Pratinjau sandbox read-only (${escapeHtml(previewFile.path)})</div>
        <iframe class="preview-frame" sandbox="allow-scripts" referrerpolicy="no-referrer" title="Preview ${escapeAttr(previewFile.path)}" src="/s/${encodeURIComponent(share.id)}/preview"></iframe>
      </section>`
    : '';

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${safeTitle} — NawakAi</title>
  <meta name="description" content="${ogDesc}" />
  <meta property="og:title" content="${ogTitle} — NawakAi" />
  <meta property="og:description" content="${ogDesc}" />
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${safeCanonical}" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${ogTitle} — NawakAi" />
  <meta name="twitter:description" content="${ogDesc}" />
  <meta name="theme-color" content="#000000" />
  <style nonce="${nonce}">
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #000000;
      color: #f1f3f4;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      -webkit-font-smoothing: antialiased;
      min-height: 100dvh;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: rgba(0, 0, 0, 0.88);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding: 12px 16px;
    }
    .topbar-inner {
      max-width: 820px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      text-decoration: none;
      color: #f1f3f4;
      font-weight: 700;
      font-size: 15px;
      letter-spacing: -0.02em;
    }
    .brand-dot {
      width: 10px;
      height: 10px;
      border-radius: 999px;
      background: #4fa3f7;
      flex-shrink: 0;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .btn {
      border: 0;
      border-radius: 999px;
      padding: 8px 14px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #1e1f20;
      color: #f1f3f4;
      transition: opacity .15s ease;
    }
    .btn:active { opacity: 0.78; }
    .btn-primary {
      background: #f1f3f4;
      color: #000000;
    }
    .container {
      max-width: 820px;
      margin: 0 auto;
      padding: 24px 16px 56px;
    }
    .hero {
      padding-bottom: 18px;
      margin-bottom: 20px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      background: #1e1f20;
      color: #9ecbff;
    }
    .date {
      font-size: 12px;
      color: #9aa0a6;
    }
    h1 {
      margin: 0;
      font-size: clamp(20px, 4vw, 28px);
      line-height: 1.25;
      letter-spacing: -0.02em;
      word-break: break-word;
    }
    .tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }
    .tab-btn {
      border: 0;
      border-radius: 999px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 600;
      background: #141517;
      color: #9aa0a6;
      cursor: pointer;
    }
    .tab-btn.is-active {
      background: #1e1f20;
      color: #f1f3f4;
    }
    .main-panel { display: none; }
    .main-panel.is-active { display: block; }
    .messages {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .msg-user {
      display: flex;
      justify-content: flex-end;
    }
    .bubble-user {
      max-width: min(85%, 640px);
      background: #1e1f20;
      color: #f1f3f4;
      border-radius: 22px;
      padding: 13px 17px;
      font-size: 14.5px;
      line-height: 1.55;
      word-break: break-word;
      overflow-wrap: anywhere;
    }
    .msg-assistant {
      max-width: 100%;
      color: #e8eaed;
      font-size: 15px;
      line-height: 1.65;
      word-break: break-word;
      overflow-wrap: anywhere;
    }
    .role-label {
      font-size: 12px;
      font-weight: 600;
      color: #9aa0a6;
      margin-bottom: 6px;
    }
    .msg-time {
      font-size: 11px;
      color: #80868b;
      margin-top: 8px;
    }
    .md-p { margin: 0 0 12px; }
    .md-p:last-child { margin-bottom: 0; }
    .md-h { margin: 16px 0 8px; font-weight: 700; line-height: 1.3; }
    .md-list { margin: 0 0 12px 20px; padding: 0; }
    .md-list li { margin-bottom: 6px; }
    .md-inline-code {
      background: #1e1f20;
      padding: 2px 6px;
      border-radius: 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9em;
    }
    .md-link { color: #8ab4f8; text-decoration: underline; }
    .code-card {
      background: #141517;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 16px;
      overflow: hidden;
      margin: 12px 0;
    }
    .code-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      background: #1e1f20;
      font-size: 11.5px;
      color: #bdc1c6;
    }
    .code-lang {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .copy-code-btn {
      border: 0;
      border-radius: 999px;
      min-height: 28px;
      padding: 4px 11px;
      background: rgba(255, 255, 255, 0.08);
      color: #f1f3f4;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      flex-shrink: 0;
      white-space: nowrap;
    }
    pre {
      margin: 0;
      padding: 14px;
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12.5px;
      line-height: 1.55;
      color: #e8eaed;
    }
    .msg-img-wrap { margin-top: 12px; }
    .msg-img {
      max-width: 100%;
      max-height: 460px;
      border-radius: 16px;
      display: block;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .file-chips {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 8px;
      margin-bottom: 8px;
    }
    .file-chip {
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: #141517;
      color: #bdc1c6;
      border-radius: 999px;
      padding: 6px 12px;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      white-space: nowrap;
      cursor: pointer;
    }
    .file-chip.is-active {
      background: #1e1f20;
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.24);
    }
    .file-panel { display: none; }
    .file-panel.is-active { display: block; }
    .preview-note {
      font-size: 12px;
      color: #9aa0a6;
      margin-bottom: 8px;
    }
    .preview-frame {
      width: 100%;
      min-height: 520px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 18px;
      background: #ffffff;
    }
    .footer {
      margin-top: 40px;
      padding-top: 18px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 12.5px;
      color: #9aa0a6;
    }
    .empty {
      background: #1e1f20;
      border-radius: 18px;
      padding: 20px;
      color: #bdc1c6;
      font-size: 13.5px;
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="${appHomeUrl}" target="_blank" rel="noopener noreferrer">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>NawakAi</span>
      </a>
      <div class="actions">
        <button type="button" class="btn" id="copy-link-btn" data-url="${safeCanonical}">Salin Tautan</button>
        <a class="btn btn-primary" href="${appHomeUrl}" target="_blank" rel="noopener noreferrer">Coba di NawakAi</a>
      </div>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <div class="meta-row">
        <span class="badge">Hanya Lihat (Read-Only)</span>
        <span class="badge">${surfaceLabel}</span>
        <span class="date">${dateLabel}</span>
      </div>
      <h1>${safeTitle}</h1>
    </section>

    ${
      isStudio
        ? `<div class="tabs" role="tablist">
             <button type="button" class="tab-btn is-active" data-main-tab="chat">Obrolan</button>
             <button type="button" class="tab-btn" data-main-tab="files">Berkas Proyek (${files.length})</button>
             ${previewTabHtml}
           </div>
           <section class="main-panel is-active" data-main-panel="chat">
             <div class="messages">${messagesHtml || '<div class="empty">Belum ada pesan pada proyek ini.</div>'}</div>
           </section>
           <section class="main-panel" data-main-panel="files">
             ${
               files.length > 0
                 ? `<div class="file-chips">${fileChipsHtml}</div>${filesHtml}`
                 : '<div class="empty">Tidak ada berkas publik yang tersedia pada proyek ini.</div>'
             }
           </section>
           ${previewPanelHtml}`
        : `<section class="messages">${messagesHtml || '<div class="empty">Belum ada pesan pada obrolan ini.</div>'}</section>`
    }

    <footer class="footer">
      <span>Salinan publik read-only dari NawakAi · Tidak memerlukan login.</span>
      <a class="btn" href="${appHomeUrl}" target="_blank" rel="noopener noreferrer">Coba di NawakAi</a>
    </footer>
  </main>

  <script nonce="${nonce}">
    (function () {
      function copyText(text, btn, doneLabel) {
        var orig = btn.textContent;
        function finish(ok) {
          if (!ok) return;
          btn.textContent = doneLabel;
          setTimeout(function () { btn.textContent = orig; }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { finish(true); }).catch(function () { fallback(); });
        } else {
          fallback();
        }
        function fallback() {
          try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            finish(true);
          } catch (_) {
            finish(false);
          }
        }
      }

      var copyLinkBtn = document.getElementById('copy-link-btn');
      if (copyLinkBtn) {
        copyLinkBtn.addEventListener('click', function () {
          copyText(copyLinkBtn.getAttribute('data-url') || window.location.href, copyLinkBtn, 'Tersalin');
        });
      }

      document.addEventListener('click', function (e) {
        var t = e.target;
        if (!(t instanceof HTMLElement)) return;
        var codeBtn = t.closest('[data-copy-code]');
        if (codeBtn) {
          var card = codeBtn.closest('.code-card');
          var codeEl = card ? card.querySelector('pre code') : null;
          if (codeEl) copyText(codeEl.textContent || '', codeBtn, 'Tersalin');
          return;
        }
        var mainTab = t.closest('[data-main-tab]');
        if (mainTab) {
          var target = mainTab.getAttribute('data-main-tab');
          document.querySelectorAll('[data-main-tab]').forEach(function (el) {
            el.classList.toggle('is-active', el.getAttribute('data-main-tab') === target);
          });
          document.querySelectorAll('[data-main-panel]').forEach(function (el) {
            el.classList.toggle('is-active', el.getAttribute('data-main-panel') === target);
          });
          return;
        }
        var fileTab = t.closest('[data-file-tab]');
        if (fileTab) {
          var idx = fileTab.getAttribute('data-file-tab');
          document.querySelectorAll('[data-file-tab]').forEach(function (el) {
            el.classList.toggle('is-active', el.getAttribute('data-file-tab') === idx);
          });
          document.querySelectorAll('[data-file-index]').forEach(function (el) {
            el.classList.toggle('is-active', el.getAttribute('data-file-index') === idx);
          });
        }
      });
    })();
  </script>
</body>
</html>`;
}

export function renderNotFoundShareHtml(appHomeUrl: string, nonce?: string): string {
  const safeHome = escapeAttr(appHomeUrl || 'https://nawakai.onrender.com');
  const styleAttr = nonce ? ` nonce="${escapeAttr(nonce)}"` : '';
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Tautan Tidak Tersedia — NawakAi</title>
  <meta name="theme-color" content="#000000" />
  <style${styleAttr}>
    html, body { margin:0; padding:0; background:#000000; color:#f1f3f4; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; min-height:100dvh; display:flex; align-items:center; justify-content:center; }
    .card { background:#1e1f20; border-radius:24px; padding:28px 24px; max-width:420px; margin:16px; text-align:center; }
    h1 { font-size:20px; margin:0 0 10px; }
    p { font-size:14px; color:#bdc1c6; line-height:1.5; margin:0 0 20px; }
    a { display:inline-block; background:#f1f3f4; color:#000000; text-decoration:none; font-weight:600; font-size:13px; padding:10px 18px; border-radius:999px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Tautan tidak tersedia</h1>
    <p>Tautan bagikan ini tidak ditemukan, sudah kedaluwarsa, atau telah dinonaktifkan oleh pemiliknya.</p>
    <a href="${safeHome}">Coba di NawakAi</a>
  </div>
</body>
</html>`;
}
