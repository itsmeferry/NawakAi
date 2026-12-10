import React, { useEffect, useMemo, useState } from 'react';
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
import { OfflineIndicator, PWAInstallButton } from './PWAInstallBanner';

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
    showToast,
  } = useApp();

  const [drawerSearch, setDrawerSearch] = useState('');
  const t = COPY[activeLanguage];

  const pendingApprovals = tasks.filter((tk) => tk.status === 'Waiting for approval').length;

  useEffect(() => {
    if (!drawerOpen && !previewArtifact) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewArtifact) setPreviewArtifact(null);
        else if (drawerOpen) setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, previewArtifact, setDrawerOpen, setPreviewArtifact]);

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
    { id: 'voice', label: 'NawakVoice', icon: <Mic className="w-4 h-4" /> },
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
    voice: 'NawakVoice',
    skills: 'Skills Catalog',
    tasks: 'Tasks & Activity',
    library: 'Library & Files',
    history: 'History',
    settings: 'Settings',
    profile: 'Profile',
    about: 'Help & About',
  };

  const renderDrawerContent = () => (
    <div
      style={{
        backgroundColor: 'var(--md-navigation-container)',
        color: 'var(--md-on-surface)',
      }}
      className="flex flex-col h-full pt-safe"
    >
      {/* Top Workspace Header + New Chat + Search */}
      <div
        style={{ borderColor: 'var(--md-outline-variant)' }}
        className="p-4 space-y-3 border-b"
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left min-h-[44px] m3-transition m3-pressable"
          >
            <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={34} />
            <div className="min-w-0">
              <div className="font-display font-bold text-base leading-tight truncate">
                NawakAi
              </div>
              <div
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs truncate"
              >
                {onboarding.nickname ? `${onboarding.nickname}'s OS` : 'Personal Work OS'}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup menu"
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => createNewChat()}
          style={{
            backgroundColor: 'var(--md-primary)',
            color: 'var(--md-on-primary)',
          }}
          className="w-full min-h-[44px] px-3.5 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 m3-transition m3-pressable hover:opacity-95 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.newChat}</span>
        </button>

        <div className="relative">
          <Search
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            value={drawerSearch}
            onChange={(e) => setDrawerSearch(e.target.value)}
            placeholder={t.searchChats}
            aria-label={t.searchChats}
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              color: 'var(--md-on-surface)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="w-full min-h-[40px] pl-9 pr-3 rounded-xl border text-sm focus:outline-none placeholder:opacity-65"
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
                        backgroundColor: 'var(--md-navigation-selected)',
                        color: 'var(--md-on-primary-container)',
                      }
                    : { color: 'var(--md-on-surface-variant)' }
                }
                className={`w-full min-h-[44px] px-3 rounded-xl text-sm flex items-center justify-between gap-2 m3-transition m3-pressable ${
                  active ? 'font-semibold' : 'font-medium hover:bg-[var(--md-selected)]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    style={{
                      backgroundColor: 'var(--md-warning-container)',
                      color: 'var(--md-on-warning-container)',
                    }}
                    className="px-1.5 py-0.5 rounded-md text-xs font-mono tabular-nums"
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1.5">
          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="px-3 text-xs font-medium"
          >
            Riwayat obrolan terbaru
          </div>
          {filteredConversations.length === 0 ? (
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="px-3 py-2 text-xs opacity-75">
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
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--md-surface-container-highest)',
                            color: 'var(--md-on-surface)',
                          }
                        : { color: 'var(--md-on-surface-variant)' }
                    }
                    className="w-full text-left px-3 py-2 rounded-xl min-h-[42px] m3-transition m3-pressable hover:bg-[var(--md-selected)]"
                  >
                    <div
                      style={{ color: 'var(--md-on-surface)' }}
                      className="text-sm font-medium truncate"
                    >
                      {conv.title}
                    </div>
                    <div className="text-xs opacity-75 truncate">{conv.updatedAt}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Utilities */}
      <div
        style={{ borderColor: 'var(--md-outline-variant)' }}
        className="p-3 border-t space-y-0.5 pb-safe"
      >
        <PWAInstallButton variant="drawer" className="mb-1" />
        <button
          type="button"
          onClick={() => navigate('about')}
          style={
            route === 'about'
              ? {
                  backgroundColor: 'var(--md-navigation-selected)',
                  color: 'var(--md-on-primary-container)',
                }
              : { color: 'var(--md-on-surface-variant)' }
          }
          className="w-full min-h-[42px] px-3 rounded-xl text-sm flex items-center gap-3 m3-transition m3-pressable hover:bg-[var(--md-selected)]"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Help & feedback</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('settings')}
          style={
            route === 'settings'
              ? {
                  backgroundColor: 'var(--md-navigation-selected)',
                  color: 'var(--md-on-primary-container)',
                }
              : { color: 'var(--md-on-surface-variant)' }
          }
          className="w-full min-h-[42px] px-3 rounded-xl text-sm flex items-center gap-3 m3-transition m3-pressable hover:bg-[var(--md-selected)]"
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('profile')}
          style={
            route === 'profile'
              ? {
                  backgroundColor: 'var(--md-navigation-selected)',
                  color: 'var(--md-on-primary-container)',
                }
              : { color: 'var(--md-on-surface)' }
          }
          className="w-full min-h-[44px] px-3 rounded-xl text-sm flex items-center justify-between gap-2 m3-transition m3-pressable hover:bg-[var(--md-selected)]"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="w-7 h-7 rounded-full text-xs font-semibold inline-flex items-center justify-center shrink-0"
            >
              {(onboarding.nickname || 'N')[0].toUpperCase()}
            </span>
            <span className="truncate font-medium">
              {onboarding.nickname || 'Pengguna Lokal'}
            </span>
          </span>
          <User style={{ color: 'var(--md-on-surface-variant)' }} className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );

  const isImmersive = route === 'voice' || route === 'ngobrol';

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="min-h-[100dvh] flex overflow-x-clip"
    >
      {/* Desktop Persistent Sidebar */}
      {route !== 'voice' && (
        <aside
          style={{ borderColor: 'var(--md-outline-variant)' }}
          className="hidden lg:block w-[280px] shrink-0 border-r h-[100dvh] sticky top-0"
        >
          {renderDrawerContent()}
        </aside>
      )}

      {/* Mobile Modal Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 backdrop-blur-sm m3-transition"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            style={{ borderColor: 'var(--md-outline-variant)' }}
            className="relative z-10 w-[85vw] max-w-[320px] h-full shadow-2xl border-r"
          >
            {renderDrawerContent()}
          </div>
        </div>
      )}

      {/* Main Content Area (Bottom Navigation permanently removed per user override) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-[100dvh] overflow-x-clip">
        {!isImmersive && route !== 'home' && (
          <header
            style={{
              backgroundColor: 'var(--md-surface)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="sticky top-0 z-30 h-14 px-4 sm:px-6 border-b flex items-center justify-between gap-4 nawak-card-surface"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => navigate('home')}
                aria-label="Kembali ke Beranda"
                className="lg:hidden min-h-[42px] min-w-[42px] -ml-1.5 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden min-h-[42px] min-w-[42px] rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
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
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="min-h-[42px] min-w-[42px] rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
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
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[38px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 m3-transition m3-pressable hover:opacity-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="sm:hidden">Baru</span>
                <span className="hidden sm:inline">{t.newChat}</span>
              </button>
            </div>
          </header>
        )}

        <OfflineIndicator />

        {/* Active Page Viewport */}
        <main className="flex-1 flex flex-col min-w-0 pb-safe">{children}</main>
      </div>

      {/* Global Artifact Preview Modal */}
      {previewArtifact && (
        <div
          style={{ backgroundColor: 'var(--md-scrim)' }}
          className="fixed inset-0 z-50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border p-6 max-h-[85vh] flex flex-col shadow-2xl"
          >
            <div
              style={{ borderColor: 'var(--md-outline-variant)' }}
              className="flex items-start justify-between gap-4 pb-4 border-b"
            >
              <div>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                  Artifact Preview · {previewArtifact.kind}
                </p>
                <h2 className="font-display font-bold text-lg mt-0.5">{previewArtifact.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewArtifact(null)}
                aria-label="Tutup pratinjau artifact"
                className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center m3-transition hover:bg-[var(--md-selected)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-4">
              <pre
                style={{ color: 'var(--md-on-surface)' }}
                className="whitespace-pre-wrap text-sm font-sans leading-relaxed"
              >
                {previewArtifact.previewContent}
              </pre>
            </div>
            <div
              style={{ borderColor: 'var(--md-outline-variant)' }}
              className="pt-4 border-t flex justify-end gap-2"
            >
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(previewArtifact.previewContent);
                  showToast('Isi artifact disalin.');
                }}
                style={{
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[44px] px-4 rounded-xl border text-sm font-medium m3-transition m3-pressable hover:bg-[var(--md-selected)]"
              >
                Salin isi
              </button>
              <button
                type="button"
                onClick={() => setPreviewArtifact(null)}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[44px] px-5 rounded-xl text-sm font-medium m3-transition m3-pressable hover:opacity-95"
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
          style={{
            backgroundColor: 'var(--md-inverse-surface)',
            color: 'var(--md-inverse-on-surface)',
          }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-medium shadow-lg max-w-[90vw] text-center m3-transition"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};
