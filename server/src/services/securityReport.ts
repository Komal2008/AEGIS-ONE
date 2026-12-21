import { randomUUID } from 'node:crypto';

export type SecurityScanType = 'MESSAGE' | 'URL' | 'CALL';
export type SecurityRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';
export type SecurityReportStatus = 'COMPLETED' | 'FAILED';
export type ScanPersistenceStatus = 'saved' | 'failed' | 'guest';

export interface SecurityFinding {
  indicator: string;
  evidence: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  source?: string;
}

export interface SecuritySourceStatus {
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

export interface SecurityReport {
  reportId: string;
  scanType: SecurityScanType;
  riskLevel: SecurityRiskLevel;
  status: SecurityReportStatus;
  explanation: string;
  findings: SecurityFinding[];
  recommendations: string[];
  confidence?: number;
  sourceStatus: SecuritySourceStatus;
  persistenceStatus?: ScanPersistenceStatus;
  createdAt: string;
}

export type SecurityReportDraft = Omit<SecurityReport, 'reportId' | 'createdAt'>;

export function createSecurityReport<T extends SecurityReportDraft>(
  draft: T,
): SecurityReport & T {
  return {
    reportId: randomUUID(),
    ...draft,
    createdAt: new Date().toISOString(),
  };
}
