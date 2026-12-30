import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Laptop,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type { StudioProject } from '../types/nawakai';
import {
  buildReactPreviewHtml,
  isCompleteHtmlDocument,
  isReactComponentCode,
  isStubPlaceholderHtml,
  resolveStudioPreviewHtml,
} from '../utils/reactPreviewRunner';

export type PreviewDeviceMode = 'phone' | 'fold' | 'ipad' | 'laptop';

export interface AndroidScreenPreviewSpec {
  title: string;
  filePath: string;
  texts: string[];
  buttons: string[];
  hasTextField: boolean;
  navTabs: string[];
}

interface StudioPreviewStageProps {
  project: StudioProject;
  previewHtml: string | null;
  activeFilePath?: string;
  androidScreens: AndroidScreenPreviewSpec[];
  isGenerating: boolean;
  reducedMotion: boolean;
  onOpenFiles: () => void;
}

const FoldableDeviceIcon: React.FC<{ className?: string }> = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="2.5" y="4" width="19" height="16" rx="2.5" />
    <line x1="12" y1="4" x2="12" y2="20" strokeWidth="1.25" />
    <line x1="10.75" y1="4" x2="13.25" y2="4" strokeWidth="2.3" />
    <line x1="10.75" y1="20" x2="13.25" y2="20" strokeWidth="2.3" />
    <rect x="4.75" y="7" width="5" height="3.2" rx="0.8" strokeWidth="1.2" />
    <line x1="4.75" y1="13" x2="9.75" y2="13" strokeWidth="1.2" />
    <line x1="4.75" y1="16" x2="8.5" y2="16" strokeWidth="1.2" />
    <rect x="14.25" y="7" width="5" height="10" rx="1" strokeWidth="1.2" />
  </svg>
);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildSynthesizedPreviewHtml(
  project: StudioProject,
  deviceMode: PreviewDeviceMode,
  androidScreens: AndroidScreenPreviewSpec[],
  isGenerating: boolean
): string {
  const isTwoPane = deviceMode === 'fold' || deviceMode === 'ipad' || deviceMode === 'laptop';
  const isDesktop = deviceMode === 'laptop';
  const safeName = escapeHtml(project.name);
  const safeGoal = escapeHtml(project.goal);

  const codeTexts: string[] = [];
  const codeButtons: string[] = [];
  const extractedTabs: string[] = [];
  let hasInput = false;

  if (androidScreens.length > 0) {
    androidScreens.forEach((sc) => {
      sc.texts.forEach((t) => {
        if (!codeTexts.includes(t)) codeTexts.push(t);
      });
      sc.buttons.forEach((b) => {
        if (!codeButtons.includes(b)) codeButtons.push(b);
      });
      sc.navTabs.forEach((tab) => {
        if (!extractedTabs.includes(tab)) extractedTabs.push(tab);
      });
      if (sc.hasTextField) hasInput = true;
    });
  } else {
    for (const file of project.files) {
      const headingMatches = file.content.matchAll(/<h[1-3][^>]*>([^<]{2,64})<\/h[1-3]>/gi);
      for (const m of headingMatches) {
        const clean = m[1].trim();
        if (clean && !codeTexts.includes(clean)) codeTexts.push(clean);
      }
      const btnMatches = file.content.matchAll(/<button[^>]*>([^<]{2,36})<\/button>/gi);
      for (const m of btnMatches) {
        const clean = m[1].trim();
        if (clean && !codeButtons.includes(clean)) codeButtons.push(clean);
      }
      if (/<input|<textarea/i.test(file.content)) hasInput = true;
    }
  }

  const tabs =
    extractedTabs.length > 0
      ? extractedTabs.slice(0, 4)
      : project.type === 'android'
        ? ['Beranda', 'Aktivitas', 'Eksplor', 'Profil']
        : project.type === 'game'
          ? ['Main', 'Skor', 'Toko', 'Pengaturan']
          : ['Ringkasan', 'Utama', 'Data', 'Setelan'];

  const screens =
    androidScreens.length > 0
      ? androidScreens
      : [
          {
            title: project.name,
            filePath: project.files[0]?.path || 'AppScreen',
            texts:
              codeTexts.length > 0
                ? codeTexts.slice(0, 5)
                : [
                    project.goal,
                    isGenerating
                      ? 'Menyusun komponen antarmuka & interaksi langsung...'
                      : 'Tampilan aktif siap diuji langsung di panggung multi-perangkat.',
                  ],
            buttons: codeButtons.length > 0 ? codeButtons.slice(0, 3) : ['Mulai Sekarang', 'Simpan'],
            hasTextField: hasInput || /form|login|daftar|cari|input|catatan|kasir/i.test(project.goal),
            navTabs: tabs,
          },
        ];

  const screensJson = JSON.stringify(screens).replace(/<\/script>/gi, '<\\/script>');
  const tabsJson = JSON.stringify(tabs).replace(/<\/script>/gi, '<\\/script>');

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeName}</title>
<style>
  :root {
    --bg: #f6f8fc;
    --surface: #ffffff;
    --surface-tonal: #eef3fb;
    --surface-high: #e4ecf8;
    --primary: #1a56db;
    --primary-soft: #dbe7ff;
    --on-primary: #ffffff;
    --text: #111827;
    --muted: #526077;
    --border: rgba(15, 23, 42, 0.09);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); }
  .shell { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
  .topbar {
    height: 54px; flex-shrink: 0; padding: 0 18px;
    background: var(--surface); border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
  }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .brand-badge {
    width: 30px; height: 30px; border-radius: 10px;
    background: linear-gradient(135deg, #1a56db, #4f46e5); color: #fff;
    display: grid; place-items: center; font-weight: 700; font-size: 13px; flex-shrink: 0;
  }
  .brand-title { font-weight: 700; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .chip {
    font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 999px;
    background: var(--primary-soft); color: var(--primary); white-space: nowrap;
  }
  .workspace { flex: 1; min-height: 0; display: flex; overflow: hidden; }
  .rail {
    width: ${isDesktop ? '210px' : '180px'}; flex-shrink: 0;
    background: var(--surface); border-right: 1px solid var(--border);
    padding: 14px 10px; display: ${isTwoPane ? 'flex' : 'none'}; flex-direction: column; gap: 6px;
  }
  .rail-item {
    width: 100%; border: 0; background: transparent; color: var(--muted);
    text-align: left; font-size: 12.5px; font-weight: 600; padding: 10px 12px; border-radius: 14px;
    cursor: pointer; display: flex; align-items: center; gap: 8px;
  }
  .rail-item.active { background: var(--primary-soft); color: var(--primary); }
  .content {
    flex: 1; min-width: 0; overflow-y: auto; padding: ${isTwoPane ? '18px' : '14px'};
    display: grid; gap: 14px; align-content: start;
    grid-template-columns: ${isTwoPane ? 'minmax(0, 1.05fr) minmax(0, 1fr)' : 'minmax(0, 1fr)'};
  }
  .card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 20px;
    padding: 16px; display: flex; flex-direction: column; gap: 12px;
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
  }
  .hero {
    ${isTwoPane ? 'grid-column: 1 / -1;' : ''}
    background: linear-gradient(135deg, #eef4ff 0%, #f8faff 100%);
    border: 1px solid rgba(26, 86, 219, 0.14);
  }
  .eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--primary); }
  h1 { font-size: ${isTwoPane ? '19px' : '17px'}; line-height: 1.3; font-weight: 700; }
  p { font-size: 13px; line-height: 1.5; color: var(--muted); }
  .input-box {
    width: 100%; border: 1px solid var(--border); background: var(--surface-tonal);
    border-radius: 14px; padding: 10px 12px; font-size: 13px; color: var(--text); outline: none;
  }
  .input-box:focus { border-color: var(--primary); background: var(--surface); }
  .btn-row { display: flex; flex-wrap: wrap; gap: 8px; }
  .btn {
    border: 0; border-radius: 999px; padding: 9px 15px; font-size: 12.5px; font-weight: 600;
    cursor: pointer; background: var(--primary); color: var(--on-primary);
    transition: transform 0.14s ease, opacity 0.14s ease;
  }
  .btn.secondary { background: var(--surface-high); color: var(--text); }
  .btn:active { transform: scale(0.96); }
  .list-row {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 10px 12px; border-radius: 14px; background: var(--surface-tonal); font-size: 12.5px;
  }
  .status-pill {
    font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 999px;
    background: #dcfce7; color: #166534;
  }
  .bottombar {
    height: 58px; flex-shrink: 0; background: var(--surface); border-top: 1px solid var(--border);
    display: ${isTwoPane ? 'none' : 'grid'}; grid-auto-flow: column; grid-auto-columns: 1fr; padding: 6px 8px; gap: 4px;
  }
  .tab-btn {
    border: 0; background: transparent; color: var(--muted); border-radius: 14px;
    font-size: 11px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center;
  }
  .tab-btn.active { background: var(--primary-soft); color: var(--primary); }
  .toast {
    position: fixed; left: 50%; bottom: ${isTwoPane ? '18px' : '70px'}; transform: translateX(-50%) translateY(16px);
    background: #111827; color: #fff; font-size: 12px; font-weight: 500;
    padding: 8px 14px; border-radius: 999px; opacity: 0; pointer-events: none;
    transition: opacity 0.2s ease, transform 0.2s ease; box-shadow: 0 8px 24px rgba(0,0,0,0.22);
  }
  .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
</style>
</head>
<body>
<div class="shell">
  <header class="topbar">
    <div class="brand">
      <div class="brand-badge">${escapeHtml((project.name || 'N').slice(0, 1).toUpperCase())}</div>
      <div class="brand-title">${safeName}</div>
    </div>
    <span class="chip" id="modeBadge">${project.type === 'android' ? 'Material 3 Live' : isGenerating ? 'Merakit UI...' : 'Pratinjau Interaktif'}</span>
  </header>
  <div class="workspace">
    <aside class="rail" id="railNav"></aside>
    <main class="content" id="mainContent">
      <section class="card hero">
        <span class="eyebrow" id="activeTabLabel">Utama</span>
        <h1>${safeName}</h1>
        <p>${safeGoal}</p>
        <div class="btn-row" id="heroButtons"></div>
      </section>
      <section class="card" id="primaryCard"></section>
      <section class="card" id="secondaryCard"></section>
    </main>
  </div>
  <nav class="bottombar" id="bottomNav"></nav>
</div>
<div class="toast" id="toast"></div>
<script>
  const SCREENS = ${screensJson};
  const TABS = ${tabsJson};
  let activeTab = 0;

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }

  function renderNav() {
    const rail = document.getElementById('railNav');
    const bottom = document.getElementById('bottomNav');
    rail.innerHTML = '';
    bottom.innerHTML = '';
    TABS.forEach((tab, idx) => {
      const rBtn = document.createElement('button');
      rBtn.className = 'rail-item' + (idx === activeTab ? ' active' : '');
      rBtn.textContent = tab;
      rBtn.onclick = () => { activeTab = idx; renderAll(); };
      rail.appendChild(rBtn);

      const bBtn = document.createElement('button');
      bBtn.className = 'tab-btn' + (idx === activeTab ? ' active' : '');
      bBtn.textContent = tab;
      bBtn.onclick = () => { activeTab = idx; renderAll(); };
      bottom.appendChild(bBtn);
    });
  }

  function renderAll() {
    renderNav();
    const screen = SCREENS[activeTab % SCREENS.length] || SCREENS[0];
    document.getElementById('activeTabLabel').textContent = TABS[activeTab] + ' · ' + screen.title;

    const heroBtns = document.getElementById('heroButtons');
    heroBtns.innerHTML = '';
    const btns = screen.buttons && screen.buttons.length ? screen.buttons : ['Uji Aksi', 'Detail'];
    btns.forEach((label, i) => {
      const btn = document.createElement('button');
      btn.className = 'btn' + (i > 0 ? ' secondary' : '');
      btn.textContent = label;
      btn.onclick = () => showToast(label + ' dijalankan');
      heroBtns.appendChild(btn);
    });

    const pCard = document.getElementById('primaryCard');
    pCard.innerHTML = '<div class="eyebrow">Komponen Aktif</div>';
    if (screen.hasTextField) {
      const inp = document.createElement('input');
      inp.className = 'input-box';
      inp.placeholder = 'Ketik untuk mencoba input...';
      inp.onkeydown = (e) => { if (e.key === 'Enter' && inp.value.trim()) showToast('Input: ' + inp.value.trim()); };
      pCard.appendChild(inp);
    }
    const items = screen.texts && screen.texts.length ? screen.texts : ['Status siap digunakan', 'Tata letak responsif aktif'];
    items.slice(0, 4).forEach((t, idx) => {
      const row = document.createElement('div');
      row.className = 'list-row';
      const span = document.createElement('span');
      span.textContent = t;
      const pill = document.createElement('span');
      pill.className = 'status-pill';
      pill.textContent = idx === 0 ? 'Aktif' : 'Siap';
      row.appendChild(span);
      row.appendChild(pill);
      pCard.appendChild(row);
    });

    const sCard = document.getElementById('secondaryCard');
    sCard.innerHTML = '<div class="eyebrow">Detail Tampilan</div><p>Pratinjau beradaptasi otomatis mengikuti rasio perangkat yang dipilih di dock kiri.</p>';
    const sBtn = document.createElement('button');
    sBtn.className = 'btn secondary';
    sBtn.textContent = 'Simulasikan Interaksi';
    sBtn.onclick = () => showToast('Interaksi di ' + TABS[activeTab] + ' berhasil');
    sCard.appendChild(sBtn);
  }

  renderAll();
</script>
</body>
</html>`;
}

const DEVICE_META: Record<
  PreviewDeviceMode,
  {
    label: string;
    virtualWidth: number;
    virtualHeight: number;
    aspectClass: string;
    aspectStyle: string;
  }
> = {
  phone: {
    label: 'HP',
    virtualWidth: 390,
    virtualHeight: 844,
    aspectClass: 'rounded-[34px]',
    aspectStyle: '390 / 844',
  },
  fold: {
    label: 'Fold',
    virtualWidth: 780,
    virtualHeight: 650,
    aspectClass: 'rounded-[26px]',
    aspectStyle: '780 / 650',
  },
  ipad: {
    label: 'iPad',
    virtualWidth: 920,
    virtualHeight: 690,
    aspectClass: 'rounded-[26px]',
    aspectStyle: '4 / 3',
  },
  laptop: {
    label: 'Laptop',
    virtualWidth: 1120,
    virtualHeight: 700,
    aspectClass: 'rounded-[18px]',
    aspectStyle: '16 / 10',
  },
};

export const StudioPreviewStage: React.FC<StudioPreviewStageProps> = ({
  project,
  previewHtml,
  activeFilePath,
  androidScreens,
  isGenerating,
  reducedMotion,
  onOpenFiles,
}) => {
  const [deviceMode, setDeviceMode] = useState<PreviewDeviceMode>(() =>
    project.type === 'android' ? 'phone' : 'laptop'
  );
  const [dockHidden, setDockHidden] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const [stageBounds, setStageBounds] = useState<{ width: number; height: number }>({
    width: 960,
    height: 640,
  });

  useEffect(() => {
    const el = stageWrapperRef.current;
    if (!el) return;
    const updateBounds = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageBounds({ width: rect.width, height: rect.height });
      }
    };
    updateBounds();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateBounds);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateBounds);
    return () => window.removeEventListener('resize', updateBounds);
  }, []);

  const spec = DEVICE_META[deviceMode];

  // Compute exact display frame size & scale so Laptop stays strictly 16:10 landscape,
  // iPad stays 4:3, Fold stays 2-pane, and Phone stays 390x844 on every screen size.
  const horizontalPad = dockHidden ? 24 : stageBounds.width >= 640 ? 96 : 24;
  const verticalPad = 24;
  const availW = Math.max(220, stageBounds.width - horizontalPad);
  const availH = Math.max(200, stageBounds.height - verticalPad);

  const scale = Math.min(availW / spec.virtualWidth, availH / spec.virtualHeight, 1);
  const frameWidth = Math.round(spec.virtualWidth * scale);
  const frameHeight = Math.round(spec.virtualHeight * scale);

  const srcDoc = useMemo(() => {
    // 1. React JSX/TSX passed directly as previewHtml (even if stored in .html or mentioning <html>)
    if (previewHtml && isReactComponentCode(previewHtml)) {
      return buildReactPreviewHtml(previewHtml, project.name);
    }
    // 2. Complete non-stub HTML document passed from parent
    if (previewHtml && isCompleteHtmlDocument(previewHtml) && !isStubPlaceholderHtml(previewHtml)) {
      return previewHtml;
    }
    // 3. Resolve from project.files (activeFilePath -> newest React/TSX -> newest non-stub HTML -> newest fragment)
    const resolved = resolveStudioPreviewHtml(project.files, project.name, activeFilePath);
    if (resolved.html) return resolved.html;
    if (previewHtml && !isStubPlaceholderHtml(previewHtml)) return previewHtml;
    // 4. Synthesized mockup ONLY when project truly has zero real HTML/JSX/TSX code
    return buildSynthesizedPreviewHtml(project, deviceMode, androidScreens, isGenerating);
  }, [activeFilePath, androidScreens, deviceMode, isGenerating, previewHtml, project]);

  const srcDocFingerprint = useMemo(() => {
    let hash = 0;
    const len = srcDoc.length;
    const step = Math.max(1, Math.floor(len / 64));
    for (let i = 0; i < len; i += step) {
      hash = ((hash << 5) - hash + srcDoc.charCodeAt(i)) | 0;
    }
    return `${len}-${hash}`;
  }, [srcDoc]);

  const projectSlug = useMemo(
    () =>
      project.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'app',
    [project.name]
  );

  const browserChromeHeight = deviceMode === 'laptop' ? 40 : 0;

  const deviceButtons: Array<{
    id: PreviewDeviceMode;
    label: string;
    title: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'phone',
      label: 'HP',
      title: 'Smartphone (390×844)',
      icon: <Smartphone className="w-[18px] h-[18px]" />,
    },
    {
      id: 'fold',
      label: 'Fold',
      title: 'Foldable (2-Pane)',
      icon: <FoldableDeviceIcon className="w-[18px] h-[18px]" />,
    },
    {
      id: 'ipad',
      label: 'iPad',
      title: 'iPad / Tablet (4:3)',
      icon: <Tablet className="w-[18px] h-[18px]" />,
    },
    {
      id: 'laptop',
      label: 'Laptop',
      title: 'Laptop / Desktop (16:10)',
      icon: <Laptop className="w-[18px] h-[18px]" />,
    },
  ];

  const motionClass = reducedMotion
    ? ''
    : 'transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]';

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
      {/* Floating Left Device Dock */}
      {!dockHidden ? (
        <aside
          aria-label="Pilihan perangkat pratinjau"
          style={{ borderColor: 'var(--md-outline-variant)' }}
          className={`nawak-gemini-glass absolute left-3 top-1/2 -translate-y-1/2 z-20 w-[56px] rounded-[28px] border p-1.5 flex flex-col items-center gap-1 shadow-lg ${motionClass}`}
        >
          {deviceButtons.map((item) => {
            const active = deviceMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setDeviceMode(item.id)}
                title={item.title}
                aria-label={item.title}
                aria-pressed={active}
                style={
                  active
                    ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                    : { color: 'var(--md-on-surface-variant)' }
                }
                className={`w-11 h-11 rounded-[20px] flex flex-col items-center justify-center gap-0.5 active:scale-90 touch-manipulation hover:bg-black/5 dark:hover:bg-white/10 ${motionClass}`}
              >
                {item.icon}
                <span className="text-[11px] font-semibold leading-none tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}

          <div
            style={{ backgroundColor: 'var(--md-outline-variant)' }}
            className="w-7 h-px my-0.5 opacity-70"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onOpenFiles}
            title="Lihat Berkas Kode"
            aria-label="Kode"
            style={{ color: 'var(--md-on-surface)' }}
            className={`w-11 h-11 rounded-[20px] flex flex-col items-center justify-center gap-0.5 active:scale-90 touch-manipulation hover:bg-black/5 dark:hover:bg-white/10 ${motionClass}`}
          >
            <Code2 className="w-[18px] h-[18px]" />
            <span className="text-[11px] font-semibold leading-none tracking-tight">Kode</span>
          </button>

          <button
            type="button"
            onClick={() => setDockHidden(true)}
            title="Sembunyikan Dock"
            aria-label="Sembunyikan Dock"
            style={{ color: 'var(--md-on-surface-variant)' }}
            className={`w-11 h-10 rounded-[20px] flex items-center justify-center active:scale-90 touch-manipulation hover:bg-black/5 dark:hover:bg-white/10 ${motionClass}`}
          >
            <PanelLeftClose className="w-[18px] h-[18px]" />
          </button>
        </aside>
      ) : (
        <button
          type="button"
          onClick={() => setDockHidden(false)}
          title="Tampilkan Dock"
          aria-label="Tampilkan Dock"
          style={{
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className={`nawak-gemini-glass absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full border shadow-lg inline-flex items-center justify-center active:scale-90 touch-manipulation ${motionClass}`}
        >
          <PanelLeftOpen className="w-[18px] h-[18px]" />
        </button>
      )}

      {/* Spacious Multi-Device Stage */}
      <div
        ref={stageWrapperRef}
        className={`flex-1 min-h-0 flex items-center justify-center overflow-hidden px-2.5 pt-2 pb-1 ${
          !dockHidden ? 'sm:pl-20' : ''
        }`}
      >
        <div
          style={{
            width: `${frameWidth}px`,
            height: `${frameHeight}px`,
            aspectRatio: spec.aspectStyle,
            borderColor: 'var(--md-outline-variant)',
            backgroundColor: 'var(--md-surface-container-lowest)',
          }}
          className={`relative shrink-0 overflow-hidden border shadow-xl ${
            reducedMotion ? '' : 'transition-[width,height] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
          } ${spec.aspectClass}`}
        >
          {/* Scaled Virtual Viewport */}
          <div
            style={{
              width: `${spec.virtualWidth}px`,
              height: `${spec.virtualHeight}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className="flex flex-col overflow-hidden bg-[#0b0c0f]"
          >
            {/* Laptop Mandatory Browser Chrome Bar (3 dots + URL bar) */}
            {deviceMode === 'laptop' && (
              <div
                style={{
                  height: `${browserChromeHeight}px`,
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface-variant)',
                }}
                className="shrink-0 px-3.5 border-b flex items-center gap-3"
              >
                <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                </div>
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container-lowest)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface-variant)',
                  }}
                  className="flex-1 min-w-0 h-7 px-3 rounded-full border flex items-center justify-between gap-2 text-[11px] font-mono"
                >
                  <span className="truncate">https://preview.nawakai.app/{projectSlug}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  title="Muat ulang pratinjau"
                  aria-label="Muat ulang pratinjau"
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-[transform,opacity] duration-150 active:scale-90"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Live Sandboxed Project Viewport */}
            <iframe
              key={`${project.id}-${deviceMode}-${reloadNonce}-${srcDocFingerprint}`}
              title={`Preview ${project.name} (${spec.label})`}
              sandbox="allow-scripts allow-forms allow-modals allow-popups"
              srcDoc={srcDoc}
              className="w-full flex-1 min-h-0 border-0 bg-white block"
            />
          </div>

          {/* Subtle center crease indicator on Foldable 2-Pane */}
          {deviceMode === 'fold' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-gradient-to-b from-black/25 via-black/10 to-black/25"
            />
          )}
        </div>
      </div>
    </div>
  );
};
