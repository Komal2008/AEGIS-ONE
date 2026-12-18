import type { ThreatReport } from '@/src/types/security';
import type { MessageDemoResult } from '@/src/services/messageDemoAnalysisService';
import type { UrlDemoResult } from '@/src/services/urlDemoAnalysisService';

function createReportId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `demo-${crypto.randomUUID()}`
    : `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function preview(input: string): string {
  const clean = input.trim().replace(/\s+/g, ' ');
  return clean.length > 90 ? `${clean.slice(0, 87)}...` : clean;
}

export function messageResultToThreatReport(
  input: string,
  result: MessageDemoResult,
): ThreatReport {
  return {
    id: createReportId(),
    category: 'message',
    inputPreview: preview(input),
    rawInput: input,
    riskLevel: result.risk === 'High' ? 'HIGH' : 'UNKNOWN',
    riskScore: null,
    summary:
      result.risk === 'High'
        ? 'Illustrative high-risk message sample; sender identity was not verified.'
        : 'Illustrative low-risk sample classification; sender identity was not verified.',
    explanation: result.explanation,
    suspiciousPhrases: [],
    detectedIndicators: result.indicators.map((indicator) => ({
      label: indicator.label,
      severity: indicator.severity === 'context' ? 'low' : indicator.severity,
      detail: indicator.detail,
    })),
    recommendedActions: result.recommendedActions,
    timestamp: new Date().toISOString(),
    mode: 'demo',
    isDemoRecord: true,
  };
}

export function urlResultToThreatReport(result: UrlDemoResult): ThreatReport {
  const hostnameParts = result.hostname.toLowerCase().split('.').filter(Boolean);
  const tld = hostnameParts.length > 1 ? `.${hostnameParts[hostnameParts.length - 1]}` : '';

  return {
    id: createReportId(),
    category: 'url',
    inputPreview: preview(result.url),
    rawInput: result.url,
    riskLevel: 'UNKNOWN',
    riskScore: null,
    summary: 'Illustrative URL structure report; external reputation was not checked.',
    explanation: result.explanation,
    suspiciousPhrases: [],
    detectedIndicators: result.observations.map((observation) => ({
      label: `Structural observation: ${observation.label}`,
      severity: 'low',
      detail: observation.detail,
    })),
    recommendedActions: result.precautions,
    urlDetails: {
      normalizedUrl: result.url,
      protocol: result.protocol.toLowerCase(),
      hostname: result.hostname,
      tld,
      hasIpAddress: /^(?:\d{1,3}\.){3}\d{1,3}$/.test(result.hostname),
      hasPunycode: hostnameParts.some((part) => part.startsWith('xn--')),
      subdomainDepth: Math.max(0, hostnameParts.length - 2),
      verificationStatus: 'unverified',
    },
    timestamp: new Date().toISOString(),
    mode: 'demo',
    isDemoRecord: true,
  };
}
