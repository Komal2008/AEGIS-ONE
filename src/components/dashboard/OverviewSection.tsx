import {
  Activity,
  ArrowRight,
  Link2,
  MailWarning,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RiskBadge } from '@/src/components/ui/RiskBadge';
import type { DashboardSection, ThreatReport } from '@/src/types/security';
import { formatCategoryLabel, formatTimestamp } from '@/src/utils/formatters';

interface OverviewSectionProps {
  stats: {
    totalScans: number;
    threatsDetected: number;
    safeScans: number;
    unverifiedScans: number;
    userOnlyCount: number;
    includesDemoSamples: boolean;
  };
  recentActivity: ThreatReport[];
  onNavigate: (section: DashboardSection) => void;
  onViewReport: (report: ThreatReport) => void;
}

export function OverviewSection({
  stats,
  recentActivity,
  onNavigate,
  onViewReport,
}: OverviewSectionProps) {
  const statCards = [
    {
      label: 'Total Scans',
      value: stats.totalScans,
      description: stats.includesDemoSamples
        ? `${stats.userOnlyCount} user · ${stats.totalScans - stats.userOnlyCount} demo sample`
        : 'Recorded security analyses',
      Icon: Activity,
      accentBg: 'bg-[#FFE65A]/45 text-[#142D4E]',
    },
    {
      label: 'Threats Detected',
      value: stats.threatsDetected,
      description: 'Medium & high-risk findings',
      Icon: ShieldAlert,
      accentBg: 'bg-[#FF7100]/12 text-[#FF7100]',
    },
    {
      label: 'Safe Scans',
      value: stats.safeScans,
      description: 'Verified clean results',
      Icon: ShieldCheck,
      accentBg: 'bg-[#20A890]/12 text-[#20A890]',
    },
  ];

  const quickActions: {
    id: DashboardSection;
    title: string;
    description: string;
    cta: string;
    Icon: typeof MailWarning;
    iconBg: string;
  }[] = [
    {
      id: 'message-scanner',
      title: 'Scan a Message',
      description:
        'Paste suspicious SMS texts, emails, or chat messages to uncover urgency traps and phishing links.',
      cta: 'Open Message Scanner',
      Icon: MailWarning,
      iconBg: 'bg-[#FFE65A]/55 text-[#142D4E]',
    },
    {
      id: 'url-scanner',
      title: 'Check a URL',
      description:
        'Inspect unfamiliar links for lookalike domains, unencrypted transport, and structural deception.',
      cta: 'Open URL Scanner',
      Icon: Link2,
      iconBg: 'bg-[#FF7100]/12 text-[#FF7100]',
    },
    {
      id: 'call-analyzer',
      title: 'Analyze a Call',
      description:
        'Evaluate pasted phone call transcripts for OTP harvesting, impersonation, and coercive tactics.',
      cta: 'Open Call Analyzer',
      Icon: PhoneCall,
      iconBg: 'bg-[#20A890]/12 text-[#20A890]',
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 animate-aegis-enter">
      {/* Yellow-Orange Hero Section with Subtle Organic Shapes */}
      <section className="relative overflow-hidden rounded-2xl border border-[#F0D86B] bg-gradient-to-br from-[#FFE65A] via-[#FFF099] to-[#FFD8A8] p-6 sm:p-9">
        {/* Subtle organic floating decorative shapes */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 280"
          className="pointer-events-none absolute -right-12 -top-10 h-72 w-96 opacity-60 animate-aegis-float"
        >
          <path
            d="M278 24C344 41 398 102 388 164C378 226 304 274 228 262C152 250 116 176 134 114C152 52 212 7 278 24Z"
            fill="#FF7100"
            fillOpacity="0.18"
          />
          <path
            d="M170 55C225 65 268 110 258 164C248 218 188 248 134 236C80 224 44 176 58 124C72 72 115 45 170 55Z"
            fill="#F5B9A4"
            fillOpacity="0.55"
          />
        </svg>

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#142D4E]/80">
              AEGIS ONE · One Platform. Every Digital Threat.
            </p>
            <h2
              className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight text-[#142D4E] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Your Digital Security, Simplified.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#263449] sm:text-base">
              Detect threats, understand risks and stay protected with intelligent security
              analysis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              type="button"
              onClick={() => onNavigate('message-scanner')}
              className="h-11 rounded-xl bg-[#FF7100] px-5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#E56500] active:translate-y-px cursor-pointer"
            >
              <span>Scan a Message</span>
              <ArrowRight className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigate('history')}
              className="h-11 rounded-xl border-[#142D4E]/20 bg-white/85 px-4 text-sm font-semibold text-[#142D4E] hover:bg-white cursor-pointer"
            >
              View Security History
            </Button>
          </div>
        </div>
      </section>

      {/* Statistics Cards */}
      <section aria-label="Security statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {statCards.map((stat, idx) => {
          const staggerClass =
            idx === 0
              ? 'animate-aegis-stagger-1'
              : idx === 1
                ? 'animate-aegis-stagger-2'
                : 'animate-aegis-stagger-3';
          return (
            <div
              key={stat.label}
              className={`rounded-2xl border border-[#E9E7DC] bg-white p-5 transition-transform duration-150 hover:-translate-y-0.5 ${staggerClass}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#718096]">{stat.label}</p>
                  <p className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#142D4E] tabular-nums">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${stat.accentBg}`}
                >
                  <stat.Icon className="size-5" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-3 text-xs text-[#718096]">{stat.description}</p>
            </div>
          );
        })}
      </section>

      {/* Quick Security Actions */}
      <section aria-labelledby="quick-actions-heading" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3
            id="quick-actions-heading"
            className="font-heading text-lg font-bold text-[#142D4E]"
          >
            Quick Security Actions
          </h3>
          <span className="text-xs text-[#718096]">Select a protection tool</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {quickActions.map((action) => (
            <div
              key={action.id}
              className="group flex flex-col justify-between rounded-2xl border border-[#E9E7DC] bg-white p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D9D5C5]"
            >
              <div>
                <div
                  className={`flex size-11 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105 ${action.iconBg}`}
                >
                  <action.Icon className="size-5" aria-hidden="true" />
                </div>
                <h4 className="mt-4 font-heading text-base font-bold text-[#142D4E]">
                  {action.title}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#718096]">
                  {action.description}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#E9E7DC]/70">
                <button
                  type="button"
                  onClick={() => onNavigate(action.id)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF7100] transition-colors hover:text-[#142D4E] cursor-pointer"
                >
                  <span>{action.cta}</span>
                  <ArrowRight
                    className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Security Activity */}
      <section aria-labelledby="recent-activity-heading" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h3
            id="recent-activity-heading"
            className="font-heading text-lg font-bold text-[#142D4E]"
          >
            Recent Security Activity
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-sm font-semibold text-[#FF7100] hover:text-[#142D4E] cursor-pointer"
          >
            View all records
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E9E7DC] bg-white">
          {recentActivity.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <p className="font-heading text-base font-semibold text-[#142D4E]">
                No recent scan activity
              </p>
              <p className="mt-1 max-w-md text-sm text-[#718096]">
                Run a message, URL, or call transcript analysis to populate your unified security
                timeline.
              </p>
              <Button
                type="button"
                onClick={() => onNavigate('message-scanner')}
                className="mt-4 rounded-xl bg-[#FF7100] text-white hover:bg-[#E56500] cursor-pointer"
              >
                Run First Scan
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-[#E9E7DC]">
              {recentActivity.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#FFFDF5] sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#718096]">
                      <span className="font-semibold text-[#142D4E]">
                        {formatCategoryLabel(item.category)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatTimestamp(item.timestamp)}</span>
                      {item.isDemoRecord && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Demo Sample</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-[#263449]">
                      {item.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                    <RiskBadge level={item.riskLevel} />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onViewReport(item)}
                      className="rounded-lg border-[#E9E7DC] bg-white text-xs font-semibold text-[#142D4E] hover:bg-[#FAF7EB] cursor-pointer"
                    >
                      View Report
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
