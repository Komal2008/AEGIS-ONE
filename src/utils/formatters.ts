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
    case 'LOW':
      return 'Low Risk';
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
    return { valid: false, error: 'Enter a URL to inspect.' };
  }
  if (trimmed.length > 2048) {
    return { valid: false, error: 'URL must be 2,048 characters or fewer.' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'URLs cannot contain spaces.' };
  }
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(trimmed)?.[1]?.toLowerCase();
  if (scheme && scheme !== 'http' && scheme !== 'https') {
    return { valid: false, error: 'Only HTTP and HTTPS URLs are accepted.' };
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    return { valid: false, error: 'Include the HTTP or HTTPS protocol (e.g., https://example.com).' };
  }
  try {
    const parsed = new URL(trimmed);
    if (
      !parsed.hostname ||
      parsed.origin === 'null' ||
      parsed.username ||
      parsed.password ||
      parsed.protocol !== 'http:' && parsed.protocol !== 'https:'
    ) {
      return { valid: false, error: 'Enter a valid HTTP or HTTPS URL without embedded credentials.' };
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
