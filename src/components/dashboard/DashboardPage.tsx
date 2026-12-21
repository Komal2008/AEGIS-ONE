import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  FileText,
  GitCompareArrows,
  Link2,
  Mail,
  PhoneCall,
  ScanLine,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DashboardNavbar } from '@/src/components/dashboard/DashboardNavbar';
import {
  DashboardShieldVisual,
  ScanActivityChart,
  ScannerIconVisual,
  type ScannerTone,
} from '@/src/components/dashboard/DashboardVisuals';
import { ThreatRelationshipGraph } from '@/src/components/dashboard/ThreatRelationshipGraph';
import { ReportModal } from '@/src/components/reports/ReportModal';
import { RiskBadge } from '@/src/components/ui/RiskBadge';
import { SecurityVault } from '@/src/components/dashboard/SecurityVault';
import { CallAnalyzer } from '@/src/components/scanners/CallAnalyzer';
import { MessageScanner } from '@/src/components/scanners/MessageScanner';
import { UrlScanner } from '@/src/components/scanners/UrlScanner';
import type {
  SecurityVaultReport,
  WorkspaceSummary,
} from '@/src/services/authService';
import { makeHistorySafeReport } from '@/src/services/threatAnalysisService';
import type { SavedReportStatus, SavedThreatReport, DashboardAnchor } from '@/src/types/dashboard';
import type { AnalysisMode, ScanCategory, ThreatReport } from '@/src/types/security';
import { formatCategoryLabel, formatRiskLabel, formatTimestamp } from '@/src/utils/formatters';

type ActiveScanner = ScanCategory | null;
type DateFilter = 'all' | '7d' | '30d';
type RelationshipGroup = { hostname: string; reports: SavedThreatReport[] };
type DashboardTheme = 'dark' | 'light';

const DASHBOARD_THEME_KEY = 'aegis_one_dashboard_theme_v1';

function readDashboardTheme(): DashboardTheme {
  try {
    return localStorage.getItem(DASHBOARD_THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

interface DashboardPageProps {
  email: string;
  scans: ThreatReport[];
  savedReports: SavedThreatReport[];
  mode: AnalysisMode;
  storageError: string | null;
  onSignOut: () => void;
  onRecordScan: (report: ThreatReport) => boolean;
  onSaveReport: (report: ThreatReport) => boolean;
  onUpdateReportStatus: (id: string, status: SavedReportStatus) => boolean;
  onDeleteReport: (id: string) => boolean;
  onAnalyze: (category: ScanCategory, input: string) => Promise<ThreatReport>;
  onAnalyzeCall: (input: string) => Promise<ThreatReport>;
  onSwitchToDemo: () => void;
  account?: WorkspaceSummary;
  onOpenAccountSettings?: () => void;
  onAuthenticatedScanComplete?: (report: ThreatReport) => void | Promise<void>;
}

const tools: {
  category: ScanCategory;
  title: string;
  description: string;
  Icon: typeof Mail;
  iconClass: string;
  tone: ScannerTone;
}[] = [
  {
    category: 'message',
    title: 'Message & Email Scanner',
    description: 'Detect phishing, impersonation and suspicious messages.',
    Icon: Mail,
    iconClass: 'border-[#FF7100]/25 bg-[#FF7100]/[.12] text-[#FF9A4A]',
    tone: 'orange',
  },
  {
    category: 'url',
    title: 'URL & Link Inspector',
    description: 'Inspect suspicious links and visible URL indicators.',
    Icon: Link2,
    iconClass: 'border-[#FFE65A]/25 bg-[#FFE65A]/[.1] text-[#FFE989]',
    tone: 'amber',
  },
  {
    category: 'call',
    title: 'Call Scam Analyzer',
    description: 'Identify social engineering patterns in call transcripts.',
    Icon: PhoneCall,
    iconClass: 'border-[#20A890]/25 bg-[#20A890]/[.1] text-[#73DFCA]',
    tone: 'teal',
  },
];

function getHostnameGroups(reports: SavedThreatReport[]): RelationshipGroup[] {
  const groups = new Map<string, SavedThreatReport[]>();
  reports.forEach((report) => {
    const hostname = report.urlDetails?.hostname.trim().toLowerCase();
    if (!hostname) return;
    const matches = groups.get(hostname) ?? [];
    matches.push(report);
    groups.set(hostname, matches);
  });
  return Array.from(groups, ([hostname, matches]) => ({ hostname, reports: matches }))
    .filter((group) => group.reports.length > 1);
}

function getRecommendations(scans: ThreatReport[]) {
  const seen = new Set<string>();
  return scans.flatMap((report) =>
    report.recommendedActions
      .filter((action) => {
        const key = action.trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((action) => ({ action, report })),
  ).slice(0, 6);
}

function toGuestGraphReports(reports: SavedThreatReport[]): SecurityVaultReport[] {
  const scanTypeByCategory: Record<ScanCategory, SecurityVaultReport['scanType']> = {
    message: 'MESSAGE',
    url: 'URL',
    call: 'CALL',
  };
  const severityMap = {
    low: 'LOW',
    medium: 'MEDIUM',
    high: 'HIGH',
  } as const;

  return reports.map((report) => ({
    id: report.id,
    scanType: scanTypeByCategory[report.category],
    riskLevel: report.riskLevel === 'SAFE' ? 'LOW' : report.riskLevel,
    status: report.status === 'FAILED' ? 'FAILED' : 'COMPLETED',
    createdAt: report.timestamp,
    explanation: report.explanation || report.summary,
    findings: report.detectedIndicators.map((indicator) => ({
      indicator: indicator.label,
      evidence: indicator.detail,
      severity: severityMap[indicator.severity],
      ...(indicator.source ? { source: indicator.source } : {}),
    })),
    recommendations: report.recommendedActions,
    threatIndicators: [],
  }));
}

function formatStatus(status: SavedReportStatus): string {
  if (status === 'reviewed') return 'Reviewed';
  if (status === 'resolved') return 'Resolved';
  return 'Saved';
}

export function DashboardPage({
  email,
  scans,
  savedReports,
  mode,
  storageError,
  onSignOut,
  onRecordScan,
  onSaveReport,
  onUpdateReportStatus,
  onDeleteReport,
  onAnalyze,
  onAnalyzeCall,
  onSwitchToDemo,
  account,
  onOpenAccountSettings,
  onAuthenticatedScanComplete,
}: DashboardPageProps) {
  const [activeAnchor, setActiveAnchor] = useState<DashboardAnchor>('overview');
  const [activeScanner, setActiveScanner] = useState<ActiveScanner>(null);
  const [selectedReport, setSelectedReport] = useState<ThreatReport | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ScanCategory>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [theme, setTheme] = useState<DashboardTheme>(readDashboardTheme);
  const [accountRelatedReportCount, setAccountRelatedReportCount] = useState<number | null>(null);
  const [accountGraphData, setAccountGraphData] = useState<{
    reports: SecurityVaultReport[] | null;
    error: string | null;
  }>({ reports: null, error: null });

  const relationships = useMemo(() => getHostnameGroups(savedReports), [savedReports]);
  const guestGraphReports = useMemo(
    () => toGuestGraphReports(savedReports),
    [savedReports],
  );
  const handleGraphDataChange = useCallback(
    (reports: SecurityVaultReport[] | null, error: string | null) => {
      setAccountGraphData({ reports, error });
    },
    [],
  );
  const recommendations = useMemo(() => getRecommendations(scans), [scans]);
  const connectedIncidentCount = useMemo(
    () => new Set(relationships.flatMap(({ reports }) => reports.map((report) => report.id))).size,
    [relationships],
  );
  const highRiskCount = account?.stats.highRiskScans ??
    scans.filter((report) => report.riskLevel === 'HIGH').length;
  const mediumRiskCount = account?.stats.mediumRiskScans ??
    scans.filter((report) => report.riskLevel === 'MEDIUM').length;
  const totalScanCount = account?.stats.totalScans ?? scans.length;
  const alertCount = highRiskCount + mediumRiskCount;

  const filteredSavedReports = useMemo(() => {
    const cutoff = dateFilter === 'all'
      ? null
      : Date.now() - (dateFilter === '7d' ? 7 : 30) * 24 * 60 * 60 * 1000;
    return [...savedReports]
      .filter((report) => categoryFilter === 'all' || report.category === categoryFilter)
      .filter((report) => {
        if (cutoff === null) return true;
        const timestamp = new Date(report.timestamp).getTime();
        return Number.isFinite(timestamp) && timestamp >= cutoff;
      })
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  }, [categoryFilter, dateFilter, savedReports]);

  useEffect(() => {
    const updateActiveAnchor = () => {
      const marker = window.innerHeight * 0.3;
      let nextAnchor: DashboardAnchor = 'overview';
      for (const anchor of [
        'security-tools',
        'threat-intelligence',
        'defense-assistant',
        'vault',
      ] as const) {
        const section = document.getElementById(anchor);
        if (section && section.getBoundingClientRect().top <= marker) nextAnchor = anchor;
      }
      setActiveAnchor(nextAnchor);
    };

    window.addEventListener('scroll', updateActiveAnchor, { passive: true });
    updateActiveAnchor();
    return () => window.removeEventListener('scroll', updateActiveAnchor);
  }, []);

  useEffect(() => {
    if (!actionMessage) return;
    const timeout = window.setTimeout(() => setActionMessage(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [actionMessage]);

  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('#overview, #security-tools, #threat-intelligence, #defense-assistant, #vault'),
    );
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    sections.forEach((section) => {
      section.classList.add('dashboard-reveal');
      observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  const navigateTo = (anchor: DashboardAnchor) => {
    setActiveAnchor(anchor);
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    document.getElementById(anchor)?.scrollIntoView({ behavior, block: 'start' });
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem(DASHBOARD_THEME_KEY, nextTheme);
    } catch {
      setActionMessage('Theme changed for this visit, but could not be saved in browser storage.');
    }
  };

  const saveReport = (report: ThreatReport) => {
    const alreadySaved = savedReports.some((saved) => saved.id === report.id);
    if (alreadySaved) {
      setActionMessage('This report is already in My Vault.');
      return true;
    }
    const saved = onSaveReport(makeHistorySafeReport(report));
    setActionMessage(saved ? 'Report saved to this session’s My Vault.' : null);
    return saved;
  };

  const recordScan = (report: ThreatReport) => {
    const stored = onRecordScan(makeHistorySafeReport(report));
    if (!stored) setActionMessage('The scan completed, but could not be stored in this session.');
    return stored;
  };

  const handleScanComplete = (report: ThreatReport) => {
    if (!account) {
      recordScan(report);
      return;
    }

    if (report.persistenceStatus === 'saved') {
      setActionMessage('Scan report saved to your personal security history.');
      void onAuthenticatedScanComplete?.(report);
    } else if (report.persistenceStatus === 'failed') {
      setActionMessage('The analysis is available, but this report could not be saved.');
    } else if (report.persistenceStatus === 'guest') {
      setActionMessage('This scan was not saved. Please refresh your account session and try again.');
    }
  };

  const handleDeleteReport = (id: string) => {
    if (onDeleteReport(id)) {
      if (selectedReport?.id === id) setSelectedReport(null);
      setActionMessage('Report removed from this session’s Vault.');
    }
  };

  const scannerTitle = tools.find((tool) => tool.category === activeScanner)?.title;
  const displayName = account?.user.name || (email
    .split('@')[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toLocaleUpperCase()}${part.slice(1)}`)
    .join(' ') || 'there');

  return (
    <div className={`aegis-dashboard min-h-screen overflow-x-clip text-white ${theme === 'light' ? 'dashboard-light' : 'dashboard-dark'}`}>
      <DashboardNavbar
        email={email}
        userName={account?.user.name}
        isAuthenticated={Boolean(account)}
        activeAnchor={activeAnchor}
        alertCount={alertCount}
        theme={theme}
        onNavigate={navigateTo}
        onToggleTheme={toggleTheme}
        onAccountSettings={onOpenAccountSettings}
        onSignOut={onSignOut}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 py-5 sm:gap-12 sm:px-7 sm:py-7 lg:gap-16 lg:px-10 lg:py-9 xl:pr-24">
        <section id="overview" className="scroll-mt-24">
          <div className="dashboard-panel dashboard-hero grid gap-6 rounded-2xl border border-white/[.1] bg-[#0C1C30]/70 p-5 shadow-[0_16px_44px_rgba(0,0,0,.12)] sm:p-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(290px,.7fr)] lg:items-center lg:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-heading text-[11px] font-semibold tracking-[.12em] text-[#FF9A4A]">
                  PERSONAL SECURITY WORKSPACE
                </p>
              </div>
              <h1 id="overview-heading" className="mt-4 font-heading text-3xl font-semibold tracking-[-.035em] text-[#FFFDF5] sm:text-4xl lg:text-[42px]">
                Welcome back, {displayName}.
              </h1>
              <p className="mt-2 break-words text-sm text-white/70">{email}</p>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">
                {account
                  ? 'Review security reports associated with your authenticated account.'
                  : 'Review your scans, saved reports, and security insights.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveScanner('message')}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#FF7100] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#E56500] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                >
                  Scan Now <ArrowUpRight className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('security-tools')}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-white/65 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                >
                  Choose a scanner <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="dashboard-hero-visual relative min-h-[164px] min-w-0">
              <DashboardShieldVisual className="pointer-events-none absolute -right-2 top-1/2 z-0 h-[190px] w-[230px] -translate-y-1/2 opacity-70 sm:opacity-80" />
              {account ? (
                <div className="relative z-10 ml-auto max-w-[390px] border-t border-white/10 pt-4 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                  <p className="font-heading text-[11px] font-semibold tracking-[.1em] text-white/65">
                    ACCOUNT ACTIVITY
                  </p>
                  <p className="mt-3 font-heading text-3xl font-semibold tabular-nums text-[#FFE989]">
                    {account.stats.totalScans} {account.stats.totalScans === 1 ? 'report' : 'reports'}
                  </p>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-white/65">
                    Stored for this account. Your reports and evidence-based relationships are available in the Security Vault below.
                  </p>
                </div>
              ) : (
                <div className="relative z-10">
                  <ScanActivityChart reports={scans} />
                </div>
              )}
            </div>
          </div>

          <section aria-labelledby="security-overview-heading" className="dashboard-panel dashboard-kpis rounded-2xl border border-white/[.1] bg-[#0C1C30]/70 px-4 py-5 shadow-[0_16px_44px_rgba(0,0,0,.1)] sm:px-6 sm:py-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="security-overview-heading" className="font-heading text-lg font-semibold text-white/90">
                  Security Overview
                </h2>
              </div>
              <p className="text-xs text-white/60">
                {account
                  ? 'Counts reflect reports stored for your account.'
                  : 'Based on scans and reports saved in this session.'}
              </p>
            </div>
            <div className="relative mt-5 grid grid-cols-2 gap-y-4 lg:grid-cols-4 lg:gap-y-0">
              <span className="absolute left-[12.5%] right-[12.5%] top-[5px] hidden h-px bg-white/[.14] lg:block" aria-hidden="true" />
              {[
                { label: 'Total scans', value: totalScanCount, Icon: ScanLine, accent: 'border-[#FFE65A]/20 bg-[#FFE65A]/[.08] text-[#FFE989]' },
                { label: 'High-risk findings', value: highRiskCount, Icon: ShieldAlert, accent: 'border-[#FF7100]/20 bg-[#FF7100]/[.08] text-[#FF9A4A]' },
                { label: 'Saved reports', value: account?.stats.totalScans ?? savedReports.length, Icon: FileText, accent: 'border-[#20A890]/20 bg-[#20A890]/[.08] text-[#73DFCA]' },
                { label: account ? 'Related reports' : 'Connected incidents', value: account ? accountRelatedReportCount ?? '—' : connectedIncidentCount, Icon: GitCompareArrows, accent: 'border-[#FF9A4A]/20 bg-[#FF9A4A]/[.08] text-[#FFB276]' },
              ].map(({ label, value, Icon, accent }, index) => (
                <div
                  key={label}
                  className={`relative min-w-0 py-3 ${
                    index % 2 === 0 ? 'border-b border-white/10 pr-3' : 'border-b border-l border-white/10 pl-3'
                  } ${index >= 2 ? 'border-b-0' : ''} lg:border-b-0 lg:border-l lg:border-white/10 lg:px-3 lg:text-center ${
                    index === 0 ? 'lg:border-l-0 lg:pl-0' : ''
                  } ${index === 3 ? 'lg:pr-0' : ''}`}
                >
                  <span className={`mb-2 inline-flex size-9 items-center justify-center rounded-lg border ${accent}`}>
                    <Icon className="size-[18px]" aria-hidden="true" />
                  </span>
                  <p className="text-xs font-medium text-white/70">{label}</p>
                  <p className="mt-1 font-heading text-3xl font-semibold leading-none text-white tabular-nums">
                    {value}
                  </p>
                  {account && index > 1 && (
                    <p className="mt-1 text-[10px] leading-4 text-white/45">
                      {index === 2
                        ? 'Persistent reports in your account'
                        : accountRelatedReportCount === null
                          ? 'Correlation data loads with your vault'
                          : 'Reports with matched indicators'}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </section>

        <section id="security-tools" className="scroll-mt-24">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="font-heading text-[11px] font-semibold tracking-[.12em] text-[#FF9A4A]">
                02 / SECURITY TOOLS
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold tracking-[-.025em] text-[#FFFDF5]">
                Security Tools
              </h2>
            </div>
            <p className="max-w-lg text-sm leading-6 text-white/65">
              Run a focused check on a message, URL, or call transcript.
            </p>
          </div>

          <div className="dashboard-panel dashboard-tools-grid mt-5 grid gap-3 rounded-2xl border border-white/[.1] bg-[#0C1C30]/70 p-3 shadow-[0_16px_44px_rgba(0,0,0,.1)] sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
            {tools.map(({ category, title, description, Icon, tone }, index) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveScanner(category)}
                className="group flex min-h-[160px] min-w-0 items-start gap-4 rounded-xl border border-white/[.08] bg-[#071425]/35 p-4 text-left transition-[border-color,background-color,transform] hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A] sm:p-5"
              >
                <ScannerIconVisual Icon={Icon} tone={tone} />
                <span className="flex min-w-0 flex-1 flex-col self-stretch">
                  <span className="font-heading text-[11px] font-medium tracking-[.1em] text-white/55">
                    TOOL 0{index + 1}
                  </span>
                  <span className="mt-1.5 font-heading text-sm font-semibold leading-5 text-white sm:text-base">{title}</span>
                  <span className="mt-1.5 text-sm leading-5 text-white/65">{description}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-xs font-semibold text-[#FF9A4A] transition-colors group-hover:text-[#FFC27C]">
                    Open scanner <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section id="threat-intelligence" className="scroll-mt-24">
          <div className="dashboard-panel dashboard-feature grid gap-6 rounded-2xl border border-white/[.1] bg-[#0C1C30]/70 p-5 shadow-[0_16px_44px_rgba(0,0,0,.1)] sm:p-6 lg:grid-cols-[minmax(250px,.55fr)_minmax(0,1.45fr)] lg:gap-8 lg:p-7">
            <div>
              <p className="font-heading text-[11px] font-semibold tracking-[.12em] text-[#20A890]">
                03 / THREAT INTELLIGENCE
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold tracking-[-.03em] text-[#FFFDF5]">
                Threat Relationship Mapping
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-6 text-white/55">
                {account
                  ? 'Explore account-owned scan reports and indicators in an interactive evidence graph.'
                  : 'Explore reports saved in this guest session. Guest graph data is temporary and is not retained as a personal graph.'}
              </p>
              <p className="mt-3 max-w-sm text-sm leading-6 text-white/60">
                Exact domain, email, and phone matches are separated from possible finding-label similarities. Links never establish common attribution.
              </p>
            </div>
            <ThreatRelationshipGraph
              reports={account ? accountGraphData.reports ?? [] : guestGraphReports}
              authenticated={Boolean(account)}
              loading={Boolean(account && !accountGraphData.reports && !accountGraphData.error)}
              error={account ? accountGraphData.error : null}
            />
          </div>
        </section>

        <section id="defense-assistant" className="scroll-mt-24">
          <div className="dashboard-panel dashboard-feature dashboard-actions grid gap-6 rounded-2xl border border-white/[.1] bg-[#0C1C30]/70 p-5 shadow-[0_16px_44px_rgba(0,0,0,.1)] sm:p-6 lg:grid-cols-[minmax(250px,.55fr)_minmax(0,1.45fr)] lg:gap-8 lg:p-7">
            <div>
              <p className="font-heading text-[11px] font-semibold tracking-[.12em] text-[#FF9A4A]">
                04 / PERSONAL DEFENSE
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold tracking-[-.03em] text-[#FFFDF5]">
                Recommended actions
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-6 text-white/55">
                Practical next steps drawn from your own scan reports.
              </p>
            </div>

            {recommendations.length === 0 ? (
              <div className="border-y border-white/[.12] py-5">
                <p className="text-sm font-medium text-white/85">No recommendations yet</p>
                <p className="mt-1 text-sm leading-6 text-white/60">
                  {account
                    ? 'No stored account reports currently include recommendations.'
                    : 'Complete an analysis to see actions tied to its actual findings.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigateTo('security-tools')}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF9A4A] transition-colors hover:text-[#FFC27C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                >
                  Choose a scanner <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="divide-y divide-white/[.09] border-y border-white/[.12]">
                {recommendations.map(({ action, report }, index) => (
                  <article key={`${report.id}-${action}`} className="flex min-w-0 gap-4 py-4 first:pt-4">
                    <span className="w-7 shrink-0 pt-0.5 font-heading text-xs font-semibold text-[#FF9A4A]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-6 text-white/90">{action}</p>
                      <button
                        type="button"
                        onClick={() => setSelectedReport(report)}
                        className="mt-1 text-xs font-medium text-white/60 underline decoration-white/20 underline-offset-2 transition-colors hover:text-[#8BE4D1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                      >
                        Source: {formatCategoryLabel(report.category)} · {formatRiskLabel(report.riskLevel)} · {report.mode === 'demo' ? 'Illustrative demo' : 'Live analysis'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section id="vault" className="dashboard-panel dashboard-vault scroll-mt-24 rounded-2xl border border-white/[.1] bg-[#0C1C30]/70 p-4 shadow-[0_16px_44px_rgba(0,0,0,.1)] sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-heading text-[11px] font-semibold tracking-[.12em] text-[#73DFCA]">
                {account ? '05 / PERSONAL SECURITY VAULT' : '05 / THREAT TIMELINE & VAULT'}
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold tracking-[-.025em] text-[#FFFDF5]">
                {account ? 'Security Vault' : 'Threat Timeline & My Vault'}
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/60">
                {account
                  ? 'Review all reports saved to your authenticated account and inspect evidence-based links between indicators.'
                  : 'Saved reports remain in this browser tab session only and are cleared when you sign out.'}
              </p>
            </div>
            {!account && <div className="flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="vault-category-filter">Filter by scanner</label>
              <select
                id="vault-category-filter"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value as 'all' | ScanCategory)}
                className="h-10 rounded-lg border border-white/10 bg-[#0C1C30] px-3 text-sm text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
              >
                <option value="all">All scanners</option>
                <option value="message">Messages</option>
                <option value="url">URLs</option>
                <option value="call">Calls</option>
              </select>
              <label className="sr-only" htmlFor="vault-date-filter">Filter by date</label>
              <select
                id="vault-date-filter"
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value as DateFilter)}
                className="h-10 rounded-lg border border-white/10 bg-[#0C1C30] px-3 text-sm text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
              >
                <option value="all">Any date</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
            </div>}
          </div>

          {account ? (
            <SecurityVault
              refreshKey={account.stats.totalScans}
              onViewReport={setSelectedReport}
              onRelatedReportCountChange={setAccountRelatedReportCount}
              onGraphDataChange={handleGraphDataChange}
            />
          ) : savedReports.length === 0 ? (
            <div className="mt-5 border-y border-dashed border-white/15 py-6">
              <p className="text-sm font-semibold text-white/75">Your Vault is empty</p>
              <p className="mt-1 text-sm leading-6 text-white/60">
                Run a scanner and choose “Save to My Vault” to keep a report for this session.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('security-tools')}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF9A4A] transition-colors hover:text-[#FFC27C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
              >
                Open Security Tools <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : filteredSavedReports.length === 0 ? (
            <div className="mt-5 border-y border-white/[.1] py-6 text-sm text-white/55">
              No saved reports match these filters.
            </div>
          ) : (
            <div className="relative mt-5 flex flex-col divide-y divide-white/[.09] border-y border-white/[.12] before:absolute before:bottom-4 before:left-[10px] before:top-4 before:w-px before:bg-white/20">
              {filteredSavedReports.map((report) => (
                <article
                  key={report.id}
                  className="relative flex min-w-0 flex-col justify-between gap-3 py-4 pl-8 sm:flex-row sm:items-center sm:pl-9"
                >
                  <span className="absolute left-[5px] top-[23px] size-3 rounded-full border border-[#FF7100]/70 bg-[#071425]">
                    <span className="absolute inset-[3px] rounded-full bg-[#FF7100]" />
                  </span>
                  <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-white/85">
                          {formatCategoryLabel(report.category)}
                        </span>
                        <RiskBadge level={report.riskLevel} />
                        <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-white/70">
                          {formatStatus(report.vaultStatus)}
                        </span>
                        {report.mode === 'demo' && (
                          <span className="rounded-full border border-[#FFE65A]/15 bg-[#FFE65A]/[.04] px-2 py-0.5 font-heading text-[11px] font-medium tracking-wide text-[#FFE989]">
                            ILLUSTRATIVE DEMO
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm font-medium leading-5 text-white/85">{report.summary}</p>
                      <p className="mt-1 break-all font-mono text-xs leading-5 text-white/55">
                        {report.inputPreview}
                      </p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-white/55">
                        <Clock3 className="size-3" aria-hidden="true" />
                        {formatTimestamp(report.timestamp)}
                      </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:max-w-[54%] sm:justify-end">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(report)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-semibold text-white/80 transition-colors hover:bg-white/[.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                      >
                        View details
                      </button>
                      {report.vaultStatus === 'saved' && (
                        <button
                          type="button"
                          onClick={() => onUpdateReportStatus(report.id, 'reviewed')}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#20A890]/20 px-3 text-xs font-semibold text-[#8BE4D1] transition-colors hover:bg-[#20A890]/[.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                        >
                          Mark Reviewed
                        </button>
                      )}
                      {report.vaultStatus !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => onUpdateReportStatus(report.id, 'resolved')}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#FFE65A]/20 px-3 text-xs font-semibold text-[#FFE989] transition-colors hover:bg-[#FFE65A]/[.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                        >
                          Mark Resolved
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Delete ${formatCategoryLabel(report.category)} report`}
                        onClick={() => handleDeleteReport(report.id)}
                        className="flex size-9 items-center justify-center rounded-lg border border-[#D92D20]/20 text-[#F2A09A] transition-colors hover:bg-[#D92D20]/[.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D92D20]"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="dashboard-footer border-t border-white/[.08] pt-5 text-center text-xs leading-5 text-white/55">
          {account
            ? 'Your identity and reports above come from your authenticated account. Scanner reports are saved only after server-side session verification.'
            : 'Demo Access is a browser-only session. Data is cleared when you sign out; passwords are never saved.'}
        </footer>
      </main>

      {storageError && (
        <div role="alert" className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-xl rounded-xl border border-[#D92D20]/35 bg-[#25151B] px-4 py-3 text-xs text-[#FFD4D0] shadow-xl">
          {storageError}
        </div>
      )}
      {actionMessage && (
        <div role="status" className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-xl rounded-xl border border-[#20A890]/25 bg-[#0A241F] px-4 py-3 text-xs text-[#B8F0E4] shadow-xl">
          {actionMessage}
        </div>
      )}

      <Dialog open={activeScanner !== null} onOpenChange={(open) => !open && setActiveScanner(null)}>
        <DialogContent
          showCloseButton
          className="max-h-[92vh] w-[calc(100%-2rem)] max-w-[1400px] overflow-y-auto border border-white/10 bg-[#071425] p-0 text-white sm:max-w-[1400px] sm:rounded-2xl"
        >
          <DialogHeader className="sr-only">
            <DialogTitle>{scannerTitle ?? 'Security Scanner'}</DialogTitle>
          </DialogHeader>
          {activeScanner === 'message' && (
            <MessageScanner
              embedded
              mode={mode}
              onAnalyze={(input) => onAnalyze('message', input)}
              onSwitchToDemo={onSwitchToDemo}
              onSaveReport={account ? undefined : saveReport}
              onScanComplete={handleScanComplete}
            />
          )}
          {activeScanner === 'url' && (
            <UrlScanner
              embedded
              mode={mode}
              onAnalyze={(input) => onAnalyze('url', input)}
              onSwitchToDemo={onSwitchToDemo}
              onSaveReport={account ? undefined : saveReport}
              onScanComplete={handleScanComplete}
            />
          )}
          {activeScanner === 'call' && (
            <div className="bg-[#071425] p-3 sm:p-5">
              <CallAnalyzer
                embedded
                mode={mode}
                onAnalyze={async (input) => {
                  const report = await onAnalyzeCall(input);
                  handleScanComplete(report);
                  return report;
                }}
                onSwitchToDemo={onSwitchToDemo}
                onSaveReport={account ? undefined : saveReport}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ReportModal
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
        onSaveReport={account ? undefined : saveReport}
        onScanAgain={(report) => {
          setSelectedReport(null);
          setActiveScanner(report.category);
        }}
      />
    </div>
  );
}
