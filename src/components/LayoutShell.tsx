import React, { useState } from 'react';
import {
  Activity,
  Bot,
  CheckSquare,
  Compass,
  DollarSign,
  FileText,
  Film,
  GitBranch,
  Globe,
  History,
  LayoutDashboard,
  Link2,
  ListChecks,
  Lock,
  Menu,
  Mic,
  Plus,
  Search,
  Settings,
  Sliders,
  Sparkles,
  Subtitles,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { AUTHORIZED_CHANNEL, NAV_ITEMS, type NavSectionId } from '../../shared/constants/channel.ts';
import { getCopy } from '../../shared/i18n/translations.ts';
import { useNewsroom } from '../context/NewsroomContext.tsx';
import { BrandEmblem } from './BrandEmblem.tsx';

function getNavIcon(id: NavSectionId) {
  switch (id) {
    case 'dashboard':
      return LayoutDashboard;
    case 'upload-video':
      return Upload;
    case 'create-video':
      return Plus;
    case 'video-editor':
      return Film;
    case 'voice-studio':
      return Mic;
    case 'audio-design':
      return Sliders;
    case 'storyboard-graphics':
      return Compass;
    case 'subtitles-studio':
      return Subtitles;
    case 'thumbnail-studio':
      return FileText;
    case 'weather-research':
      return Globe;
    case 'competitor-intelligence':
      return Search;
    case 'seo-packaging':
      return TrendingUp;
    case 'viewer-psychology':
      return Users;
    case 'self-improvement':
      return Sparkles;
    case 'publishing-queue':
      return CheckSquare;
    case 'analytics':
      return Activity;
    case 'learning-history':
      return History;
    case 'agent-activity':
      return Bot;
    case 'youtube-connection':
      return Link2;
    case 'vidiq-connection':
      return ListChecks;
    case 'settings-security':
      return Settings;
    case 'cost-usage':
      return DollarSign;
    case 'skills-github':
      return GitBranch;
  }
}

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const {
    activeSection,
    setActiveSection,
    uiLanguage,
    isAuthorizedOwner,
    user,
    signIn,
    signOut,
    authError,
    actionMessage,
    clearActionMessage,
  } = useNewsroom();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const copy = getCopy(uiLanguage);

  const currentItem = NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];
  const currentLabel = uiLanguage === 'ur' ? currentItem.labelUr : currentItem.labelEn;

  const groups: Array<{ key: 'command' | 'production' | 'intelligence' | 'governance'; title: string }> = [
    { key: 'command', title: uiLanguage === 'ur' ? 'کمانڈ سینٹر' : 'Command Center' },
    { key: 'production', title: uiLanguage === 'ur' ? 'پروڈکشن اسٹوڈیو' : 'Production Studio' },
    { key: 'intelligence', title: uiLanguage === 'ur' ? 'تحقیق اور تجزیہ' : 'Intelligence & Growth' },
    { key: 'governance', title: uiLanguage === 'ur' ? 'کنکشنز اور سیکیورٹی' : 'Connections & Governance' },
  ];

  const handleSelectSection = (id: NavSectionId) => {
    setActiveSection(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:border-r lg:border-slate-200 lg:dark:border-slate-800 lg:bg-white lg:dark:bg-slate-900 lg:sticky lg:top-0 lg:h-screen">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <BrandEmblem className="w-7 h-7 shrink-0" />
          <span className="font-display font-semibold text-sm tracking-tight whitespace-nowrap truncate">
            WeatherScope 24
          </span>
        </div>

        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
          <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
            <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="truncate">{AUTHORIZED_CHANNEL.channelHandle}</span>
          </div>
          <div className="font-mono text-[11px] tabular-nums truncate">{AUTHORIZED_CHANNEL.channelId}</div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary newsroom navigation">
          {groups.map((grp) => (
            <div key={grp.key} className="space-y-1">
              <div className="px-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {grp.title}
              </div>
              {NAV_ITEMS.filter((i) => i.group === grp.key).map((item) => {
                const Icon = getNavIcon(item.id);
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSection(item.id)}
                    className={`w-full min-h-[40px] px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-left text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-medium'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{uiLanguage === 'ur' ? item.labelUr : item.labelEn}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          {isAuthorizedOwner && user ? (
            <div className="space-y-2">
              <div className="text-xs text-slate-600 dark:text-slate-400 truncate px-1">
                {user.email}
              </div>
              <button
                type="button"
                onClick={signOut}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {copy.signOutButton}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signIn}
              className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
            >
              {copy.signInButton}
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop 3-Zone Top Bar */}
        <header className="hidden lg:flex items-center justify-between gap-8 h-16 px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-30">
          <button
            type="button"
            onClick={() => handleSelectSection('dashboard')}
            className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copy.brandTitle}
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Quick workspace links">
            <button
              type="button"
              onClick={() => handleSelectSection('dashboard')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navHome}
            </button>
            <button
              type="button"
              onClick={() => handleSelectSection('weather-research')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {uiLanguage === 'ur' ? 'موسمی تحقیق' : 'Weather Intel'}
            </button>
            <button
              type="button"
              onClick={() => handleSelectSection('voice-studio')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {uiLanguage === 'ur' ? 'وائس اسٹوڈیو' : 'Voice Studio'}
            </button>
            <button
              type="button"
              onClick={() => handleSelectSection('publishing-queue')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navQueue}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleSelectSection('create-video')}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.createProject}
            </button>
          </div>
        </header>

        {/* Mobile Compact Sticky Header (<54px to satisfy <=15% sticky cap) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleSelectSection('dashboard')}
            className="flex items-center gap-2 min-w-0 cursor-pointer"
          >
            <BrandEmblem className="w-6 h-6 shrink-0" />
            <span className="font-display text-sm font-semibold truncate">{currentLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectSection('create-video')}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copy.createProject}
          </button>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 py-5 pb-24 lg:px-8 lg:py-7 lg:pb-10 max-w-7xl w-full mx-auto space-y-5">
          {/* Auth Error or Action Banner */}
          {authError && (
            <div
              role="alert"
              className="p-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 text-sm"
            >
              {authError}
            </div>
          )}

          {actionMessage && (
            <div
              role="status"
              className={`p-4 rounded-xl border flex items-start justify-between gap-3 text-sm ${
                actionMessage.type === 'error'
                  ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
              }`}
            >
              <span>{actionMessage.text}</span>
              <button
                type="button"
                onClick={clearActionMessage}
                aria-label="Dismiss notification"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {!isAuthorizedOwner && (
            <section className="p-4 sm:p-5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {copy.channelLockedLabel} · {AUTHORIZED_CHANNEL.channelTitle} ({AUTHORIZED_CHANNEL.channelHandle})
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {copy.signInRequired}
                </p>
              </div>
              <button
                type="button"
                onClick={signIn}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copy.signInButton}
              </button>
            </section>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Tab Bar */}
      <nav
        aria-label="Mobile thumb navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {(
            [
              { id: 'dashboard', label: copy.navHome, icon: LayoutDashboard },
              { id: 'upload-video', label: copy.navUpload, icon: Upload },
              { id: 'publishing-queue', label: copy.navQueue, icon: CheckSquare },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectSection(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  active
                    ? 'text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] tracking-tight whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
            <span className="text-[11px] tracking-tight whitespace-nowrap">{copy.allModules}</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Drawer for All 22 Newsroom Modules */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 max-h-[84vh] flex flex-col">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="font-display font-semibold text-base">{copy.brandTitle}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {AUTHORIZED_CHANNEL.channelHandle} · {AUTHORIZED_CHANNEL.channelId}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close modules menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-5">
              {groups.map((grp) => (
                <div key={grp.key} className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
                    {grp.title}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {NAV_ITEMS.filter((i) => i.group === grp.key).map((item) => {
                      const Icon = getNavIcon(item.id);
                      const active = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectSection(item.id)}
                          className={`min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-left text-sm cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-medium'
                              : 'bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{uiLanguage === 'ur' ? item.labelUr : item.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
