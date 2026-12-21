import { useEffect, useState } from 'react';
import { HomepageSection } from '@/src/components/dashboard/HomepageSection';
import { DashboardPage } from '@/src/components/dashboard/DashboardPage';
import { PersonalWorkspacePage } from '@/src/components/dashboard/PersonalWorkspacePage';
import { GetProtectedModal } from '@/src/components/auth/GetProtectedModal';
import { SecurityHistorySection } from '@/src/components/history/SecurityHistorySection';
import { GuestWorkspaceNavbar } from '@/src/components/layout/GuestWorkspaceNavbar';
import { Header } from '@/src/components/layout/Header';
import { LoginPage } from '@/src/pages/LoginPage';
import { ReportModal } from '@/src/components/reports/ReportModal';
import { CallAnalyzer } from '@/src/components/scanners/CallAnalyzer';
import { MessageScanner } from '@/src/components/scanners/MessageScanner';
import { UrlScanner } from '@/src/components/scanners/UrlScanner';
import { SettingsSection } from '@/src/components/settings/SettingsSection';
import { AccountSettingsPage } from '@/src/components/settings/AccountSettingsPage';
import { useDemoDashboardSession } from '@/src/hooks/useDemoDashboardSession';
import { useSecurityDashboard } from '@/src/hooks/useSecurityDashboard';
import { useAuthSession } from '@/src/hooks/useAuthSession';
import {
  getWorkspaceSummary,
  resendVerificationEmail,
  signOut as signOutAccount,
  type WorkspaceSummary,
} from '@/src/services/authService';

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const {
    user: authUser,
    isLoading: authLoading,
    refresh: refreshAuthSession,
    clear: clearAuthSession,
  } = useAuthSession();
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [protectedPurpose, setProtectedPurpose] = useState<'entry' | 'save-report' | null>(null);
  const [pendingHomeAnchor, setPendingHomeAnchor] = useState<'security-tools' | null>(null);
  const demoSession = useDemoDashboardSession();
  const {
    activeSection,
    navigateTo,
    mobileMenuOpen,
    setMobileMenuOpen,
    globalSearch,
    setGlobalSearch,
    settings,
    updateSettings,
    effectiveMode,
    backendAvailable,
    visibleHistory,
    notifications,
    clearAllNotifications,
    runScan,
    clearHistory,
    restoreDemoSamples,
    selectedReport,
    setSelectedReport,
  } = useSecurityDashboard();

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (pathname === '/dashboard') {
      const demoRoute = new URLSearchParams(window.location.search).get('mode') === 'demo';
      if (demoRoute) {
        if (!demoSession.email) {
          window.history.replaceState({}, '', '/login');
          setPathname('/login');
        }
        return;
      }
      if (authLoading) return;
      if (!authUser) {
        window.history.replaceState({}, '', '/login');
        setPathname('/login');
      }
      return;
    }

    if (pathname === '/account' && !authLoading && !authUser) {
      window.history.replaceState({}, '', '/login');
      setPathname('/login');
      return;
    }

    if (pathname === '/login' && !authLoading && authUser) {
      window.history.replaceState({}, '', '/dashboard');
      setPathname('/dashboard');
    }
  }, [authLoading, authUser, demoSession.email, pathname]);

  useEffect(() => {
    if (pathname !== '/dashboard' || !authUser) {
      setWorkspace(null);
      setWorkspaceError(null);
      return;
    }

    let active = true;
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    getWorkspaceSummary().then(
      (summary) => {
        if (!active) return;
        setWorkspace(summary);
        setWorkspaceLoading(false);
      },
      (error: unknown) => {
        if (!active) return;
        setWorkspaceError(
          error instanceof Error ? error.message : 'Your personal workspace is unavailable.',
        );
        setWorkspaceLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [authUser, pathname]);

  useEffect(() => {
    if (!pendingHomeAnchor || pathname === '/login' || activeSection !== 'overview') return;
    const frame = window.requestAnimationFrame(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth';
      document.getElementById(pendingHomeAnchor)?.scrollIntoView({ behavior, block: 'start' });
      setPendingHomeAnchor(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeSection, pathname, pendingHomeAnchor]);

  const navigateToLogin = (mode: 'sign-in' | 'register') => {
    window.history.pushState({}, '', mode === 'register' ? '/login?mode=register' : '/login');
    setPathname('/login');
    setProtectedPurpose(null);
  };

  const navigateHome = () => {
    window.history.pushState({}, '', '/');
    setPathname('/');
  };

  const startDemoAccess = (email: string) => {
    const result = demoSession.startSession(email);
    if (result.ok) {
      window.history.pushState({}, '', '/dashboard?mode=demo');
      setPathname('/dashboard');
      setProtectedPurpose(null);
    }
    return result;
  };

  const signOutDemoAccess = () => {
    demoSession.endSession();
    navigateHome();
  };

  const completeAccountSignIn = async () => {
    const currentUser = await refreshAuthSession();
    if (!currentUser) {
      throw new Error('The server did not establish an authenticated session.');
    }
    window.history.pushState({}, '', '/dashboard');
    setPathname('/dashboard');
  };

  const handleAccountSignOut = async () => {
    await signOutAccount();
    clearAuthSession();
    window.history.pushState({}, '', '/login');
    setPathname('/login');
  };

  const navigateToAccountSettings = () => {
    window.history.pushState({}, '', '/account');
    setPathname('/account');
  };

  const continueAsGuest = () => {
    setProtectedPurpose(null);
    setPendingHomeAnchor('security-tools');
    navigateTo('overview');
  };

  const promptToSaveReport = () => setProtectedPurpose('save-report');
  const openAccountOptions = () => setProtectedPurpose('entry');
  const backToSecurityTools = () => {
    setPendingHomeAnchor('security-tools');
    navigateTo('overview');
  };

  const handleSwitchToDemo = () => {
    updateSettings({ preferDemoMode: true });
  };

  const handleToggleDemoMode = () => {
    updateSettings({ preferDemoMode: effectiveMode === 'live' });
  };

  const historyRecords = visibleHistory.filter((record) => !record.isDemoRecord);

  if (pathname === '/login' || pathname === '/reset-password') {
    return (
      <LoginPage
        initialMode={
          pathname === '/reset-password'
            ? 'reset-password'
            : new URLSearchParams(window.location.search).get('mode') === 'register'
              ? 'register'
              : 'sign-in'
        }
        resetToken={new URLSearchParams(window.location.search).get('token') ?? undefined}
        onNavigateHome={navigateHome}
        onAuthenticated={completeAccountSignIn}
        onDemoAccess={startDemoAccess}
      />
    );
  }

  if (pathname === '/dashboard') {
    const demoRoute = new URLSearchParams(window.location.search).get('mode') === 'demo';
    if (demoRoute && demoSession.email) {
      return (
        <DashboardPage
          email={demoSession.email}
          scans={demoSession.scans}
          savedReports={demoSession.savedReports}
          mode={effectiveMode}
          storageError={demoSession.storageError}
          onSignOut={signOutDemoAccess}
          onRecordScan={demoSession.recordScan}
          onSaveReport={demoSession.saveReport}
          onUpdateReportStatus={demoSession.updateReportStatus}
          onDeleteReport={demoSession.deleteReport}
          onAnalyze={(category, input) =>
            runScan(category, input, { persistHistory: false })
          }
          onAnalyzeCall={(input) => runScan('call', input, { persistHistory: false })}
          onSwitchToDemo={handleSwitchToDemo}
        />
      );
    }

    if (authLoading) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#071425] px-4 text-sm text-white/70">
          Checking your secure session…
        </main>
      );
    }

    if (authUser) {
      if (workspaceLoading) {
        return (
          <main className="flex min-h-screen items-center justify-center bg-[#071425] px-4 text-sm text-white/70">
            Loading your personal workspace…
          </main>
        );
      }
      if (workspaceError || !workspace) {
        return (
          <main className="flex min-h-screen items-center justify-center bg-[#071425] px-4 text-white">
            <section className="max-w-lg rounded-2xl border border-white/10 bg-[#0C1C30] p-6">
              <h1 className="font-heading text-xl font-semibold">Workspace unavailable</h1>
              <p role="alert" className="mt-2 text-sm leading-6 text-white/65">
                {workspaceError ?? 'Your personal workspace could not be loaded.'}
              </p>
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="min-h-10 rounded-xl bg-[#FF7100] px-4 text-sm font-semibold text-white"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => void handleAccountSignOut()}
                  className="min-h-10 rounded-xl border border-white/15 px-4 text-sm text-white/75"
                >
                  Sign out
                </button>
              </div>
            </section>
          </main>
        );
      }
      return (
        <PersonalWorkspacePage
          workspace={workspace}
          mode={effectiveMode}
          onAnalyze={(category, input) =>
            runScan(category, input, { persistHistory: false })
          }
          onAnalyzeCall={(input) =>
            runScan('call', input, { persistHistory: false })
          }
          onSwitchToDemo={handleSwitchToDemo}
          onOpenAccountSettings={navigateToAccountSettings}
          onSignOut={() => void handleAccountSignOut()}
          onAuthenticatedScanComplete={async () => {
            try {
              setWorkspace(await getWorkspaceSummary());
            } catch {
              console.error('Personal workspace refresh after scan failed.');
            }
          }}
        />
      );
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#071425] px-4 text-sm text-white/70">
        Redirecting to sign in…
      </main>
    );
  }

  if (pathname === '/account') {
    if (authLoading || !authUser) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#071425] px-4 text-sm text-white/70">
          Checking your secure session…
        </main>
      );
    }
    return (
      <AccountSettingsPage
        user={authUser}
        onBack={() => {
          window.history.pushState({}, '', '/dashboard');
          setPathname('/dashboard');
        }}
        onResendVerification={() => resendVerificationEmail(authUser.email)}
      />
    );
  }

  const messageScannerActive = activeSection === 'message-scanner';
  const urlScannerActive = activeSection === 'url-scanner';
  const standaloneScannerActive = messageScannerActive || urlScannerActive;
  const guestWorkspaceActive = standaloneScannerActive || activeSection === 'call-analyzer';

  return (
    <div
      className={
        guestWorkspaceActive
          ? 'min-h-screen w-full bg-[#071425] text-white'
          : 'min-h-screen w-full bg-[#FFFDF5] text-[#263449]'
      }
    >
      {guestWorkspaceActive ? (
        <GuestWorkspaceNavbar
          mode={effectiveMode}
          onBackToTools={backToSecurityTools}
          onToggleMode={handleToggleDemoMode}
        />
      ) : (
        <Header
          activeSection={activeSection}
          onNavigate={navigateTo}
          mobileOpen={mobileMenuOpen}
          onMobileOpenChange={setMobileMenuOpen}
          effectiveMode={effectiveMode}
          notifications={notifications}
          onInspectReport={setSelectedReport}
          onClearNotifications={clearAllNotifications}
          onToggleDemoMode={handleToggleDemoMode}
          onGetProtected={() => setProtectedPurpose('entry')}
        />
      )}

      <main
        className={
          activeSection === 'overview'
            ? ''
            : messageScannerActive
              ? 'aegis-message-workspace min-h-screen'
              : urlScannerActive
                ? 'aegis-url-workspace min-h-screen'
              : 'aegis-workspace min-h-[calc(100svh-76px)] px-4 py-6 sm:px-6 lg:px-8 lg:py-8'
        }
      >
        {activeSection !== 'overview' && !standaloneScannerActive && (
          <div className="mx-auto mb-7 flex w-full max-w-[1200px] items-center justify-between gap-4">
            <span className="font-mono text-[9px] font-medium tracking-[.2em] text-white/50 sm:text-[10px]">
              AEGIS ONE <span className="text-[#20A890]">/</span> INTELLIGENCE WORKSPACE
            </span>
            <span className="hidden text-[10px] font-medium tracking-[.12em] text-white/35 sm:block">
              ONE PLATFORM. EVERY DIGITAL THREAT.
            </span>
          </div>
        )}

        {activeSection === 'overview' && (
          <HomepageSection
            onNavigate={navigateTo}
            history={historyRecords}
            onViewReport={setSelectedReport}
          />
        )}

        {activeSection === 'message-scanner' && (
          <MessageScanner
            mode={effectiveMode}
            onAnalyze={(input) => runScan('message', input)}
            onSwitchToDemo={handleSwitchToDemo}
            onAccountOptions={openAccountOptions}
            onSaveReport={promptToSaveReport}
          />
        )}

        {activeSection === 'url-scanner' && (
          <UrlScanner
            mode={effectiveMode}
            onAnalyze={(input) => runScan('url', input)}
            onSwitchToDemo={handleSwitchToDemo}
            onAccountOptions={openAccountOptions}
            onSaveReport={promptToSaveReport}
          />
        )}

        {activeSection === 'call-analyzer' && (
          <CallAnalyzer
            mode={effectiveMode}
            onAnalyze={(input) => runScan('call', input)}
            onSwitchToDemo={handleSwitchToDemo}
            onSaveReport={promptToSaveReport}
          />
        )}

        {activeSection === 'history' && (
          <SecurityHistorySection
            records={historyRecords}
            searchQuery={globalSearch}
            onSearchQueryChange={setGlobalSearch}
            onViewReport={setSelectedReport}
            onClearHistory={clearHistory}
            onNavigate={navigateTo}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsSection
            settings={settings}
            onUpdateSettings={updateSettings}
            effectiveMode={effectiveMode}
            backendAvailable={backendAvailable}
            onClearHistory={clearHistory}
            onRestoreDemoSamples={restoreDemoSamples}
          />
        )}
      </main>

      <ReportModal
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
        onSaveReport={promptToSaveReport}
        onScanAgain={(report) => {
          setSelectedReport(null);
          if (report.category === 'message') navigateTo('message-scanner');
          else if (report.category === 'url') navigateTo('url-scanner');
          else navigateTo('call-analyzer');
        }}
      />
      <GetProtectedModal
        open={protectedPurpose !== null}
        purpose={protectedPurpose ?? 'entry'}
        onOpenChange={(open) => setProtectedPurpose(open ? (protectedPurpose ?? 'entry') : null)}
        onChooseAuth={navigateToLogin}
        onContinueAsGuest={continueAsGuest}
      />
    </div>
  );
}
