import type { StudioFile } from '../types/nawakai';

const COMPLETE_HTML_RE = /<!doctype\s+html\b|<html[\s>]|<body[\s>]/i;
const STARTS_WITH_HTML_DOC_RE = /^(?:<!--[\s\S]*?-->\s*)*(?:<!doctype\s+html\b|<html[\s>])/i;
const REACT_IMPORT_RE =
  /\bimport\s+(?:type\s+)?(?:React|\{[^}]*\}|\*\s+as\s+React)\s*(?:,\s*\{[^}]*\})?\s*from\s+['"]react['"]/i;
const EXPORT_DEFAULT_RE = /\bexport\s+default\b/;
const EXPORT_DEFAULT_DECL_RE = /\bexport\s+default\s+(?:async\s+)?(?:function|class|const|let)\b/;
const JSX_RETURN_RE = /\breturn\s*\(\s*<[A-Za-z!>]/;
const REACT_DOM_RE = /\bReactDOM\s*\.\s*(?:createRoot|render)\b/;
const TSX_INTERFACE_RE = /^\s*(?:export\s+)?interface\s+[A-Z][\w$]*\b/m;
const TSX_TYPE_RE = /^\s*(?:export\s+)?type\s+[A-Z][\w$]*\s*=/m;
const GENERIC_HOOK_RE = /\b(?:useState|useRef|useMemo|useCallback|useReducer|useContext)\s*</;
const PLAIN_MODULE_GUARD_RE =
  /^\s*(?:import\s+(?:type\s+)?[\w{*'"]|export\s+(?:default|function|const|let|var|class|interface|type|enum|\{)|interface\s+[A-Z][\w$]*\s*[{<])/m;
const JSX_TAG_RE = /<[A-Za-z][A-Za-z0-9]*(?:\s+[^>]*)?>/;

function hasStrongReactOrTsxSyntax(code: string): boolean {
  const trimmed = code.trim();
  if (!trimmed) return false;
  if (REACT_IMPORT_RE.test(trimmed)) return true;
  if (REACT_DOM_RE.test(trimmed)) return true;
  if (EXPORT_DEFAULT_DECL_RE.test(trimmed)) return true;
  if (GENERIC_HOOK_RE.test(trimmed)) return true;
  if (TSX_INTERFACE_RE.test(trimmed) && (EXPORT_DEFAULT_RE.test(trimmed) || JSX_RETURN_RE.test(trimmed) || JSX_TAG_RE.test(trimmed))) {
    return true;
  }
  if (TSX_TYPE_RE.test(trimmed) && (EXPORT_DEFAULT_RE.test(trimmed) || JSX_RETURN_RE.test(trimmed))) {
    return true;
  }
  if (
    EXPORT_DEFAULT_RE.test(trimmed) &&
    (/(?:function|const|class)\s+[A-Z]/.test(trimmed) || /<\s*[A-Za-z][^>]*>/.test(trimmed))
  ) {
    return true;
  }
  if (JSX_RETURN_RE.test(trimmed)) return true;
  return false;
}

export function isCompleteHtmlDocument(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  const trimmed = code.trim();
  if (!trimmed) return false;
  if (!COMPLETE_HTML_RE.test(trimmed)) return false;

  // Reject React/TSX files that happen to mention <html> or <body> inside strings or comments
  if (!STARTS_WITH_HTML_DOC_RE.test(trimmed) && hasStrongReactOrTsxSyntax(trimmed)) {
    return false;
  }

  return true;
}

export function isReactComponentCode(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  const trimmed = code.trim();
  if (!trimmed) return false;
  if (isCompleteHtmlDocument(trimmed)) return false;
  return hasStrongReactOrTsxSyntax(trimmed);
}

export interface ReactTransformResult {
  transformedCode: string;
  defaultExportName: string | null;
  shimmedIconLibraries: string[];
  ignoredModules: string[];
}

function parseNamedBindings(specifierBlock: string): string[] {
  return specifierBlock
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((part) => !/^type\s+/.test(part))
    .map((part) => part.replace(/\s+as\s+/g, ': '))
    .filter(Boolean);
}

function isIconLibrary(source: string): boolean {
  return (
    source === 'lucide-react' ||
    source.startsWith('lucide-react/') ||
    source.startsWith('react-icons') ||
    source.startsWith('@heroicons/') ||
    source.startsWith('@tabler/icons-react') ||
    source.startsWith('phosphor-react')
  );
}

/**
 * Strips/shims ES module imports & exports so React JSX/TSX code runs directly
 * inside a sandboxed iframe using React 18 UMD + @babel/standalone.
 */
export function transformReactSourceForPreview(rawCode: string): ReactTransformResult {
  const shimmedIconLibraries: string[] = [];
  const ignoredModules: string[] = [];
  const iconBindings: string[] = [];
  const reactHookBindings: string[] = [];
  let defaultExportName: string | null = null;

  let code = (rawCode || '').replace(/\r\n/g, '\n');

  // 1. Handle side-effect imports (CSS, fonts, unknown)
  code = code.replace(/^\s*import\s+['"]([^'"]+)['"]\s*;?\s*$/gm, (_m, mod: string) => {
    if (!/\.css(\?.*)?$/i.test(mod)) {
      ignoredModules.push(mod);
    }
    return `/* CSS/side-effect module '${mod}' skipped in preview */`;
  });

  // 2. Handle all `import ... from 'module'` (single or multi-line without bleeding across statements)
  code = code.replace(
    /^\s*import\s+(type\s+)?((?:[^{};\n]+|\{[^}]*\})+?)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_m, typeOnly: string | undefined, clause: string, mod: string) => {
      if (typeOnly) return '';
      const cleanClause = clause.replace(/\s+/g, ' ').trim();

      // CSS module imports
      if (/\.(css|scss|sass|less)(\?.*)?$/i.test(mod)) {
        return `/* CSS import '${mod}' handled by Tailwind CDN */`;
      }

      // React / ReactDOM imports
      if (mod === 'react') {
        const namedMatch = cleanClause.match(/\{([^}]*)\}/);
        if (namedMatch) {
          reactHookBindings.push(...parseNamedBindings(namedMatch[1]));
        }
        return `/* react import shimmed to window.React */`;
      }
      if (mod === 'react-dom' || mod === 'react-dom/client') {
        return `/* react-dom import shimmed to window.ReactDOM */`;
      }

      // Icon libraries (lucide-react, heroicons, react-icons, etc.)
      if (isIconLibrary(mod)) {
        if (!shimmedIconLibraries.includes(mod)) {
          shimmedIconLibraries.push(mod);
        }
        const namedMatch = cleanClause.match(/\{([^}]*)\}/);
        if (namedMatch) {
          const parsed = parseNamedBindings(namedMatch[1]);
          for (const binding of parsed) {
            const [imported, local] = binding.includes(':')
              ? binding.split(':').map((s) => s.trim())
              : [binding, binding];
            iconBindings.push(
              `const ${local} = window.__NAWAK_ICON_PROXY__[${JSON.stringify(imported)}];`
            );
          }
        }
        return `/* icon library '${mod}' shimmed with SVG placeholders */`;
      }

      // Unknown third-party imports — strip safely & record name
      if (!ignoredModules.includes(mod)) {
        ignoredModules.push(mod);
      }
      return `/* module '${mod}' omitted in sandbox preview */`;
    }
  );

  // 3. Transform exports
  // export default async function Name(
  code = code.replace(
    /\bexport\s+default\s+async\s+function\s+([A-Za-z_$][\w$]*)/,
    (_m, name: string) => {
      defaultExportName = name;
      return `async function ${name}`;
    }
  );
  // export default function Name(
  code = code.replace(
    /\bexport\s+default\s+function\s+([A-Za-z_$][\w$]*)/,
    (_m, name: string) => {
      defaultExportName = name;
      return `function ${name}`;
    }
  );
  // export default class Name
  code = code.replace(
    /\bexport\s+default\s+class\s+([A-Za-z_$][\w$]*)/,
    (_m, name: string) => {
      defaultExportName = name;
      return `class ${name}`;
    }
  );
  // export default function(  (anonymous)
  code = code.replace(/\bexport\s+default\s+function\s*\(/, () => {
    defaultExportName = '__NawakDefaultApp__';
    return 'function __NawakDefaultApp__(';
  });
  // export default () => / export default (props) =>
  code = code.replace(/\bexport\s+default\s+(\([^)]*\)\s*=>)/, (_m, arrow: string) => {
    defaultExportName = '__NawakDefaultApp__';
    return `const __NawakDefaultApp__ = ${arrow}`;
  });
  // export default Identifier;
  code = code.replace(
    /\bexport\s+default\s+(?!(?:async|function|class|interface|type|enum)\b)([A-Za-z_$][\w$]*)\s*;?/g,
    (_m, name: string) => {
      defaultExportName = name;
      return `window.__NAWAK_PREVIEW_APP__ = ${name};`;
    }
  );

  // Strip remaining named `export` keywords while keeping TS interface/type declarations intact for Babel
  code = code.replace(
    /^\s*export\s+(?=(?:async\s+)?(?:function|const|let|var|class|interface|type|enum)\b)/gm,
    ''
  );
  // Remove `export { ... };` re-export lines
  code = code.replace(/^\s*export\s*\{[^}]*\}\s*;?\s*$/gm, '');

  // Ensure standard React hooks + any extra imported bindings are destructured once
  const standardHooks = [
    'useState',
    'useEffect',
    'useMemo',
    'useRef',
    'useCallback',
    'useContext',
    'useReducer',
    'useLayoutEffect',
    'createContext',
    'Fragment',
    'memo',
    'forwardRef',
  ];
  const mergedHooks = Array.from(new Set([...standardHooks, ...reactHookBindings]));
  const prelude = [
    `const React = window.React;`,
    `const { ${mergedHooks.join(', ')} } = React;`,
    ...iconBindings,
  ].join('\n');

  const assignExport = defaultExportName
    ? `\nwindow.__NAWAK_PREVIEW_APP__ = typeof ${defaultExportName} !== 'undefined' ? ${defaultExportName} : window.__NAWAK_PREVIEW_APP__;\n`
    : `\nif (!window.__NAWAK_PREVIEW_APP__ && typeof App !== 'undefined') { window.__NAWAK_PREVIEW_APP__ = App; }\n`;

  return {
    transformedCode: `${prelude}\n\n${code}\n${assignExport}`,
    defaultExportName,
    shimmedIconLibraries,
    ignoredModules,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForInlineScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/<\/script/gi, '<\\/script')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildReactPreviewHtml(rawCode: string, title = 'NawakAi Studio Preview'): string {
  const safeTitle = escapeHtml(title || 'NawakAi Studio Preview');
  const transformed = transformReactSourceForPreview(rawCode);
  const serializedSource = safeJsonForInlineScript(transformed.transformedCode);
  const serializedIgnored = safeJsonForInlineScript(transformed.ignoredModules);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    html, body, #root {
      margin: 0;
      padding: 0;
      min-height: 100%;
      width: 100%;
      overflow-x: hidden;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
    .nawak-preview-loader {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 24px;
      color: #475569;
      font-size: 13px;
      font-weight: 500;
      background: #ffffff;
    }
    .nawak-preview-spinner {
      width: 16px;
      height: 16px;
      border-radius: 9999px;
      border: 2px solid #cbd5e1;
      border-top-color: #2563eb;
      animation: nawakSpin 0.75s linear infinite;
      flex-shrink: 0;
    }
    @keyframes nawakSpin {
      to { transform: rotate(360deg); }
    }
    .nawak-err-card {
      margin: 16px;
      padding: 16px 18px;
      border-radius: 16px;
      background: #1f1215;
      border: 1.5px solid #ef4444;
      color: #fee2e2;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      line-height: 1.55;
      white-space: pre-wrap;
      word-break: break-word;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.16);
    }
    .nawak-err-title {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 14px;
      font-weight: 700;
      color: #fca5a5;
      margin-bottom: 8px;
    }
    .nawak-err-meta {
      margin-top: 8px;
      color: rgba(254, 202, 202, 0.8);
      font-size: 11px;
    }
  </style>
</head>
<body>
  <div id="root">
    <div class="nawak-preview-loader" role="status" aria-live="polite">
      <span class="nawak-preview-spinner" aria-hidden="true"></span>
      <span>Memuat pratinjau React...</span>
    </div>
  </div>
  <script>
    (function () {
      var rootEl = document.getElementById('root');

      function showTechnicalError(title, detail, meta) {
        if (!rootEl) return;
        rootEl.innerHTML = '';
        var card = document.createElement('div');
        card.className = 'nawak-err-card';
        var h = document.createElement('div');
        h.className = 'nawak-err-title';
        h.textContent = title || 'Kesalahan Render Preview React';
        var body = document.createElement('div');
        body.textContent = detail || 'Terjadi kesalahan saat menjalankan komponen React.';
        card.appendChild(h);
        card.appendChild(body);
        if (meta) {
          var m = document.createElement('div');
          m.className = 'nawak-err-meta';
          m.textContent = meta;
          card.appendChild(m);
        }
        rootEl.appendChild(card);
      }

      window.addEventListener('error', function (evt) {
        var loc = evt.lineno ? 'Baris ' + evt.lineno + (evt.colno ? ':' + evt.colno : '') : '';
        showTechnicalError(
          'Runtime Error pada Preview React',
          (evt.error && evt.error.name ? evt.error.name + ': ' : '') + (evt.message || 'Unknown error'),
          loc
        );
      });

      window.addEventListener('unhandledrejection', function (evt) {
        var reason = evt.reason;
        showTechnicalError(
          'Unhandled Promise Rejection',
          reason && reason.message ? reason.message : String(reason || 'Promise gagal')
        );
      });

      if (!window.React || !window.ReactDOM || !window.Babel) {
        showTechnicalError(
          'Runtime React Preview Tidak Dapat Dimuat',
          'CDN React 18, ReactDOM, atau @babel/standalone gagal dimuat. Pastikan koneksi internet aktif lalu muat ulang preview.',
          'Mode offline/jaringan terbatas — kode sumber tetap aman di tab Berkas/Chat.'
        );
        return;
      }

      // Lightweight SVG placeholder Proxy for lucide-react & common icon libraries
      window.__NAWAK_ICON_PROXY__ = new Proxy({}, {
        get: function (_target, iconName) {
          if (iconName === '__esModule') return true;
          return function NawakShimIcon(props) {
            var p = props || {};
            var size = p.size || 20;
            var stroke = p.color || 'currentColor';
            var sw = p.strokeWidth || 2;
            var cls = p.className || '';
            return window.React.createElement(
              'svg',
              {
                width: size,
                height: size,
                viewBox: '0 0 24 24',
                fill: 'none',
                stroke: stroke,
                strokeWidth: sw,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                className: cls,
                'aria-hidden': 'true',
                'data-icon-shim': String(iconName),
              },
              window.React.createElement('circle', { cx: 12, cy: 12, r: 9, opacity: 0.35 }),
              window.React.createElement('path', { d: 'M9 12h6M12 9v6' })
            );
          };
        }
      });

      var ignoredModules = ${serializedIgnored};
      if (ignoredModules && ignoredModules.length) {
        console.info('[NawakAi Preview] Modul eksternal dilewati:', ignoredModules.join(', '));
      }

      class ErrorBoundary extends window.React.Component {
        constructor(props) {
          super(props);
          this.state = { error: null };
        }
        static getDerivedStateFromError(error) {
          return { error: error };
        }
        componentDidCatch(error) {
          this.setState({ error: error });
        }
        render() {
          if (this.state.error) {
            var err = this.state.error;
            return window.React.createElement(
              'div',
              { className: 'nawak-err-card' },
              window.React.createElement('div', { className: 'nawak-err-title' }, 'ErrorBoundary · Gagal Merender Komponen'),
              window.React.createElement('div', null, (err.name || 'Error') + ': ' + (err.message || String(err)))
            );
          }
          return this.props.children;
        }
      }

      var rawTransformed = ${serializedSource};
      try {
        var compiled = window.Babel.transform(rawTransformed, {
          presets: [['react', { runtime: 'classic' }], 'typescript'],
          filename: 'App.tsx',
        }).code;

        // eslint-disable-next-line no-new-func
        new Function(compiled)();

        var AppComponent =
          window.__NAWAK_PREVIEW_APP__ ||
          (typeof window.App !== 'undefined' ? window.App : null);

        if (!AppComponent) {
          showTechnicalError(
            'Komponen Root Tidak Ditemukan',
            'Pastikan kode memiliki export default function App() atau komponen utama yang diekspor.'
          );
          return;
        }

        var root = window.ReactDOM.createRoot(rootEl);
        root.render(
          window.React.createElement(
            ErrorBoundary,
            null,
            window.React.createElement(AppComponent)
          )
        );
      } catch (err) {
        var msg = err && err.message ? err.message : String(err);
        var lineMeta = err && err.loc && err.loc.line
          ? 'Baris ' + err.loc.line + (err.loc.column ? ':' + err.loc.column : '')
          : '';
        showTechnicalError(
          'Kesalahan Kompilasi JSX/TSX',
          (err && err.name ? err.name + ': ' : '') + msg,
          lineMeta
        );
      }
    })();
  </script>
</body>
</html>`;
}

function buildPartialHtmlPreviewHtml(fragment: string, title = 'NawakAi Studio Preview'): string {
  const safeTitle = escapeHtml(title || 'NawakAi Studio Preview');
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
      width: 100%;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
  </style>
</head>
<body class="bg-white text-slate-900">
${fragment}
</body>
</html>`;
}

const STUB_PLACEHOLDER_PATTERNS =
  /\b(web\s+app\s+react\s*\+\s*tailwind\s+responsif|buatkan\s+(?:web\s+app|website|aplikasi)|placeholder|sedang\s+disiapkan|pratinjau\s+akan\s+muncul|belum\s+ada\s+kode|template\s+awal|coming\s+soon|starter\s+template)\b/i;
const REAL_UI_STRUCTURE_RE =
  /<(?:style|script|button|input|textarea|select|form|nav|header|footer|canvas|svg|table|img)\b|tailwindcss|class(?:Name)?\s*=\s*["'][^"']+["']|onclick\s*=|style\s*=\s*["'][^"']+["']/i;
const PREVIEWABLE_HTML_FRAGMENT_RE =
  /<canvas|<div|<main|<section|<header|<article|<form|<table|<h[1-6]|<p[\s>]/i;

/**
 * Detects default scaffold/placeholder HTML files that only contain a short title/prompt
 * or lack meaningful UI, CSS, or interactive structure.
 */
export function isStubPlaceholderHtml(content: string): boolean {
  if (!content || typeof content !== 'string') return true;
  const trimmed = content.trim();
  if (!trimmed) return true;
  if (hasStrongReactOrTsxSyntax(trimmed)) return false;

  const plainText = trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (trimmed.length < 350 && STUB_PLACEHOLDER_PATTERNS.test(trimmed)) {
    return true;
  }
  if (trimmed.length < 350 && !REAL_UI_STRUCTURE_RE.test(trimmed)) {
    return true;
  }
  if (
    plainText.length < 180 &&
    STUB_PLACEHOLDER_PATTERNS.test(plainText) &&
    !/<(?:button|input|form|canvas|svg|table)\b/i.test(trimmed)
  ) {
    return true;
  }
  return false;
}

function isPreviewableCodeExt(path: string): boolean {
  const lower = path.toLowerCase();
  return (
    lower.endsWith('.tsx') ||
    lower.endsWith('.jsx') ||
    lower.endsWith('.js') ||
    lower.endsWith('.ts') ||
    lower.endsWith('.html')
  );
}

/**
 * Resolves the highest-priority preview document for a Studio project (newest files win):
 * a. activeFilePath containing React/TSX -> buildReactPreviewHtml
 * b. activeFilePath containing complete, non-stub HTML (not React/TSX) -> raw HTML
 * c. Any file (newest first, including .html) containing React/TSX -> buildReactPreviewHtml
 * d. Complete, non-stub .html (newest first, not React/TSX) -> raw HTML
 * e. Plain, non-stub .html fragment (newest first, no import/export/interface) -> wrapped HTML
 * f. null (caller falls back to buildSynthesizedPreviewHtml)
 */
export function resolveStudioPreviewHtml(
  files: StudioFile[],
  projectName?: string,
  activeFilePath?: string
): { html: string | null; kind: 'html' | 'react' | 'none' } {
  const list = files ?? [];
  const reversed = [...list].reverse();
  const title = projectName || 'NawakAi Studio Preview';

  const activeFile = activeFilePath
    ? reversed.find((f) => f.path === activeFilePath && f.content && f.content.trim().length > 0) ?? null
    : null;

  if (activeFile) {
    // a. activeFilePath is React/TSX
    if (isPreviewableCodeExt(activeFile.path) && isReactComponentCode(activeFile.content)) {
      return {
        html: buildReactPreviewHtml(activeFile.content, title),
        kind: 'react',
      };
    }
    // b. activeFilePath is complete non-stub HTML (not React/TSX)
    if (
      activeFile.path.toLowerCase().endsWith('.html') &&
      isCompleteHtmlDocument(activeFile.content) &&
      !isReactComponentCode(activeFile.content) &&
      !isStubPlaceholderHtml(activeFile.content)
    ) {
      return { html: activeFile.content, kind: 'html' };
    }
  }

  // c. Newest React JSX / TSX / JS / TS / .html component
  const reactFile = reversed.find(
    (f) =>
      isPreviewableCodeExt(f.path) &&
      f.content &&
      f.content.trim().length > 0 &&
      isReactComponentCode(f.content)
  );
  if (reactFile) {
    return {
      html: buildReactPreviewHtml(reactFile.content, title),
      kind: 'react',
    };
  }

  // d. Newest complete non-stub HTML document (strictly excluding React/TSX files)
  const completeHtmlFile = reversed.find(
    (f) =>
      f.path.toLowerCase().endsWith('.html') &&
      isCompleteHtmlDocument(f.content) &&
      !isReactComponentCode(f.content) &&
      !isStubPlaceholderHtml(f.content)
  );
  if (completeHtmlFile) {
    return { html: completeHtmlFile.content, kind: 'html' };
  }

  // e. Newest plain non-stub HTML fragment (strictly excluding import/export/interface modules)
  const partialHtmlFile = reversed.find(
    (f) =>
      f.path.toLowerCase().endsWith('.html') &&
      !PLAIN_MODULE_GUARD_RE.test(f.content) &&
      !isStubPlaceholderHtml(f.content) &&
      PREVIEWABLE_HTML_FRAGMENT_RE.test(f.content)
  );
  if (partialHtmlFile) {
    return {
      html: buildPartialHtmlPreviewHtml(partialHtmlFile.content, title),
      kind: 'html',
    };
  }

  // f. No previewable code available
  return { html: null, kind: 'none' };
}
