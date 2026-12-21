import type { SecurityVaultReport } from './authService';

export type CorrelationCertainty = 'confirmed' | 'possible';
export type CorrelationIndicatorType = 'domain' | 'email' | 'phone' | 'indicator';

export interface ThreatCorrelationSource {
  reportId: string;
  scanType: SecurityVaultReport['scanType'];
  createdAt: string;
  evidence: string[];
}

export interface ThreatCorrelation {
  id: string;
  certainty: CorrelationCertainty;
  indicatorType: CorrelationIndicatorType;
  indicator: string;
  explanation: string;
  sources: ThreatCorrelationSource[];
}

interface IndicatorSource {
  type: string;
  value: string;
  evidence: string | null;
}

export interface ReportEvidenceIndicator {
  id: string;
  indicatorType: CorrelationIndicatorType;
  indicator: string;
  evidence: string[];
}

interface CorrelationGroup {
  certainty: CorrelationCertainty;
  indicatorType: CorrelationIndicatorType;
  indicator: string;
  reports: Map<string, ThreatCorrelationSource>;
}

const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const domainPattern =
  /\b(?:https?:\/\/)?(?:www\.)?[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)+(?::\d{1,5})?(?:\/[^\s"'<>]*)?/gi;
const phonePattern = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/g;

export function findThreatCorrelations(reports: SecurityVaultReport[]): ThreatCorrelation[] {
  const groups = new Map<string, CorrelationGroup>();

  for (const report of reports) {
    for (const indicator of getReportIndicators(report)) {
      for (const evidence of indicator.evidence) {
        addSource(groups, {
          report,
          type: indicator.indicatorType,
          value: indicator.indicator,
          evidence,
        });
      }
    }
  }

  return Array.from(groups.entries())
    .filter(([, group]) => group.reports.size > 1)
    .map(([id, group]) => ({
      id,
      certainty: group.certainty,
      indicatorType: group.indicatorType,
      indicator: group.indicator,
      explanation: getExplanation(group),
      sources: Array.from(group.reports.values()),
    }))
    .sort((left, right) => {
      if (left.certainty !== right.certainty) {
        return left.certainty === 'confirmed' ? -1 : 1;
      }
      return right.sources.length - left.sources.length ||
        left.indicator.localeCompare(right.indicator);
    });
}

export function getReportIndicators(
  report: SecurityVaultReport,
): ReportEvidenceIndicator[] {
  const indicatorSources: IndicatorSource[] = [
    ...report.threatIndicators.map((indicator) => ({
      type: indicator.type,
      value: indicator.value,
      evidence: indicator.evidence,
    })),
    ...report.findings.map((finding) => ({
      type: finding.source ?? finding.indicator,
      value: finding.indicator,
      evidence: finding.evidence,
    })),
  ];
  const indicators = new Map<string, ReportEvidenceIndicator>();
  const addIndicator = (
    type: CorrelationIndicatorType,
    value: string,
    evidence: string,
  ) => {
    const normalizedValue = normalizeIndicator(type, value);
    if (!normalizedValue) return;
    const id = `${type}:${normalizedValue}`;
    const existing = indicators.get(id);
    if (existing) {
      if (!existing.evidence.includes(evidence)) existing.evidence.push(evidence);
      return;
    }
    indicators.set(id, {
      id,
      indicatorType: type,
      indicator: value,
      evidence: [evidence],
    });
  };

  for (const source of indicatorSources) {
    const sourceTexts = [
      { text: source.value, evidence: `Indicator value: ${source.value}` },
      ...(source.evidence
        ? [{ text: source.evidence, evidence: `Stored evidence: ${source.evidence}` }]
        : []),
    ];

    for (const sourceText of sourceTexts) {
      const structuredMatches = [
        ...extractEmails(sourceText.text).map((value) => ({
          type: 'email' as const,
          value,
        })),
        ...extractDomains(sourceText.text).map((value) => ({
          type: 'domain' as const,
          value,
        })),
        ...extractPhones(
          sourceText.text,
          `${source.type} ${source.value} ${source.evidence ?? ''}`,
        ).map((value) => ({ type: 'phone' as const, value })),
      ];

      for (const match of structuredMatches) {
        addIndicator(match.type, match.value, sourceText.evidence);
      }
    }

    const valueContainsStructuredMatch =
      extractEmails(source.value).length > 0 ||
      extractDomains(source.value).length > 0 ||
      extractPhones(
        source.value,
        `${source.type} ${source.value} ${source.evidence ?? ''}`,
      ).length > 0;
    if (!valueContainsStructuredMatch && source.value.trim().length >= 4) {
      addIndicator(
        'indicator',
        source.value.trim().replace(/\s+/g, ' '),
        source.evidence ?? source.value,
      );
    }
  }

  return Array.from(indicators.values());
}

function addSource(
  groups: Map<string, CorrelationGroup>,
  input: {
    report: SecurityVaultReport;
    type: CorrelationIndicatorType;
    value: string;
    evidence: string;
  },
): void {
  const normalizedValue = normalizeIndicator(input.type, input.value);
  if (!normalizedValue) return;

  const id = `${input.type}:${normalizedValue}`;
  let group = groups.get(id);
  if (!group) {
    group = {
      certainty: input.type === 'indicator' ? 'possible' : 'confirmed',
      indicatorType: input.type,
      indicator: input.value,
      reports: new Map(),
    };
    groups.set(id, group);
  }

  const existing = group.reports.get(input.report.id);
  if (existing) {
    if (!existing.evidence.includes(input.evidence)) existing.evidence.push(input.evidence);
    return;
  }

  group.reports.set(input.report.id, {
    reportId: input.report.id,
    scanType: input.report.scanType,
    createdAt: input.report.createdAt,
    evidence: [input.evidence],
  });
}

function normalizeIndicator(type: CorrelationIndicatorType, value: string): string {
  const normalized = value.trim().toLowerCase();
  if (type === 'phone') return normalized.replace(/\D/g, '');
  if (type === 'domain') return normalized.replace(/\.$/, '');
  return normalized.replace(/\s+/g, ' ');
}

function extractEmails(value: string): string[] {
  return Array.from(new Set(value.match(emailPattern) ?? [])).map((email) =>
    email.toLowerCase(),
  );
}

function extractDomains(value: string): string[] {
  const withoutEmails = value.replace(emailPattern, ' ');
  const matches = withoutEmails.match(domainPattern) ?? [];
  const domains = new Set<string>();

  for (const match of matches) {
    const candidate = match.replace(/[),.;!?}\]]+$/, '');
    try {
      const parsed = new URL(candidate.startsWith('http') ? candidate : `https://${candidate}`);
      const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
      const labels = hostname.split('.');
      const topLevelDomain = labels[labels.length - 1] ?? '';
      if (labels.length < 2 || !/^[a-z]{2,63}$/.test(topLevelDomain)) continue;
      domains.add(hostname);
    } catch {
      continue;
    }
  }

  return Array.from(domains);
}

function extractPhones(value: string, context: string): string[] {
  if (!/(?:phone|telephone|mobile|caller(?:\s+id)?|contact number|tel)/i.test(context)) {
    return [];
  }

  const matches = value.match(phonePattern) ?? [];
  return Array.from(new Set(matches
    .map((match) => match.replace(/\D/g, ''))
    .filter((digits) => digits.length >= 7 && digits.length <= 15)));
}

function getExplanation(group: CorrelationGroup): string {
  const count = group.reports.size;
  if (group.indicatorType === 'domain') {
    return `The exact hostname appears in stored indicator values or evidence from ${count} reports. This confirms a shared string, not a shared owner or campaign.`;
  }
  if (group.indicatorType === 'email') {
    return `The exact email address appears in stored indicator values or evidence from ${count} reports. This confirms a repeated address string, not the identity behind it.`;
  }
  if (group.indicatorType === 'phone') {
    return `The same normalized phone number appears in stored indicator values or evidence from ${count} reports. This confirms a repeated number string, not who controls it.`;
  }
  return `The same indicator label appears in ${count} reports. This is a possible similarity only; the label does not prove a shared threat artifact.`;
}
