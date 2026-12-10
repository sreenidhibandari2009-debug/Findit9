import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Bell, X } from 'lucide-react';
import { Language, Role } from './types';
import { FindItDatabase, storageService } from './services/storage';
import { AppRoute, Navbar } from './components/Navbar';
import { AgentActivityPanel } from './components/AgentActivityPanel';
import { DemoRunnerModal } from './components/DemoRunnerModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './pages/LandingPage';

const ReportFormPage = lazy(() =>
  import('./pages/ReportFormPage').then((m) => ({ default: m.ReportFormPage }))
);
const MyReportsPage = lazy(() =>
  import('./pages/MyReportsPage').then((m) => ({ default: m.MyReportsPage }))
);
const MatchDetailPage = lazy(() =>
  import('./pages/MatchDetailPage').then((m) => ({ default: m.MatchDetailPage }))
);
const MapPage = lazy(() =>
  import('./pages/MapPage').then((m) => ({ default: m.MapPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const HelpDeskPage = lazy(() =>
  import('./pages/HelpDeskPage').then((m) => ({ default: m.HelpDeskPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function RouteSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6" aria-busy="true">
      <div className="h-8 w-64 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      <div className="h-56 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
    </div>
  );
}

export default function App() {
  const [db, setDb] = useState<FindItDatabase>(() => storageService.getState());
  const [route, setRoute] = useState<AppRoute>('landing');
  const [reportInitialType, setReportInitialType] = useState<'lost' | 'found'>('lost');
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    () => storageService.getState().matches[0]?.id || ''
  );
  const [showAgentDrawer, setShowAgentDrawer] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [activeToastId, setActiveToastId] = useState<string | null>(null);
  const lastNotifCount = useRef(db.notifications.length);

  useEffect(() => {
    return storageService.subscribe((next) => {
      setDb(next);
      if (next.notifications.length > lastNotifCount.current) {
        setActiveToastId(next.notifications[0]?.id || null);
      }
      lastNotifCount.current = next.notifications.length;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (db.preferences.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [db.preferences.darkMode]);

  useEffect(() => {
    if (!activeToastId) return;
    const t = setTimeout(() => setActiveToastId(null), 5000);
    return () => clearTimeout(t);
  }, [activeToastId]);

  const role = db.preferences.role;
  const language = db.preferences.language;
  const darkMode = db.preferences.darkMode;

  const setRole = (nextRole: Role) => {
    storageService.update((draft) => {
      draft.preferences.role = nextRole;
    });
  };

  const setLanguage = (nextLang: Language) => {
    storageService.update((draft) => {
      draft.preferences.language = nextLang;
    });
  };

  const toggleDarkMode = () => {
    storageService.update((draft) => {
      draft.preferences.darkMode = !draft.preferences.darkMode;
    });
  };

  const openMatch = (matchId: string) => {
    setSelectedMatchId(matchId);
    setRoute('match');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReportForm = (type: 'lost' | 'found') => {
    setReportInitialType(type);
    setRoute('report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const unreadCount = useMemo(
    () => db.notifications.filter((n) => !n.read).length,
    [db.notifications]
  );
  const activeToast = activeToastId
    ? db.notifications.find((n) => n.id === activeToastId)
    : null;

  const activeAlias =
    role === 'owner'
      ? db.preferences.activeOwnerAlias
      : role === 'finder'
      ? db.preferences.activeFinderAlias
      : 'Help Desk Staff';

  const currentMatch =
    db.matches.find((m) => m.id === selectedMatchId) || db.matches[0] || null;
  const currentLost = currentMatch
    ? db.lostReports.find((l) => l.id === currentMatch.lostId) || null
    : null;
  const currentFound = currentMatch
    ? db.foundItems.find((f) => f.id === currentMatch.foundId) || null
    : null;

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:text-xs focus:font-semibold"
          >
            Skip to main content
          </a>
          <Navbar
          route={route}
          onNavigate={(r) => {
            setRoute(r);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          role={role}
          onRoleChange={setRole}
          language={language}
          onLanguageChange={setLanguage}
          darkMode={darkMode}
          onToggleDark={toggleDarkMode}
          unreadCount={unreadCount}
          onOpenDemo={() => setShowDemoModal(true)}
          showAgentDrawer={showAgentDrawer}
          onToggleAgentDrawer={() => setShowAgentDrawer((v) => !v)}
          activeAlias={activeAlias}
        />

        {/* Collapsible Live Agent Activity Panel */}
        <AnimatePresence>
          {showAgentDrawer && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4"
            >
              <AgentActivityPanel
                logs={db.agentLogs}
                onClose={() => setShowAgentDrawer(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Viewport */}
        <main id="main-content" className="flex-1" tabIndex={-1}>
          <Suspense fallback={<RouteSkeleton />}>
          <AnimatePresence mode="wait">
            <motion.div
              key={route + (route === 'match' ? selectedMatchId : '')}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {route === 'landing' && (
                <LandingPage
                  language={language}
                  lostReports={db.lostReports}
                  foundItems={db.foundItems}
                  matches={db.matches}
                  handoverCount={db.handoverPoints.length}
                  onReportLost={() => openReportForm('lost')}
                  onReportFound={() => openReportForm('found')}
                  onOpenMatch={openMatch}
                  onOpenMap={() => setRoute('map')}
                  onOpenDemo={() => setShowDemoModal(true)}
                />
              )}

              {route === 'report' && (
                <ReportFormPage
                  initialType={reportInitialType}
                  language={language}
                  activeOwnerAlias={db.preferences.activeOwnerAlias}
                  activeFinderAlias={db.preferences.activeFinderAlias}
                  onSubmitted={(matchId) => {
                    if (matchId) {
                      openMatch(matchId);
                    } else {
                      setRoute('my-reports');
                    }
                  }}
                />
              )}

              {route === 'my-reports' && (
                <MyReportsPage
                  role={role}
                  activeOwnerAlias={db.preferences.activeOwnerAlias}
                  activeFinderAlias={db.preferences.activeFinderAlias}
                  lostReports={db.lostReports}
                  foundItems={db.foundItems}
                  matches={db.matches}
                  finderProfiles={db.finderProfiles}
                  onOpenMatch={openMatch}
                  onCreateReport={openReportForm}
                />
              )}

              {route === 'match' && currentMatch && currentLost && currentFound && (
                <MatchDetailPage
                  match={currentMatch}
                  lost={currentLost}
                  found={currentFound}
                  messages={db.chatMessages.filter((m) => m.matchId === currentMatch.id)}
                  handoverPoints={db.handoverPoints}
                  helpDesks={db.helpDesks}
                  role={role}
                  language={language}
                  activeOwnerAlias={db.preferences.activeOwnerAlias}
                  activeFinderAlias={db.preferences.activeFinderAlias}
                  onBack={() => setRoute('my-reports')}
                />
              )}

              {route === 'map' && (
                <MapPage
                  lostReports={db.lostReports}
                  foundItems={db.foundItems}
                  handoverPoints={db.handoverPoints}
                />
              )}

              {route === 'notifications' && (
                <NotificationsPage
                  notifications={db.notifications}
                  onOpenMatch={openMatch}
                />
              )}

              {route === 'help-desk' && (
                <HelpDeskPage
                  helpDesks={db.helpDesks}
                  handoverPoints={db.handoverPoints}
                />
              )}

              {route === 'admin' && (
                <AdminPage
                  role={role}
                  onSwitchToAdmin={() => setRole('admin')}
                  lostReports={db.lostReports}
                  foundItems={db.foundItems}
                  matches={db.matches}
                  agentLogs={db.agentLogs}
                  onOpenMatch={openMatch}
                />
              )}
            </motion.div>
          </AnimatePresence>
          </Suspense>
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>FindIt · Privacy-First Lost &amp; Found for Campuses &amp; Events</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setRoute('help-desk')}
                className="hover:text-slate-900 dark:hover:text-white"
              >
                Help Desk Contacts
              </button>
              <button
                type="button"
                onClick={() => setRoute('map')}
                className="hover:text-slate-900 dark:hover:text-white"
              >
                Handover Map
              </button>
              <button
                type="button"
                onClick={() => setRoute('admin')}
                className="hover:text-slate-900 dark:hover:text-white"
              >
                Staff Console
              </button>
            </div>
          </div>
        </footer>

        {/* Live Toast Notification */}
        <AnimatePresence>
          {activeToast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-4 flex items-start gap-3"
            >
              <Bell className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 text-xs">
                <p className="font-semibold text-slate-900 dark:text-white truncate">
                  {activeToast.title}
                </p>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                  {activeToast.body}
                </p>
                {activeToast.matchId && (
                  <button
                    type="button"
                    onClick={() => {
                      openMatch(activeToast.matchId!);
                      setActiveToastId(null);
                    }}
                    className="mt-1.5 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Open match
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveToastId(null)}
                aria-label="Dismiss alert"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Guided 3-Minute Demo Modal */}
        {showDemoModal && (
          <DemoRunnerModal
            onClose={() => setShowDemoModal(false)}
            onOpenMatch={openMatch}
          />
        )}
      </div>
      </ErrorBoundary>
    </MotionConfig>
  );
}
