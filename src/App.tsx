/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ApiErrorBanner } from './components/ApiErrorBanner';
import { CertificateModal } from './components/CertificateModal';
import { InterviewArena } from './components/InterviewArena';
import { LearningStudio } from './components/LearningStudio';
import { NodeDrawer } from './components/NodeDrawer';
import { ProjectsHub } from './components/ProjectsHub';
import { RoadmapCanvas } from './components/RoadmapCanvas';
import { RoadmapEditor } from './components/RoadmapEditor';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { TrackerDashboard } from './components/TrackerDashboard';

const DojoShell: React.FC = () => {
  const { activeWorkspace, aiConfigured } = useApp();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dismissedApiNotice, setDismissedApiNotice] = useState(false);

  return (
    <div className="min-h-screen flex washi-grid text-[#1A1A1D] dark:text-[#F3F1EC]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {aiConfigured === false && !dismissedApiNotice && (
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 pt-4">
            <ApiErrorBanner
              error="Gemini API key is not configured on the server yet. All roadmaps, progress tracking, notes, projects, and certificates work offline; add GEMINI_API_KEY in Settings > Secrets to enable AI Sensei tutoring, courses, quizzes, and mock interviews."
              onDismiss={() => setDismissedApiNotice(true)}
            />
          </div>
        )}

        <main className="flex-1">
          {activeWorkspace === 'roadmap' && <RoadmapCanvas />}
          {activeWorkspace === 'tracker' && <TrackerDashboard />}
          {activeWorkspace === 'studio' && <LearningStudio />}
          {activeWorkspace === 'projects' && <ProjectsHub />}
          {activeWorkspace === 'arena' && <InterviewArena />}
          {activeWorkspace === 'editor' && <RoadmapEditor />}
        </main>
      </div>

      <NodeDrawer />
      <CertificateModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <DojoShell />
    </AppProvider>
  );
}
