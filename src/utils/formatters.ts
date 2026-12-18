import type { RiskLevel, ScanCategory, ThreatReport } from '@/src/types/security';

export function formatCategoryLabel(category: ScanCategory): string {
  switch (category) {
    case 'message':
      return 'Message & Email';
    case 'url':
      return 'URL & Link';
    case 'call':
      return 'Call Transcript';
  }
}

export function formatRiskLabel(level: RiskLevel): string {
  switch (level) {
    case 'SAFE':
      return 'Safe';
    case 'MEDIUM':
      return 'Medium Risk';
    case 'HIGH':
      return 'High Risk';
    case 'UNKNOWN':
      return 'Unverified';
  }
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function validateUrlInput(raw: string): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter a URL or domain to inspect.' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'URLs cannot contain spaces.' };
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(parsed.hostname);
      if (!isIpv4) {
        return { valid: false, error: 'Enter a valid domain name (e.g., https://example.com).' };
      }
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'Please enter a valid web address (e.g., https://example.com).' };
  }
}

export function formatReportForClipboard(report: ThreatReport): string {
  const lines: string[] = [
    `AEGIS ONE — Security Analysis Report`,
    `Scan Type: ${formatCategoryLabel(report.category)}`,
    `Risk Level: ${formatRiskLabel(report.riskLevel)}${report.riskScore !== null ? ` (Score: ${report.riskScore}/100)` : ''}`,
    `Mode: ${report.mode === 'live' ? 'Live AI Analysis' : 'Demo Mode (Simulated)'}`,
    `Timestamp: ${formatTimestamp(report.timestamp)}`,
    ``,
    `Summary: ${report.summary}`,
    `Explanation: ${report.explanation}`,
  ];

  if (report.detectedIndicators.length > 0) {
    lines.push('', 'Detected Indicators:');
    for (const ind of report.detectedIndicators) {
      lines.push(`- [${ind.severity.toUpperCase()}] ${ind.label}: ${ind.detail}`);
    }
  }

  if (report.recommendedActions.length > 0) {
    lines.push('', 'Recommended Safety Actions:');
    for (const act of report.recommendedActions) {
      lines.push(`- ${act}`);
    }
  }

  return lines.join('\n');
}
