import { DashboardPage } from '@/src/components/dashboard/DashboardPage';
import type { SavedThreatReport } from '@/src/types/dashboard';
import type { AnalysisMode, ScanCategory, ThreatReport } from '@/src/types/security';
import type { WorkspaceSummary } from '@/src/services/authService';

interface PersonalWorkspacePageProps {
  workspace: WorkspaceSummary;
  mode: AnalysisMode;
  onOpenAccountSettings: () => void;
  onSignOut: () => void;
  onAnalyze: (category: ScanCategory, input: string) => Promise<ThreatReport>;
  onAnalyzeCall: (input: string) => Promise<ThreatReport>;
  onSwitchToDemo: () => void;
  onAuthenticatedScanComplete: (report: ThreatReport) => void | Promise<void>;
}

const noSavedReports: SavedThreatReport[] = [];
const workspaceCategory: Record<WorkspaceSummary['recentScans'][number]['scanType'], ScanCategory> = {
  MESSAGE: 'message',
  URL: 'url',
  CALL: 'call',
};
const indicatorSeverity: Record<
  WorkspaceSummary['recentScans'][number]['findings'][number]['severity'],
  'low' | 'medium' | 'high'
> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

function mapWorkspaceReport(report: WorkspaceSummary['recentScans'][number]): ThreatReport {
  const category = workspaceCategory[report.scanType];
  const explanation = report.explanation ?? 'No explanation was stored with this report.';
  const status = report.status === 'PROCESSING' ? undefined : report.status;

  return {
    id: report.id,
    reportId: report.id,
    category,
    inputPreview: 'Input not retained',
    rawInput: '',
    riskLevel: report.riskLevel,
    riskScore: null,
    summary: report.explanation ?? `${category} analysis report`,
    explanation,
    suspiciousPhrases: [],
    detectedIndicators: report.findings.map((finding) => ({
      label: finding.indicator,
      severity: indicatorSeverity[finding.severity],
      detail: finding.evidence,
      ...(finding.source ? { source: finding.source } : {}),
    })),
    recommendedActions: report.recommendations,
    timestamp: report.createdAt,
    mode: 'live',
    status,
  };
}

export function PersonalWorkspacePage({
  workspace,
  mode,
  onOpenAccountSettings,
  onSignOut,
  onAnalyze,
  onAnalyzeCall,
  onSwitchToDemo,
  onAuthenticatedScanComplete,
}: PersonalWorkspacePageProps) {
  const scans = workspace.recentScans.map(mapWorkspaceReport);

  return (
    <DashboardPage
      email={workspace.user.email}
      scans={scans}
      savedReports={noSavedReports}
      mode={mode}
      storageError={null}
      account={workspace}
      onOpenAccountSettings={onOpenAccountSettings}
      onSignOut={onSignOut}
      onRecordScan={() => false}
      onSaveReport={() => false}
      onUpdateReportStatus={() => false}
      onDeleteReport={() => false}
      onAnalyze={onAnalyze}
      onAnalyzeCall={onAnalyzeCall}
      onSwitchToDemo={onSwitchToDemo}
      onAuthenticatedScanComplete={onAuthenticatedScanComplete}
    />
  );
}
