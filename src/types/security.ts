export type DashboardSection =
  | 'overview'
  | 'message-scanner'
  | 'url-scanner'
  | 'call-analyzer'
  | 'history'
  | 'settings';

export type ScanCategory = 'message' | 'url' | 'call';

export type RiskLevel = 'SAFE' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';

export type AnalysisMode = 'live' | 'demo';

export interface ThreatIndicator {
  label: string;
  severity: 'low' | 'medium' | 'high';
  detail: string;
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
  status: 'ok';
  geminiConfigured: boolean;
}
