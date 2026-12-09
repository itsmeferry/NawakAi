import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  FileArchive,
  FolderKanban,
  HelpCircle,
  History,
  Home,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { RouteId } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { NawakAppIcon } from './MascotAvatar';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    route,
    navigate,
    drawerOpen,
    setDrawerOpen,
    onboarding,
    activeLanguage,
    activeThemeResolved,
    setThemeMode,
    conversations,
    activeConversationId,
    setActiveConversationId,
    createNewChat,
    previewArtifact,
    setPreviewArtifact,
    toastMessage,
    tasks,
  } = useApp();

  const [drawerSearch, setDrawerSearch] = useState('');
  const t = COPY[activeLanguage];

  const pendingApprovals = tasks.filter((tk) => tk.status === 'Waiting for approval').length;

  const filteredConversations = useMemo(() => {
    const q = drawerSearch.trim().toLowerCase();
    if (!q) return conversations.slice(0, 6);
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.previewText.toLowerCase().includes(q)
    );
  }, [conversations, drawerSearch]);

  const drawerMainItems: { id: RouteId; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'home', label: t.navHome, icon: <Home className="w-4 h-4" /> },
    { id: 'ngobrol', label: 'NawakNgobrol', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'studio', label: 'NawakStudio (Projects)', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'voice', label: 'NawakLive (Voice)', icon: <Mic className="w-4 h-4" /> },
    { id: 'skills', label: 'Skills', icon: <Sparkles className="w-4 h-4" /> },
    {
      id: 'tasks',
      label: 'Tasks & Activity',
      icon: <Activity className="w-4 h-4" />,
      badge: pendingApprovals > 0 ? String(pendingApprovals) : undefined,
    },
    { id: 'library', label: 'Library & Files', icon: <FileArchive className="w-4 h-4" /> },
    { id: 'history', label: 'History', icon: <History className="w-4 h-4" /> },
  ];

  const routeTitles: Record<RouteId, string> = {
    home: 'NawakAi',
    ngobrol: 'NawakNgobrol',
    studio: 'NawakStudio',
    voice: 'NawakLive',
    skills: 'Skills Catalog',
    tasks: 'Tasks & Activity',
    library: 'Library & Files',
    history: 'History',
    settings: 'Settings',
    profile: 'Profile',
    about: 'Help & About',
  };

  const renderDrawerContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-[#11151E] text-slate-900 dark:text-slate-100">
      {/* Top Workspace Header + New Chat + Search */}
      <div className="p-4 space-y-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left min-h-[44px]"
          >
            <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={34} />
            <div className="min-w-0">
              <div className="font-display font-bold text-base leading-tight truncate">
                NawakAi
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {onboarding.nickname ? `${onboarding.nickname}'s OS` : 'Personal Work OS'}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup menu"
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => createNewChat()}
          style={{ backgroundColor: 'var(--nawak-accent)' }}
          className="w-full min-h-[44px] px-3.5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.newChat}</span>
        </button>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={drawerSearch}
            onChange={(e) => setDrawerSearch(e.target.value)}
            placeholder={t.searchChats}
            aria-label={t.searchChats}
            className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-transparent focus:border-blue-500 text-sm focus:outline-none"
          />
        </div>
      </div>

      {/* Scrollable Navigation & Recent History */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        <nav aria-label="Navigasi utama" className="space-y-0.5">
          {drawerMainItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--nawak-accent-soft)',
                        color: 'var(--nawak-accent)',
                      }
                    : undefined
                }
                className={`w-full min-h-[44px] px-3 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition-colors ${
                  active
                    ? 'font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1.5">
          <div className="px-3 text-xs font-medium text-slate-500 dark:text-slate-400">
            Riwayat obrolan terbaru
          </div>
          {filteredConversations.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-400">
              Tidak ada obrolan yang cocok.
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredConversations.map((conv) => {
                const isSelected = route === 'ngobrol' && activeConversationId === conv.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setActiveConversationId(conv.id);
                      navigate('ngobrol');
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl min-h-[42px] transition-colors ${
                      isSelected
                        ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="text-sm font-medium truncate">{conv.title}</div>
                    <div className="text-xs text-slate-400 truncate">{conv.updatedAt}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Utilities */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/10 space-y-0.5">
        <button
          type="button"
          onClick={() => navigate('about')}
          className={`w-full min-h-[42px] px-3 rounded-xl text-sm flex items-center gap-3 transition-colors ${
            route === 'about'
              ? 'bg-slate-100 dark:bg-white/10 font-medium'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>Help & feedback</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('settings')}
          className={`w-full min-h-[42px] px-3 rounded-xl text-sm flex items-center gap-3 transition-colors ${
            route === 'settings'
              ? 'bg-slate-100 dark:bg-white/10 font-medium'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('profile')}
          className={`w-full min-h-[44px] px-3 rounded-xl text-sm flex items-center justify-between gap-2 transition-colors ${
            route === 'profile'
              ? 'bg-slate-100 dark:bg-white/10 font-medium'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span
              style={{ backgroundColor: 'var(--nawak-accent)' }}
              className="w-7 h-7 rounded-full text-white text-xs font-semibold inline-flex items-center justify-center shrink-0"
            >
              {(onboarding.nickname || 'N')[0].toUpperCase()}
            </span>
            <span className="truncate font-medium">
              {onboarding.nickname || 'Pengguna Lokal'}
            </span>
          </span>
          <User className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </div>
    </div>
  );

  const isImmersive = route === 'voice' || route === 'ngobrol';

  return (
    <div className="min-h-screen flex bg-[#F8F9FC] dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100">
      {/* Desktop Persistent Sidebar */}
      {route !== 'voice' && (
        <aside className="hidden lg:block w-[280px] shrink-0 border-r border-slate-200/80 dark:border-white/10 h-screen sticky top-0">
          {renderDrawerContent()}
        </aside>
      )}

      {/* Mobile Modal Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-[85vw] max-w-[320px] h-full shadow-2xl">
            {renderDrawerContent()}
          </div>
        </div>
      )}

      {/* Main Content Area (No Bottom Navbar anywhere for clean look) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {!isImmersive && route !== 'home' && (
          <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-[#F8F9FC]/90 dark:bg-[#0B0E14]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => navigate('home')}
                aria-label="Kembali ke Beranda"
                className="lg:hidden min-h-[42px] min-w-[42px] -ml-1.5 rounded-full inline-flex items-center justify-center hover:bg-slate-200/60 dark:hover:bg-white/10"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden min-h-[42px] min-w-[42px] rounded-full inline-flex items-center justify-center hover:bg-slate-200/60 dark:hover:bg-white/10"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="font-display font-semibold text-base truncate pl-1">
                {routeTitles[route]}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setThemeMode(activeThemeResolved === 'dark' ? 'light' : 'dark')}
                aria-label="Ubah tema terang/gelap"
                className="min-h-[42px] min-w-[42px] rounded-full inline-flex items-center justify-center hover:bg-slate-200/60 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
              >
                {activeThemeResolved === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => createNewChat()}
                className="min-h-[38px] px-3.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.newChat}</span>
              </button>
            </div>
          </header>
        )}

        {/* Active Page Viewport */}
        <main className="flex-1 flex flex-col min-w-0 pb-6">{children}</main>
      </div>

      {/* Global Artifact Preview Modal */}
      {previewArtifact && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-2xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/10 p-6 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Artifact Preview · {previewArtifact.kind}
                </p>
                <h2 className="font-display font-bold text-lg mt-0.5">{previewArtifact.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewArtifact(null)}
                aria-label="Tutup pratinjau artifact"
                className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-4">
              <pre className="whitespace-pre-wrap text-sm font-sans text-slate-700 dark:text-slate-200 leading-relaxed">
                {previewArtifact.previewContent}
              </pre>
            </div>
            <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(previewArtifact.previewContent);
                }}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
              >
                Salin isi
              </button>
              <button
                type="button"
                onClick={() => setPreviewArtifact(null)}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs sm:text-sm font-medium shadow-lg max-w-[90vw] text-center"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};
