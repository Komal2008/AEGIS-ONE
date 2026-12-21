import type { LucideIcon } from 'lucide-react';
import { ScanLine, ShieldCheck } from 'lucide-react';
import type { ThreatReport } from '@/src/types/security';

export type ScannerTone = 'orange' | 'amber' | 'teal';

interface ScannerIconVisualProps {
  Icon: LucideIcon;
  tone: ScannerTone;
}

const scannerToneClasses: Record<ScannerTone, string> = {
  orange: 'border-[#FF7100]/25 bg-[#FF7100]/[.1] text-[#FF9A4A]',
  amber: 'border-[#FFE65A]/25 bg-[#FFE65A]/[.08] text-[#FFE989]',
  teal: 'border-[#20A890]/25 bg-[#20A890]/[.08] text-[#73DFCA]',
};

export function DashboardShieldVisual({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 230"
      className={`dashboard-shield-visual ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="aegis-shield-metal" x1="88" x2="190" y1="30" y2="205" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E7FFF8" stopOpacity=".92" />
          <stop offset=".32" stopColor="#20A890" stopOpacity=".72" />
          <stop offset=".72" stopColor="var(--dashboard-shield-metal-dark)" />
          <stop offset="1" stopColor="var(--dashboard-shield-metal-dark)" />
        </linearGradient>
        <linearGradient id="aegis-shield-glass" x1="110" x2="184" y1="44" y2="194" gradientUnits="userSpaceOnUse">
          <stop stopColor="#20A890" stopOpacity=".32" />
          <stop offset=".52" stopColor="var(--dashboard-shield-glass-dark)" stopOpacity=".56" />
          <stop offset="1" stopColor="var(--dashboard-shield-glass-dark)" stopOpacity=".9" />
        </linearGradient>
        <radialGradient id="aegis-shield-light" cx="0" cy="0" r="1" gradientTransform="matrix(0 100 -110 0 140 106)" gradientUnits="userSpaceOnUse">
          <stop stopColor="#20A890" stopOpacity=".22" />
          <stop offset=".7" stopColor="#FF7100" stopOpacity=".05" />
          <stop offset="1" stopColor="#FF7100" stopOpacity="0" />
        </radialGradient>
        <filter id="aegis-shield-soft-shadow" x="48" y="12" width="184" height="210" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>

      <ellipse cx="140" cy="112" rx="120" ry="92" fill="url(#aegis-shield-light)" />
      <ellipse className="aegis-shield-ring aegis-shield-ring--outer" cx="140" cy="112" rx="118" ry="75" stroke="#20A890" strokeOpacity=".27" />
      <ellipse className="aegis-shield-ring aegis-shield-ring--inner" cx="140" cy="112" rx="100" ry="60" stroke="#FFE65A" strokeOpacity=".18" strokeDasharray="2 8" />
      <path d="M37 99c18-35 55-55 104-55 39 0 69 11 91 34" stroke="#20A890" strokeOpacity=".24" />
      <path d="M49 148c22 24 53 36 92 36 37 0 69-12 94-37" stroke="#FF7100" strokeOpacity=".23" />
      <path
        d="m140 27 66 25v54c0 49-25 86-66 113-41-27-66-64-66-113V52l66-25Z"
        transform="translate(7 9)"
        fill="#020914"
        fillOpacity=".72"
        filter="url(#aegis-shield-soft-shadow)"
      />
      <path
        d="m140 27 66 25v54c0 49-25 86-66 113-41-27-66-64-66-113V52l66-25Z"
        fill="url(#aegis-shield-metal)"
        stroke="#C9FFF1"
        strokeOpacity=".78"
        strokeWidth="1.5"
      />
      <path
        d="m140 43 50 19v44c0 38-18 68-50 91-32-23-50-53-50-91V62l50-19Z"
        fill="url(#aegis-shield-glass)"
        stroke="#7BE3CF"
        strokeOpacity=".5"
      />
      <path d="M105 67v40c0 30 12 53 35 73" stroke="#E4FFF9" strokeOpacity=".22" strokeWidth="2" />
      <path d="m116 111 18 18 32-37" stroke="#FFE65A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="7" />
      <path d="m116 111 18 18 32-37" stroke="#FFF6C5" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      <path d="M127 188h26" stroke="#20A890" strokeLinecap="round" strokeOpacity=".7" strokeWidth="2" />
      <circle className="aegis-shield-particle aegis-shield-particle--one" cx="40" cy="108" r="3" fill="#FFE65A" />
      <circle className="aegis-shield-particle aegis-shield-particle--two" cx="238" cy="101" r="2.5" fill="#20A890" />
      <circle className="aegis-shield-particle aegis-shield-particle--three" cx="222" cy="166" r="2" fill="#FF7100" />
    </svg>
  );
}

function getDailyScanCounts(reports: ThreatReport[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const nextDate = new Date(date);
    nextDate.setDate(date.getDate() + 1);
    return {
      label: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date),
      count: reports.filter((report) => {
        const timestamp = new Date(report.timestamp).getTime();
        return timestamp >= date.getTime() && timestamp < nextDate.getTime();
      }).length,
    };
  });
}

export function ScannerIconVisual({ Icon, tone }: ScannerIconVisualProps) {
  return (
    <span className={`dashboard-tool-visual dashboard-tool-visual--${tone} group/tool relative flex size-[80px] shrink-0 items-center justify-center`} aria-hidden="true">
      <span className="dashboard-tool-visual__backdrop absolute inset-2 rounded-[18px] border" />
      <span className={`dashboard-tool-visual__face relative flex size-16 items-center justify-center rounded-[16px] border shadow-[0_12px_24px_rgba(0,0,0,.2)] ${scannerToneClasses[tone]}`}>
        <Icon className="dashboard-tool-visual__icon size-8 transition-transform duration-300 group-hover/tool:scale-105" strokeWidth={1.7} />
        {tone === 'amber' && <ScanLine className="dashboard-tool-visual__scanner absolute -right-2 -top-2 size-4" aria-hidden="true" />}
      </span>
      {tone !== 'amber' && (
        <span className="dashboard-tool-visual__badge absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-lg border bg-[#0A1A2C] shadow-lg">
          {tone === 'orange'
            ? <ShieldCheck className="size-3.5" />
            : <span className="dashboard-tool-visual__wave" />}
        </span>
      )}
      <span className="dashboard-tool-visual__glint pointer-events-none absolute inset-0 rounded-2xl" />
    </span>
  );
}

export function ScanActivityChart({ reports }: { reports: ThreatReport[] }) {
  const data = getDailyScanCounts(reports);
  const recentCount = data.reduce((sum, day) => sum + day.count, 0);
  const max = Math.max(1, ...data.map(({ count }) => count));

  return (
    <aside className="min-w-0 border-t border-white/10 pt-4 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
      <div className="flex items-center justify-between gap-3">
        <p className="font-heading text-[11px] font-semibold tracking-[.1em] text-white/65">
          ACTIVITY · LAST 7 DAYS
        </p>
        <span className="font-heading text-xs font-semibold tabular-nums text-[#FFE989]">
          {recentCount} {recentCount === 1 ? 'scan' : 'scans'}
        </span>
      </div>
      {recentCount === 0 ? (
        <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
          {reports.length === 0
            ? 'Your scan activity will appear here.'
            : 'No scans recorded in the last 7 days.'}
        </p>
      ) : (
        <svg
          className="dashboard-activity-chart mt-3 h-[90px] w-full max-w-[390px]"
          viewBox="0 0 360 112"
          role="img"
          aria-label={`Daily scans during the last 7 days: ${data.map(({ label, count }) => `${label} ${count}`).join(', ')}`}
        >
          {[26, 50, 74].map((y) => (
            <line key={y} x1="20" x2="340" y1={y} y2={y} stroke="var(--dashboard-graph-copy)" strokeOpacity=".14" />
          ))}
          {data.map(({ label, count }, index) => {
            const x = 20 + index * 46;
            const barHeight = count === 0 ? 2 : Math.max(5, (count / max) * 46);
            return (
              <g key={label}>
                <rect
                  x={x + 8}
                  y={74 - barHeight}
                  width="16"
                  height={barHeight}
                  rx="4"
                  className={count === 0 ? 'dashboard-activity-chart__empty-bar' : undefined}
                  fill={count > 0 ? '#FF7100' : '#FFFFFF'}
                  fillOpacity={count > 0 ? '.92' : '.16'}
                >
                  <title>{`${label}: ${count} scans`}</title>
                </rect>
                <text x={x + 16} y="100" fill="var(--dashboard-graph-muted)" fontSize="10" textAnchor="middle">
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </aside>
  );
}

