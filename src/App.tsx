import { useEffect, useState } from 'react';
import { HomepageSection } from '@/src/components/dashboard/HomepageSection';
import { DashboardPage } from '@/src/components/dashboard/DashboardPage';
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
import { useDemoDashboardSession } from '@/src/hooks/useDemoDashboardSession';
import { useSecurityDashboard } from '@/src/hooks/useSecurityDashboard';

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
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
    if (pathname !== '/dashboard' || demoSession.email) return;
    window.history.replaceState({}, '', '/login');
    setPathname('/login');
  }, [demoSession.email, pathname]);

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
      window.history.pushState({}, '', '/dashboard');
      setPathname('/dashboard');
      setProtectedPurpose(null);
    }
    return result;
  };

  const signOutDemoAccess = () => {
    demoSession.endSession();
    navigateHome();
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

  if (pathname === '/login') {
    return (
      <LoginPage
        initialMode={new URLSearchParams(window.location.search).get('mode') === 'register' ? 'register' : 'sign-in'}
        onNavigateHome={navigateHome}
        onDemoAccess={startDemoAccess}
      />
    );
  }

  if (pathname === '/dashboard') {
    if (!demoSession.email) {
      return (
        <LoginPage
          initialMode="sign-in"
          onNavigateHome={navigateHome}
          onDemoAccess={startDemoAccess}
        />
      );
    }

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
