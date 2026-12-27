/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { motion } from 'motion/react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryView, LibraryView } from './components/HistoryLibraryView';
import { HomeView } from './components/HomeView';
import { BURGUNDY_KLASIK_VARS, LoginView, type LoginPaletteVars } from './components/LoginView';
import { ImagesHubView } from './components/ImagesHubView';
import { NgobrolView } from './components/NgobrolView';
import { OnboardingFlow } from './components/OnboardingFlow';
import { AboutHelpView, SettingsView } from './components/SettingsViews';
import { ProfileView } from './components/profile/ProfileView';
import { AppLockGate } from './components/AppLockGate';
import { SkillsView } from './components/SkillsView';
import { SplashBoot } from './components/SplashBoot';
import { StudioView } from './components/StudioView';
import { TasksView } from './components/TasksView';
import { VideosHubView } from './components/VideosHubView';
import { VoiceView } from './components/VoiceView';
import { useAndroid17System } from './hooks/useAndroid17System';
import { AppProvider, useApp } from './state/AppContext';
import { resolveEntryDestination } from './state/entryFlow';

const NawakRoot: React.FC = () => {
  const {
    splashDone,
    dismissSplash,
    isAuthResolved,
    isAuthenticated,
    emailVerified,
    isReplayOnboarding,
    onboardingCompleted,
    route,
    navigate,
    goBack,
    createNewChat,
    previewArtifact,
    setPreviewArtifact,
    accountSheetOpen,
    setAccountSheetOpen,
    drawerOpen,
    setDrawerOpen,
    settingsDetailOpen,
    setSettingsDetailOpen,
    reducedMotion,
    settings,
    entryAuthClient,
    addAccountFlowOpen,
    addAccountAuthClient,
    closeAddAccountFlow,
    completeAddAccount,
    activeColorTheme,
    activeTokens,
    activeUserProfile,
    logoutLocalSession,
    changeActivePassword,
    updateActiveProfile,
  } = useApp();

  const entryDestination = resolveEntryDestination({
    splashDone,
    isAuthResolved,
    isAuthenticated,
    emailVerified,
    onboardingCompleted,
    isReplayOnboarding,
  });

  useAndroid17System({
    onBackNavigate: () => goBack(),
    onShortcutNewChat: () => {
      if (entryDestination === 'beranda') {
        createNewChat();
      }
    },
    onShortcutToggleMode: () => {
      if (entryDestination !== 'beranda') return;
      navigate(route === 'studio' ? 'ngobrol' : 'studio');
    },
    onShortcutEscape: () => {
      if (previewArtifact) setPreviewArtifact(null);
      else if (accountSheetOpen) setAccountSheetOpen(false);
      else if (drawerOpen) setDrawerOpen(false);
      else if (route === 'settings' && settingsDetailOpen) setSettingsDetailOpen(false);
    },
  });

  if (entryDestination === 'splash') {
    // Crash render splash tidak boleh jadi layar putih macet: boundary
    // memberi jalan keluar (muat ulang tampilan / lewati splash).
    return (
      <ErrorBoundary onResetRoute={() => dismissSplash()}>
        <SplashBoot />
      </ErrorBoundary>
    );
  }

  const loginPalette: LoginPaletteVars =
    activeColorTheme.id === 'burgundy_emas'
      ? { deep: '#20060D', bg: '#4A0E1C', bright: '#8C2438', accent: '#E8C476' }
      : activeColorTheme.id === 'burgundy_klasik' || activeColorTheme.id === 'material_you'
        ? BURGUNDY_KLASIK_VARS
        : {
            deep: activeTokens.primaryContainer,
            bg: activeTokens.primary,
            bright: activeTokens.primary,
            accent: activeTokens.tertiary,
          };

  if (entryDestination === 'login') {
    return (
      <LoginView
        client={entryAuthClient}
        redirectTo={typeof window !== 'undefined' ? window.location.origin : undefined}
        palette={loginPalette}
      />
    );
  }

  if (addAccountFlowOpen) {
    return (
      <LoginView
        client={addAccountAuthClient}
        redirectTo={typeof window !== 'undefined' ? window.location.origin : undefined}
        palette={loginPalette}
        isAddAccountMode
        onCancelAddAccount={closeAddAccountFlow}
        onAccountAuthenticated={(uid) => {
          void completeAddAccount(uid);
        }}
      />
    );
  }

  if (entryDestination === 'onboarding') {
    return (
      <div className="nawak-app-reveal h-full w-full flex flex-col overflow-y-auto">
        <OnboardingFlow />
      </div>
    );
  }

  const isCompanionSplitActive =
    settings.companionSplitEnabled && (route === 'ngobrol' || route === 'studio');

  const renderActiveRoute = () => {
    if (isCompanionSplitActive) {
      return (
        <div
          style={{ borderColor: 'var(--md-outline-variant)' }}
          className="flex-1 flex lg:grid lg:grid-cols-2 min-w-0 min-h-0 lg:divide-x divide-[var(--md-outline-variant)]"
        >
          <div
            className={`${
              route === 'ngobrol' ? 'flex' : 'hidden lg:flex'
            } flex-col min-w-0 min-h-0 flex-1`}
          >
            <NgobrolView />
          </div>
          <div
            className={`${
              route === 'studio' ? 'flex' : 'hidden lg:flex'
            } flex-col min-w-0 min-h-0 flex-1`}
          >
            <StudioView />
          </div>
        </div>
      );
    }

    switch (route) {
      case 'home':
        return <HomeView />;
      case 'ngobrol':
        return <NgobrolView />;
      case 'studio':
        return <StudioView />;
      case 'images':
        return <ImagesHubView />;
      case 'videos':
        return <VideosHubView />;
      case 'voice':
        return <VoiceView />;
      case 'skills':
        return <SkillsView />;
      case 'tasks':
        return <TasksView />;
      case 'history':
        return <HistoryView />;
      case 'library':
        return <LibraryView />;
      case 'settings':
        return <SettingsView />;
      case 'profile':
        return (
          <ProfileView
            key={activeUserProfile?.uid ?? 'local'}
            initialAvatarPreset={activeUserProfile?.avatarPreset}
            initialAgeGroup={activeUserProfile?.ageGroup}
            onAvatarChange={(preset) => updateActiveProfile({ avatarPreset: preset })}
            onAgeChange={(age) => { void updateActiveProfile({ ageGroup: age }); }}
            onLanguageChange={(name) => { void updateActiveProfile({ language: name.slice(0,16) }); }}
            initialName={activeUserProfile?.displayName}
            username={activeUserProfile?.usernameHandle ?? undefined}
            email={activeUserProfile?.email ?? undefined}
            emailVerified={activeUserProfile?.emailVerified}
            planLabel={activeUserProfile?.subscriptionLabel}
            themeLabel={activeColorTheme.name}
            onBack={() => goBack()}
            onSignOut={logoutLocalSession}
            onNameChange={(name) => { void updateActiveProfile({ displayName: name }); }}
            initialPhone={activeUserProfile?.phoneNumber}
            onPhoneChange={(phoneNumber) => updateActiveProfile({ phoneNumber })}
            onChangePassword={changeActivePassword}
          />
        );
      case 'about':
        return <AboutHelpView />;
      default:
        return <HomeView />;
    }
  };

  const isNgobrolStudioPair =
    !isCompanionSplitActive && (route === 'ngobrol' || route === 'studio');

  return (
    <AppLockGate>
    <div className="nawak-app-reveal h-full w-full flex flex-col overflow-hidden">
      <AppShell>
        <motion.div
          key={isCompanionSplitActive ? 'companion-split' : route}
          initial={
            reducedMotion
              ? false
              : isNgobrolStudioPair
                ? { opacity: 0.94 }
                : { opacity: 0, y: 12 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : isNgobrolStudioPair
                ? { duration: 0.065, ease: [0.2, 0, 0, 1] }
                : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
          }
          className="flex-1 h-full flex flex-col min-w-0 min-h-0 will-change-[opacity,transform]"
        >
          <ErrorBoundary key={`eb-${route}`} onResetRoute={() => navigate('home')}>
            {renderActiveRoute()}
          </ErrorBoundary>
        </motion.div>
      </AppShell>
    </div>
    </AppLockGate>
  );
};

export default function App() {
  return (
    <AppProvider>
      <NawakRoot />
    </AppProvider>
  );
}
