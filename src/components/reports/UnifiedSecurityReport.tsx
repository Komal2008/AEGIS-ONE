import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RiskBadge } from '@/src/components/ui/RiskBadge';
import type { RiskLevel, ThreatReport } from '@/src/types/security';
import {
  formatCategoryLabel,
  formatReportForClipboard,
  formatTimestamp,
} from '@/src/utils/formatters';
import { cn } from '@/lib/utils';

interface UnifiedSecurityReportProps {
  report: ThreatReport;
  onScanAgain: () => void;
  onSaveReport?: (report: ThreatReport) => void;
  scanAgainLabel?: string;
}

const REPORT_THEME: Record<
  RiskLevel,
  {
    wrapper: string;
    headerBg: string;
    iconBg: string;
    scoreColor: string;
    Icon: typeof CheckCircle2;
    headline: string;
  }
> = {
  SAFE: {
    wrapper: 'border-[#20A890]/35 bg-white',
    headerBg: 'bg-[#20A890]/[0.07] border-b border-[#20A890]/20',
    iconBg: 'bg-[#20A890]/15 text-[#126E5E]',
    scoreColor: 'text-[#126E5E]',
    Icon: CheckCircle2,
    headline: 'No Threat Indicators Detected',
  },
  LOW: {
    wrapper: 'border-[#20A890]/25 bg-white',
    headerBg: 'bg-[#20A890]/[0.035] border-b border-[#20A890]/15',
    iconBg: 'bg-[#20A890]/10 text-[#126E5E]',
    scoreColor: 'text-[#126E5E]',
    Icon: ShieldCheck,
    headline: 'Low Risk Indicators',
  },
  MEDIUM: {
    wrapper: 'border-[#D97706]/35 bg-white',
    headerBg: 'bg-[#FFE65A]/30 border-b border-[#D97706]/20',
    iconBg: 'bg-[#FFE65A] text-[#8A4B00]',
    scoreColor: 'text-[#8A4B00]',
    Icon: AlertTriangle,
    headline: 'Cautionary Signals Found',
  },
  HIGH: {
    wrapper: 'border-[#D92D20]/35 bg-white',
    headerBg: 'bg-[#D92D20]/[0.07] border-b border-[#D92D20]/20',
    iconBg: 'bg-[#D92D20]/15 text-[#B42318]',
    scoreColor: 'text-[#B42318]',
    Icon: ShieldAlert,
    headline: 'High-Risk Threat Detected',
  },
  UNKNOWN: {
    wrapper: 'border-[#64748B]/30 bg-white',
    headerBg: 'bg-[#F8FAFC] border-b border-[#E2E8F0]',
    iconBg: 'bg-[#64748B]/15 text-[#475569]',
    scoreColor: 'text-[#475569]',
    Icon: HelpCircle,
    headline: 'Verification Unavailable',
  },
};

function HighlightedText({
  text,
  phrases,
}: {
  text: string;
  phrases: string[];
}) {
  const validPhrases = phrases
    .map((p) => p.trim())
    .filter((p) => p.length >= 3)
    .sort((a, b) => b.length - a.length);

  if (validPhrases.length === 0) {
    return <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#263449]">{text}</p>;
  }

  const escaped = validPhrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  const nodes: ReactNode[] = parts.map((part, i) => {
    const isMatch = validPhrases.some((p) => p.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <mark
          key={i}
          className="rounded bg-[#FFE65A]/75 px-1 py-0.5 font-medium text-[#142D4E] underline decoration-[#FF7100] decoration-2 underline-offset-2"
        >
          {part}
        </mark>
      );
    }
    return <span key={i}>{part}</span>;
  });

  return <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#263449]">{nodes}</p>;
}

export function UnifiedSecurityReport({
  report,
  onScanAgain,
  onSaveReport,
  scanAgainLabel = 'Scan Again',
}: UnifiedSecurityReportProps) {
  const [copied, setCopied] = useState(false);
  const theme = REPORT_THEME[report.riskLevel];
  const HeaderIcon = theme.Icon;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatReportForClipboard(report));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article
      aria-label="Unified security report"
      className={cn(
        'overflow-hidden rounded-2xl border transition-all animate-aegis-enter',
        theme.wrapper
      )}
    >
      {/* Top Status Banner */}
      <div className={cn('p-5 sm:p-6', theme.headerBg)}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-xl',
                theme.iconBg
              )}
            >
              <HeaderIcon className="size-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#718096]">
                <span className="font-semibold text-[#142D4E]">
                  {formatCategoryLabel(report.category)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatTimestamp(report.timestamp)}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {report.mode === 'live' ? 'Live backend analysis' : 'Demo Mode (Simulated)'}
                </span>
                {report.status && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{report.status === 'COMPLETED' ? 'Completed' : 'Failed'}</span>
                  </>
                )}
              </div>
              <h3 className="mt-1 font-heading text-lg font-bold text-[#142D4E] sm:text-xl">
                {theme.headline}
              </h3>
              <p className="mt-1 text-sm text-[#263449]">{report.summary}</p>
              {report.reportId && (
                <p className="mt-2 break-all font-mono text-[10px] text-[#718096]">
                  Report ID: {report.reportId}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 self-start shrink-0">
            {report.riskScore !== null && (
              <div className="text-right pr-1">
                <p className="text-[11px] font-medium text-[#718096]">Risk Index</p>
                <p className={cn('font-heading text-xl font-bold tabular-nums', theme.scoreColor)}>
                  {report.riskScore}/100
                </p>
              </div>
            )}
            <RiskBadge level={report.riskLevel} size="md" />
          </div>
        </div>
      </div>

      {/* Report Body */}
      <div className="divide-y divide-[#E9E7DC] px-5 sm:px-6">
        {report.persistenceStatus === 'saved' && (
          <section role="status" className="py-3 text-sm text-[#126E5E]">
            This report was saved to your personal security history.
          </section>
        )}
        {report.persistenceStatus === 'failed' && (
          <section role="status" className="py-3 text-sm text-[#8A4B00]">
            The analysis is available, but this report could not be saved to your history.
          </section>
        )}
        {report.error && (
          <section role="alert" className="py-5">
            <p className="font-heading text-sm font-bold text-[#B42318]">
              Analysis could not be completed
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#263449]">{report.error}</p>
            {report.code && (
              <p className="mt-1 font-mono text-xs text-[#718096]">
                Error code: {report.code}
              </p>
            )}
          </section>
        )}

        {/* Explanation */}
        <section className="py-5">
          <h4 className="font-heading text-sm font-bold text-[#142D4E]">
            Threat Explanation
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-[#263449]">{report.explanation}</p>
        </section>

        {report.sourceStatus && (
          <section className="py-5">
            <h4 className="font-heading text-sm font-bold text-[#142D4E]">
              Analysis Sources
            </h4>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/70 p-3">
                <dt className="text-xs font-semibold text-[#142D4E]">
                  {report.sourceStatus.ai.source}
                </dt>
                <dd className="mt-1 text-xs capitalize text-[#718096]">
                  {report.sourceStatus.ai.status.replaceAll('_', ' ')}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/70 p-3">
                <dt className="text-xs font-semibold text-[#142D4E]">
                  {report.sourceStatus.threatIntelligence.source}
                </dt>
                <dd className="mt-1 text-xs capitalize text-[#718096]">
                  {report.sourceStatus.threatIntelligence.status.replaceAll('_', ' ')}
                </dd>
              </div>
              {report.threatIntelligence &&
                report.sourceStatus.threatIntelligence.source === 'URLhaus' &&
                typeof report.threatIntelligence.lookupStatus === 'string' && (
                  <div className="rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/70 p-3">
                    <dt className="text-xs font-semibold text-[#142D4E]">URLhaus lookup</dt>
                    <dd className="mt-1 text-xs capitalize text-[#718096]">
                      {report.threatIntelligence.lookupStatus.replaceAll('_', ' ')}
                    </dd>
                    {typeof report.threatIntelligence.threat === 'string' && (
                      <dd className="mt-1 text-xs text-[#718096]">
                        Threat: {report.threatIntelligence.threat}
                      </dd>
                    )}
                    {typeof report.threatIntelligence.entryId === 'string' && (
                      <dd className="mt-1 font-mono text-[10px] text-[#718096]">
                        Entry ID: {report.threatIntelligence.entryId}
                      </dd>
                    )}
                  </div>
                )}
              {report.aiAnalysis && typeof report.aiAnalysis.status === 'string' && (
                <div className="rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/70 p-3">
                  <dt className="text-xs font-semibold text-[#142D4E]">AI explanation</dt>
                  <dd className="mt-1 text-xs capitalize text-[#718096]">
                    {report.aiAnalysis.status.replaceAll('_', ' ')}
                  </dd>
                </div>
              )}
              {report.confidence !== undefined && (
                <div className="rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/70 p-3">
                  <dt className="text-xs font-semibold text-[#142D4E]">Analysis confidence</dt>
                  <dd className="mt-1 text-xs text-[#718096]">
                    {Math.round(report.confidence * 100)}%
                  </dd>
                </div>
              )}
            </dl>
            {report.category === 'url' &&
              report.sourceStatus.threatIntelligence.source === 'URLhaus' &&
              report.sourceStatus.threatIntelligence.status === 'no_match' && (
                <p className="mt-3 rounded-lg border border-[#D97706]/20 bg-[#FFE65A]/15 px-3 py-2 text-xs leading-relaxed text-[#75500C]">
                  URLhaus returned no match. This does not prove that the URL is safe.
                </p>
              )}
            {report.mode === 'live' && (
              <p className="mt-3 text-xs leading-relaxed text-[#718096]">
                AI-generated analysis is not independently verified threat intelligence.
              </p>
            )}
          </section>
        )}

        {report.disclaimer && (
          <section className="py-5">
            <h4 className="font-heading text-sm font-bold text-[#142D4E]">Disclaimer</h4>
            <p className="mt-2 text-xs leading-relaxed text-[#718096]">{report.disclaimer}</p>
          </section>
        )}

        {/* URL Domain Information when applicable */}
        {report.category === 'url' && report.urlDetails && (
          <section className="py-5">
            <div className="flex items-center gap-2">
              <Globe className="size-4 text-[#142D4E]" aria-hidden="true" />
              <h4 className="font-heading text-sm font-bold text-[#142D4E]">
                Domain & Verification Details
              </h4>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs text-[#718096]">Hostname</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium text-[#142D4E] break-all">
                  {report.urlDetails.hostname}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Protocol & TLD</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium text-[#142D4E]">
                  {report.urlDetails.protocol.toUpperCase()} · {report.urlDetails.tld || 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Verification Status</dt>
                <dd className="mt-0.5 text-xs font-semibold text-[#142D4E] capitalize">
                  {report.urlDetails.verificationStatus}
                  {typeof report.urlDetails.dnsResolved === 'boolean' &&
                    ` (${report.urlDetails.dnsResolved ? 'DNS resolved' : 'DNS unresolved'})`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Subdomain Depth</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium text-[#142D4E] tabular-nums">
                  {report.urlDetails.subdomainDepth} level(s)
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">IP Literal / Punycode</dt>
                <dd className="mt-0.5 text-xs font-medium text-[#142D4E]">
                  {report.urlDetails.hasIpAddress ? 'IP Host' : 'Domain Host'} ·{' '}
                  {report.urlDetails.hasPunycode ? 'Punycode Present' : 'Standard ASCII'}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {/* Highlighted Suspicious Phrases (for Message & Call transcripts) */}
        {report.category !== 'url' && report.suspiciousPhrases.length > 0 && (
          <section className="py-5">
            <h4 className="font-heading text-sm font-bold text-[#142D4E]">
              Highlighted Suspicious Phrases
            </h4>
            <p className="mt-1 text-xs text-[#718096]">
              Specific segments in your submission that triggered security indicators:
            </p>
            <div className="mt-3 rounded-xl border border-[#E9E7DC] bg-[#FFFDF5] p-4">
              <HighlightedText text={report.rawInput} phrases={report.suspiciousPhrases} />
            </div>
          </section>
        )}

        {/* Detected Indicators */}
        <section className="py-5">
          <h4 className="font-heading text-sm font-bold text-[#142D4E]">
            Detected Indicators ({report.detectedIndicators.length})
          </h4>
          {report.detectedIndicators.length === 0 ? (
            <p className="mt-2 text-sm text-[#718096]">
              No findings were returned. This result is not proof that the content is safe.
            </p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {report.detectedIndicators.map((indicator, idx) => (
                <li
                  key={`${indicator.label}-${idx}`}
                  className="rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold text-[#142D4E]">
                      {indicator.label}
                    </span>
                    <span
                      className={cn(
                        'text-[11px] font-semibold uppercase tracking-wide',
                        indicator.severity === 'high'
                          ? 'text-[#B42318]'
                          : indicator.severity === 'medium'
                            ? 'text-[#8A4B00]'
                            : 'text-[#126E5E]'
                      )}
                    >
                      {indicator.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#718096]">
                    {indicator.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recommended Safety Actions */}
        <section className="py-5">
          <h4 className="font-heading text-sm font-bold text-[#142D4E]">
            Recommended Safety Actions
          </h4>
          <ol className="mt-3 flex flex-col gap-2">
            {report.recommendedActions.map((action, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-[#263449]">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#142D4E] text-[11px] font-bold text-[#FFE65A] tabular-nums">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{action}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E7DC] bg-[#FFFDF5] px-5 py-4 sm:px-6">
        <p className="text-xs text-[#718096]">
          {report.mode === 'demo'
            ? 'Generated in Demo Mode using local pattern heuristics.'
            : 'Generated by the AEGIS ONE analysis service. Provider status is shown above.'}
        </p>
        <div className="flex items-center gap-2.5">
          {onSaveReport && (
            <Button
              type="button"
              variant="outline"
              onClick={() => onSaveReport(report)}
              className="h-9 rounded-xl border-[#20A890]/30 bg-white px-3.5 text-xs font-semibold text-[#126E5E] hover:bg-[#20A890]/[.07] cursor-pointer"
            >
              <BookmarkPlus className="size-3.5" />
              <span>Save Report</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={handleCopy}
            className="h-9 rounded-xl border-[#E9E7DC] bg-white px-3.5 text-xs font-semibold text-[#142D4E] hover:bg-[#FAF7EB] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="size-3.5 text-[#20A890]" />
                <span>Report Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                <span>Copy Report</span>
              </>
            )}
          </Button>
          <Button
            type="button"
            onClick={onScanAgain}
            className="h-9 rounded-xl bg-[#FF7100] px-4 text-xs font-semibold text-white hover:bg-[#E56500] cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            <span>{scanAgainLabel}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}
