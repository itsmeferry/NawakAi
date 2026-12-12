/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
  const { splashDone, onboarding, route, reducedMotion } = useApp();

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

  return (
    <AppShell>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={route}
          initial={reducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
          }
          className="flex-1 flex flex-col min-w-0 min-h-0"
        >
          {renderActiveRoute()}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
};

export default function App() {
  return (
    <AppProvider>
      <NawakRoot />
    </AppProvider>
  );
}
