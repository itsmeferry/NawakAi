/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { AppShell } from './components/AppShell';
import { HistoryView, LibraryView } from './components/HistoryLibraryView';
import { HomeView } from './components/HomeView';
import { NgobrolView } from './components/NgobrolView';
import { OnboardingFlow } from './components/OnboardingFlow';
import { AboutHelpView, ProfileView, SettingsView } from './components/SettingsViews';
import { SkillsView } from './components/SkillsView';
import { SplashBoot } from './components/SplashBoot';
import { StudioView } from './components/StudioView';
import { TasksView } from './components/TasksView';
import { VoiceView } from './components/VoiceView';
import { AppProvider, useApp } from './state/AppContext';

const NawakRoot: React.FC = () => {
  const { splashDone, onboarding, route } = useApp();

  if (!splashDone) {
    return <SplashBoot />;
  }

  if (!onboarding.completed) {
    return <OnboardingFlow />;
  }

  const renderActiveRoute = () => {
    switch (route) {
      case 'home':
        return <HomeView />;
      case 'ngobrol':
        return <NgobrolView />;
      case 'studio':
        return <StudioView />;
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
        return <ProfileView />;
      case 'about':
        return <AboutHelpView />;
      default:
        return <HomeView />;
    }
  };

  return <AppShell>{renderActiveRoute()}</AppShell>;
};

export default function App() {
  return (
    <AppProvider>
      <NawakRoot />
    </AppProvider>
  );
}
