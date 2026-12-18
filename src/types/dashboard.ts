import type { ThreatReport } from '@/src/types/security';

export type DashboardAnchor =
  | 'overview'
  | 'security-tools'
  | 'threat-intelligence'
  | 'defense-assistant'
  | 'vault';

export type SavedReportStatus = 'saved' | 'reviewed' | 'resolved';

export interface SavedThreatReport extends ThreatReport {
  vaultStatus: SavedReportStatus;
}
