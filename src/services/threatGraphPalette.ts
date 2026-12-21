import type { SecurityVaultReport } from './authService';
import type { GraphRelationshipFilter } from './threatGraph';

export const riskColors: Record<SecurityVaultReport['riskLevel'], string> = {
  HIGH: '#FF7100',
  MEDIUM: '#FFC45B',
  LOW: '#20A890',
  UNKNOWN: '#8C9AAF',
};

export const relationshipColors: Record<GraphRelationshipFilter, string> = {
  ALL: '#20A890',
  domain: '#20A890',
  email: '#FFE65A',
  phone: '#65D8FF',
  indicator: '#FF9A4A',
};
