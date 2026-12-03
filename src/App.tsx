import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LayoutShell } from './components/LayoutShell.tsx';
import { NewsroomProvider, useNewsroom } from './context/NewsroomContext.tsx';
import { DashboardOverview } from './pages/DashboardOverview.tsx';
import { GovernanceViews } from './pages/GovernanceViews.tsx';
import { IntelligenceViews } from './pages/IntelligenceViews.tsx';
import { ProductionViews } from './pages/ProductionViews.tsx';
import { SkillsGithubCenter } from './pages/SkillsGithubCenter.tsx';

function NewsroomRouter() {
  const { activeSection } = useNewsroom();

  if (activeSection === 'dashboard') {
    return <DashboardOverview />;
  }

  if (activeSection === 'skills-github') {
    return <SkillsGithubCenter />;
  }

  if (
    activeSection === 'upload-video' ||
    activeSection === 'create-video' ||
    activeSection === 'video-editor' ||
    activeSection === 'voice-studio' ||
    activeSection === 'audio-design' ||
    activeSection === 'storyboard-graphics' ||
    activeSection === 'subtitles-studio' ||
    activeSection === 'thumbnail-studio'
  ) {
    return <ProductionViews section={activeSection} />;
  }

  if (
    activeSection === 'weather-research' ||
    activeSection === 'competitor-intelligence' ||
    activeSection === 'seo-packaging' ||
    activeSection === 'viewer-psychology' ||
    activeSection === 'self-improvement' ||
    activeSection === 'analytics' ||
    activeSection === 'learning-history'
  ) {
    return <IntelligenceViews section={activeSection} />;
  }

  return <GovernanceViews section={activeSection} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <NewsroomProvider>
        <LayoutShell>
          <NewsroomRouter />
        </LayoutShell>
      </NewsroomProvider>
    </ErrorBoundary>
  );
}
