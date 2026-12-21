import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  CircleHelp,
  LoaderCircle,
  Search,
} from 'lucide-react';
import { RiskBadge } from '@/src/components/ui/RiskBadge';
import {
  getSecurityVault,
  type SecurityVaultReport,
} from '@/src/services/authService';
import { findThreatCorrelations } from '@/src/services/threatCorrelation';
import type { ScanCategory, ThreatReport } from '@/src/types/security';
import { formatCategoryLabel, formatTimestamp } from '@/src/utils/formatters';

type ScanTypeFilter = 'ALL' | SecurityVaultReport['scanType'];
type RiskFilter = 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW';

const categoryByScanType: Record<SecurityVaultReport['scanType'], ScanCategory> = {
  MESSAGE: 'message',
  URL: 'url',
  CALL: 'call',
};

const severityByFinding: Record<
  SecurityVaultReport['findings'][number]['severity'],
  'low' | 'medium' | 'high'
> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

function toThreatReport(report: SecurityVaultReport): ThreatReport {
  const explanation = report.explanation ?? 'No explanation was stored with this report.';

  return {
    id: report.id,
    reportId: report.id,
    category: categoryByScanType[report.scanType],
    inputPreview: 'Submitted content was not retained',
    rawInput: '',
    riskLevel: report.riskLevel,
    riskScore: null,
    summary: explanation,
    explanation,
    suspiciousPhrases: [],
    detectedIndicators: report.findings.map((finding) => ({
      label: finding.indicator,
      severity: severityByFinding[finding.severity],
      detail: finding.evidence,
      ...(finding.source ? { source: finding.source } : {}),
    })),
    recommendedActions: report.recommendations,
    timestamp: report.createdAt,
    mode: 'live',
    status: report.status === 'PROCESSING' ? undefined : report.status,
  };
}

function getSearchableReportText(report: SecurityVaultReport): string {
  return [
    report.scanType,
    report.riskLevel,
    report.status,
    report.explanation ?? '',
    ...report.findings.flatMap((finding) => [
      finding.indicator,
      finding.evidence,
      finding.source ?? '',
    ]),
    ...report.recommendations,
    ...report.threatIndicators.flatMap((indicator) => [
      indicator.type,
      indicator.value,
      indicator.evidence ?? '',
    ]),
  ].join(' ').toLowerCase();
}

function getCorrelationLabel(type: string): string {
  switch (type) {
    case 'domain':
      return 'Domain';
    case 'email':
      return 'Email address';
    case 'phone':
      return 'Phone number';
    default:
      return 'Indicator label';
  }
}

export function SecurityVault({
  refreshKey,
  onViewReport,
  onRelatedReportCountChange,
  onGraphDataChange,
}: {
  refreshKey: number;
  onViewReport: (report: ThreatReport) => void;
  onRelatedReportCountChange?: (count: number) => void;
  onGraphDataChange?: (
    reports: SecurityVaultReport[] | null,
    error: string | null,
  ) => void;
}) {
  const [reports, setReports] = useState<SecurityVaultReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [search, setSearch] = useState('');
  const [scanTypeFilter, setScanTypeFilter] = useState<ScanTypeFilter>('ALL');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('ALL');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    onGraphDataChange?.(null, null);
    getSecurityVault().then(
      (vault) => {
        if (!active) return;
        setReports(vault.reports);
        onGraphDataChange?.(vault.reports, null);
      },
      (loadError: unknown) => {
        if (!active) return;
        const message =
          loadError instanceof Error
            ? loadError.message
            : 'Your security vault could not be loaded.';
        setError(message);
        onGraphDataChange?.(null, message);
      },
    ).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [onGraphDataChange, refreshKey, retryKey]);

  const correlations = useMemo(() => findThreatCorrelations(reports), [reports]);
  const relatedReportCount = useMemo(
    () => new Set(correlations.flatMap((correlation) =>
      correlation.sources.map((source) => source.reportId),
    )).size,
    [correlations],
  );
  const reportsById = useMemo(
    () => new Map(reports.map((report) => [report.id, report])),
    [reports],
  );

  useEffect(() => {
    onRelatedReportCountChange?.(relatedReportCount);
  }, [onRelatedReportCountChange, relatedReportCount]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return reports.filter((report) => {
      if (scanTypeFilter !== 'ALL' && report.scanType !== scanTypeFilter) return false;
      if (riskFilter !== 'ALL' && report.riskLevel !== riskFilter) return false;
      return !query || getSearchableReportText(report).includes(query);
    });
  }, [reports, riskFilter, scanTypeFilter, search]);

  const openReport = (id: string) => {
    const report = reportsById.get(id);
    if (report) onViewReport(toThreatReport(report));
  };

  return (
    <div className="mt-5 space-y-6">
      <div className="rounded-xl border border-white/10 bg-[#071425]/45 p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_auto_auto] lg:items-end">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-white/65">
              Search reports and findings
            </span>
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Type, indicator, or report detail"
                className="h-10 w-full rounded-lg border border-white/10 bg-[#0C1C30] pl-9 pr-3 text-sm text-white placeholder:text-white/35 outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-white/65">Scan type</span>
            <select
              value={scanTypeFilter}
              onChange={(event) => setScanTypeFilter(event.target.value as ScanTypeFilter)}
              className="h-10 w-full min-w-40 rounded-lg border border-white/10 bg-[#0C1C30] px-3 text-sm text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
            >
              <option value="ALL">All scan types</option>
              <option value="MESSAGE">Message scans</option>
              <option value="URL">URL scans</option>
              <option value="CALL">Call scans</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-white/65">Risk level</span>
            <select
              value={riskFilter}
              onChange={(event) => setRiskFilter(event.target.value as RiskFilter)}
              className="h-10 w-full min-w-36 rounded-lg border border-white/10 bg-[#0C1C30] px-3 text-sm text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
            >
              <option value="ALL">All risk levels</option>
              <option value="HIGH">High risk</option>
              <option value="MEDIUM">Medium risk</option>
              <option value="LOW">Low risk</option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-white/45" aria-live="polite">
          {loading
            ? 'Loading account reports…'
            : `${filteredReports.length} of ${reports.length} reports`}
        </p>
      </div>

      {loading ? (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#071425]/35 p-6 text-sm text-white/65">
          <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
          Loading your saved security reports…
        </div>
      ) : error ? (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-[#D92D20]/25 bg-[#25151B]/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm leading-6 text-[#FFD4D0]">
            <AlertCircle className="mt-1 size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
          <button
            type="button"
            onClick={() => setRetryKey((current) => current + 1)}
            className="min-h-10 shrink-0 rounded-lg border border-white/15 px-4 text-sm font-semibold text-white/85 transition-colors hover:bg-white/[.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {reports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-[#071425]/25 px-5 py-9 text-center">
              <Archive className="mx-auto size-7 text-white/35" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-base font-semibold text-white/85">
                Your Security Vault is empty
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-white/55">
                Reports from authenticated scans will appear here. Guest and demo scans are never added to your account.
              </p>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#071425]/25 px-5 py-8 text-center">
              <CircleHelp className="mx-auto size-6 text-white/40" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-white/75">No reports match these filters</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setScanTypeFilter('ALL');
                  setRiskFilter('ALL');
                }}
                className="mt-2 text-xs font-semibold text-[#FF9A4A] hover:text-[#FFC27C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredReports.map((report) => (
                <article
                  key={report.id}
                  className="min-w-0 rounded-xl border border-white/[.1] bg-[#071425]/45 p-4 transition-colors hover:border-white/20 sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-white/85">
                      {formatCategoryLabel(categoryByScanType[report.scanType])}
                    </span>
                    <RiskBadge level={report.riskLevel} />
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/60">
                      {report.status.charAt(0) + report.status.slice(1).toLowerCase()}
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-white/75">
                    {report.explanation ?? 'No explanation was stored with this report.'}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-white/45">{formatTimestamp(report.createdAt)}</span>
                    <button
                      type="button"
                      onClick={() => openReport(report.id)}
                      className="min-h-9 rounded-lg border border-white/10 px-3 text-xs font-semibold text-[#FF9A4A] transition-colors hover:bg-white/[.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                    >
                      Inspect report
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <section aria-labelledby="threat-correlations-heading" className="rounded-xl border border-white/10 bg-[#071425]/35 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-heading text-[10px] font-semibold tracking-[.12em] text-[#20A890]">
                  EVIDENCE-BASED LINKS
                </p>
                <h3 id="threat-correlations-heading" className="mt-1 font-heading text-lg font-semibold text-white/90">
                  Threat Correlation
                </h3>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-white/55">
                  Exact domain, email, or phone matches are confirmed as repeated strings. Repeated finding labels are shown only as possible similarities.
                </p>
              </div>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-white/65">
                {correlations.length} {correlations.length === 1 ? 'relationship' : 'relationships'}
              </span>
            </div>

            {correlations.length === 0 ? (
              <div className="mt-4 flex items-start gap-2 border-t border-white/[.08] pt-4 text-sm leading-6 text-white/55">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-[#20A890]" aria-hidden="true" />
                No repeated indicators were found in the reports currently available to this account.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {correlations.map((correlation) => (
                  <article key={correlation.id} className="rounded-lg border border-white/[.09] bg-[#0C1C30]/70 p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        correlation.certainty === 'confirmed'
                          ? 'border-[#20A890]/25 bg-[#20A890]/[.07] text-[#8BE4D1]'
                          : 'border-[#FFE65A]/20 bg-[#FFE65A]/[.05] text-[#FFE989]'
                      }`}>
                        {correlation.certainty === 'confirmed' ? 'Confirmed match' : 'Possible similarity'}
                      </span>
                      <span className="text-xs font-medium text-white/60">
                        {getCorrelationLabel(correlation.indicatorType)}
                      </span>
                    </div>
                    <p className="mt-2 break-all font-mono text-sm font-semibold text-white/90">
                      {correlation.indicator}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-white/55">{correlation.explanation}</p>
                    <ul className="mt-3 divide-y divide-white/[.07] border-t border-white/[.08]">
                      {correlation.sources.map((source) => (
                        <li key={`${correlation.id}-${source.reportId}`} className="py-3 first:pt-3 last:pb-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white/75">
                              {formatCategoryLabel(categoryByScanType[source.scanType])}
                              {' · '}
                              {formatTimestamp(source.createdAt)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openReport(source.reportId)}
                              className="text-xs font-semibold text-[#FF9A4A] hover:text-[#FFC27C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                            >
                              Open source report
                            </button>
                          </div>
                          {source.evidence.map((evidence, index) => (
                            <p
                              key={`${source.reportId}-${index}`}
                              className="mt-1 break-words border-l-2 border-[#20A890]/35 pl-2 text-xs leading-5 text-white/55"
                            >
                              {evidence}
                            </p>
                          ))}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
