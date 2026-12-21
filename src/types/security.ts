export type DashboardSection =
  | 'overview'
  | 'message-scanner'
  | 'url-scanner'
  | 'call-analyzer'
  | 'history'
  | 'settings';

export type ScanCategory = 'message' | 'url' | 'call';

export type RiskLevel = 'SAFE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';

export type AnalysisMode = 'live' | 'demo';

export type SecurityScanType = 'MESSAGE' | 'URL' | 'CALL';
export type SecurityReportStatus = 'COMPLETED' | 'FAILED';
export type ScanPersistenceStatus = 'saved' | 'failed' | 'guest';

export interface SecurityApiFinding {
  indicator: string;
  evidence: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  source?: string;
}

export interface SecurityApiSourceStatus {
  ai: {
    source: 'Groq';
    status: 'available' | 'not_configured' | 'unavailable' | 'not_run';
  };
  threatIntelligence:
    | {
        source: 'URLhaus';
        status: 'match' | 'no_match' | 'unavailable' | 'not_configured' | 'not_run';
      }
    | {
        source: 'none';
        status: 'not_applicable';
      };
}

export interface SecurityApiReport {
  reportId: string;
  scanType: SecurityScanType;
  riskLevel: Exclude<RiskLevel, 'SAFE'>;
  status: SecurityReportStatus;
  explanation: string;
  findings: SecurityApiFinding[];
  recommendations: string[];
  confidence?: number;
  sourceStatus: SecurityApiSourceStatus;
  persistenceStatus?: ScanPersistenceStatus;
  createdAt: string;
  error?: string;
  code?: string;
  disclaimer?: string;
  threatIntelligence?: Record<string, unknown>;
  aiAnalysis?: Record<string, unknown>;
}

export interface ThreatIndicator {
  label: string;
  severity: 'low' | 'medium' | 'high';
  detail: string;
  source?: string;
}

export interface UrlDomainInfo {
  normalizedUrl: string;
  protocol: string;
  hostname: string;
  tld: string;
  hasIpAddress: boolean;
  hasPunycode: boolean;
  subdomainDepth: number;
  dnsResolved?: boolean;
  verificationStatus: 'verified' | 'suspicious' | 'unverified';
}

export interface ThreatReport {
  id: string;
  category: ScanCategory;
  inputPreview: string;
  rawInput: string;
  riskLevel: RiskLevel;
  riskScore: number | null;
  summary: string;
  explanation: string;
  suspiciousPhrases: string[];
  detectedIndicators: ThreatIndicator[];
  recommendedActions: string[];
  urlDetails?: UrlDomainInfo;
  timestamp: string;
  mode: AnalysisMode;
  isDemoRecord?: boolean;
  reportId?: string;
  status?: SecurityReportStatus;
  persistenceStatus?: ScanPersistenceStatus;
  error?: string;
  code?: string;
  confidence?: number;
  sourceStatus?: SecurityApiSourceStatus;
  disclaimer?: string;
  threatIntelligence?: Record<string, unknown>;
  aiAnalysis?: Record<string, unknown>;
}

export interface AppSettings {
  preferDemoMode: boolean;
  autoSaveHistory: boolean;
  includeSampleHistory: boolean;
  strictUrlVerification: boolean;
  analystName: string;
  organizationName: string;
}

export interface HealthStatus {
  backendAvailable: boolean;
}
