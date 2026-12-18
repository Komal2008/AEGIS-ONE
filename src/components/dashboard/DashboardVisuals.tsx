import { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ScanLine, ShieldCheck } from 'lucide-react';
import type { SavedThreatReport } from '@/src/types/dashboard';
import type { ThreatReport } from '@/src/types/security';

export type ScannerTone = 'orange' | 'amber' | 'teal';

interface ScannerIconVisualProps {
  Icon: LucideIcon;
  tone: ScannerTone;
}

interface RelationshipGroup {
  hostname: string;
  reports: SavedThreatReport[];
}

interface ThreatRelationshipGraphProps {
  reports: SavedThreatReport[];
  relationships: RelationshipGroup[];
}

const scannerToneClasses: Record<ScannerTone, string> = {
  orange: 'border-[#FF7100]/25 bg-[#FF7100]/[.1] text-[#FF9A4A]',
  amber: 'border-[#FFE65A]/25 bg-[#FFE65A]/[.08] text-[#FFE989]',
  teal: 'border-[#20A890]/25 bg-[#20A890]/[.08] text-[#73DFCA]',
};

const categoryLabels: Record<SavedThreatReport['category'], string> = {
  message: 'Message',
  url: 'URL',
  call: 'Call',
};

const categoryInitials: Record<SavedThreatReport['category'], string> = {
  message: 'M',
  url: 'U',
  call: 'C',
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

export function ThreatRelationshipGraph({
  reports,
  relationships,
}: ThreatRelationshipGraphProps) {
  const [activeNode, setActiveNode] = useState<string | null>(null);
  const visibleReports = reports.slice(0, 8);
  const positions = visibleReports.map((report, index) => ({
    report,
    x: 110 + (index % 4) * 230,
    y: index < 4 ? 58 : 176,
  }));
  const positionById = new Map(positions.map((position) => [position.report.id, position]));
  const edges = relationships.flatMap(({ hostname, reports: related }) =>
    related.slice(1).flatMap((report) => {
      const start = positionById.get(related[0].id);
      const end = positionById.get(report.id);
      return start && end
        ? [{
            start,
            end,
            hostname,
            id: `${related[0].id}-${report.id}`,
            incidentIds: [related[0].id, report.id],
          }]
        : [];
    }),
  );

  if (reports.length === 0) {
    return (
      <div className="dashboard-graph-empty relative flex min-h-[170px] flex-col justify-center overflow-hidden border-l border-white/10 pl-5 sm:pl-7">
        <svg className="dashboard-empty-network pointer-events-none absolute right-0 top-1/2 h-36 w-44 -translate-y-1/2 opacity-70" viewBox="0 0 176 144" fill="none" aria-hidden="true">
          <path d="m25 38 51 24 61-28M25 38l22 70 71 3 19-77M76 62l23 49m-29-49-23 46m52 3 39-77" stroke="#20A890" strokeOpacity=".38" strokeWidth="1.2" />
          <circle className="dashboard-empty-network__node" cx="25" cy="38" r="5" fill="#0C1C30" stroke="#FF7100" strokeWidth="1.5" />
          <circle className="dashboard-empty-network__node" cx="76" cy="62" r="5" fill="#0C1C30" stroke="#20A890" strokeWidth="1.5" />
          <circle className="dashboard-empty-network__node" cx="137" cy="34" r="5" fill="#0C1C30" stroke="#FFE65A" strokeWidth="1.5" />
          <circle className="dashboard-empty-network__node" cx="47" cy="108" r="5" fill="#0C1C30" stroke="#20A890" strokeWidth="1.5" />
          <circle className="dashboard-empty-network__node" cx="118" cy="111" r="5" fill="#0C1C30" stroke="#FF7100" strokeWidth="1.5" />
        </svg>
        <div className="relative z-10 max-w-[calc(100%-5rem)]">
          <p className="text-sm font-semibold text-white/90">No incidents to map yet</p>
          <p className="mt-2 max-w-lg text-sm leading-6 text-white/65">
            Save scan reports to add incident nodes. An edge appears only when saved URL reports contain the same exact hostname; similar wording alone is not treated as evidence.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-relationship-graph min-w-0 border-l border-white/10 pl-5 sm:pl-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-heading text-[11px] font-semibold tracking-[.1em] text-white/65">
          INCIDENT RELATIONSHIPS
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/65">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#FF7100]" aria-hidden="true" />
            Message
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#FFE65A]" aria-hidden="true" />
            URL
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#20A890]" aria-hidden="true" />
            Call
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-px w-4 bg-[#20A890]" aria-hidden="true" />
            Exact host
          </span>
        </div>
      </div>

      <svg
        className="hidden h-[230px] w-full xl:block"
        viewBox="0 0 920 236"
        role="img"
        aria-label={`${visibleReports.length} saved incident nodes and ${edges.length} exact hostname relationships`}
      >
        {edges.map(({ start, end, hostname, id, incidentIds }) => {
          const dx = end.x - start.x;
          const dy = end.y - start.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const offset = 21;
          return (
            <line
              key={id}
              x1={start.x + (dx / distance) * offset}
              y1={start.y + (dy / distance) * offset}
              x2={end.x - (dx / distance) * offset}
              y2={end.y - (dy / distance) * offset}
              className="dashboard-relationship-edge"
              stroke="#20A890"
              strokeOpacity={activeNode ? (incidentIds.includes(activeNode) ? '.95' : '.09') : '.5'}
              strokeWidth={activeNode && incidentIds.includes(activeNode) ? '2' : '1.2'}
            >
              <title>{`Exact hostname string match: ${hostname}. This does not establish common attribution.`}</title>
            </line>
          );
        })}
        {edges.map(({ start, end, id, incidentIds }) => (
          <circle
            key={`${id}-particle`}
            className="dashboard-relationship-particle"
            cx={(start.x + end.x) / 2}
            cy={(start.y + end.y) / 2}
            r="2"
            fill="#A6F0DF"
            opacity={activeNode && !incidentIds.includes(activeNode) ? '.08' : '.72'}
          />
        ))}
        {positions.map(({ report, x, y }) => (
          <g
            key={report.id}
            className={`dashboard-relationship-node ${activeNode === report.id ? 'is-active' : ''}`}
            tabIndex={0}
            role="group"
            aria-label={`${categoryLabels[report.category]} incident: ${report.inputPreview}`}
            onMouseEnter={() => setActiveNode(report.id)}
            onMouseLeave={() => setActiveNode(null)}
            onFocus={() => setActiveNode(report.id)}
            onBlur={() => setActiveNode(null)}
          >
            <circle className="dashboard-relationship-node__halo" cx={x} cy={y} r="25" fill="none" stroke="#20A890" strokeOpacity=".22" />
            <circle
              className="dashboard-relationship-node__disc"
              cx={x}
              cy={y}
              r="18"
              fill="var(--dashboard-node)"
              stroke={report.category === 'message' ? '#FF7100' : report.category === 'url' ? '#FFE65A' : '#20A890'}
              strokeWidth="1.5"
            />
            <text x={x} y={y + 4} fill="var(--dashboard-graph-copy)" fontSize="12" fontWeight="600" textAnchor="middle">
              {categoryInitials[report.category]}
            </text>
            <text x={x} y={y + 35} fill="var(--dashboard-graph-copy)" fontSize="12" textAnchor="middle">
              {categoryLabels[report.category]}
            </text>
            <text x={x} y={y + 50} fill="var(--dashboard-graph-muted)" fontSize="11" textAnchor="middle">
              {report.inputPreview.slice(0, 25)}
            </text>
          </g>
        ))}
      </svg>

      <div className="xl:hidden">
        <div className="flex flex-col divide-y divide-white/[.08]">
          {visibleReports.map((report) => (
            <div
              key={report.id}
              className={`dashboard-relationship-row flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0 ${activeNode === report.id ? 'is-active' : ''}`}
              onMouseEnter={() => setActiveNode(report.id)}
              onMouseLeave={() => setActiveNode(null)}
              onFocus={() => setActiveNode(report.id)}
              onBlur={() => setActiveNode(null)}
              tabIndex={0}
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                  report.category === 'message'
                    ? 'border-[#FF7100]/50 text-[#FF9A4A]'
                    : report.category === 'url'
                      ? 'border-[#FFE65A]/50 text-[#FFE989]'
                      : 'border-[#20A890]/50 text-[#73DFCA]'
                }`}
              >
                {categoryInitials[report.category]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-white/90">{categoryLabels[report.category]} incident</span>
                <span className="mt-0.5 block truncate text-xs text-white/65">{report.inputPreview}</span>
              </span>
              {relationships.some((group) => group.reports.some((match) => match.id === report.id)) && (
                <span className="shrink-0 rounded-full border border-[#20A890]/20 px-2 py-1 text-[11px] font-medium text-[#8BE4D1]">
                  Host match
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <p className="mt-2 text-xs leading-5 text-white/65">
        {edges.length > 0
          ? 'Edges represent exact hostname matches only; they do not confirm a shared sender or attacker.'
          : 'No evidence-backed connections found. Possible wording similarities are not linked.'}
      </p>
      {reports.length > visibleReports.length && (
        <p className="mt-1 text-xs text-white/60">
          Showing {visibleReports.length} of {reports.length} saved incidents
        </p>
      )}
    </div>
  );
}
