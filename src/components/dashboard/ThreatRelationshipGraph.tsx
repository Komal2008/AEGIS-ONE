import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Info,
  LoaderCircle,
  RotateCcw,
} from 'lucide-react';
import type { SecurityVaultReport } from '@/src/services/authService';
import type {
  GraphRelationshipFilter,
  GraphRiskFilter,
  GraphScanFilter,
  ThreatGraphEdge,
  ThreatGraphNode,
} from '@/src/services/threatGraph';
import {
  buildThreatGraph,
  createThreatGraphLayout,
  filterThreatGraph,
  MAX_GRAPH_INDICATORS,
  MAX_GRAPH_REPORTS,
} from '@/src/services/threatGraph';
import {
  relationshipColors,
  riskColors,
} from '@/src/services/threatGraphPalette';
import { formatCategoryLabel, formatTimestamp } from '@/src/utils/formatters';

const ThreatGraph3D = lazy(() => import('./ThreatGraph3D'));

const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const phonePattern = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/g;

function getNodeColor(node: ThreatGraphNode): string {
  return riskColors[node.riskLevel];
}

function getRiskLabel(risk: SecurityVaultReport['riskLevel']): string {
  return risk === 'UNKNOWN' ? 'Unknown' : `${risk.charAt(0)}${risk.slice(1).toLowerCase()} risk`;
}

function getRelationshipLabel(type: GraphRelationshipFilter): string {
  switch (type) {
    case 'domain':
      return 'Domain / URL';
    case 'email':
      return 'Email address';
    case 'phone':
      return 'Phone number';
    case 'indicator':
      return 'Finding label';
    default:
      return 'All relationships';
  }
}

function maskEmail(value: string): string {
  const [local = '', domain = ''] = value.split('@');
  return `${local.slice(0, 1)}••••@${domain}`;
}

function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 ? `•••• •••• ${digits.slice(-4)}` : value;
}

function maskSensitiveText(value: string): string {
  const emailMasked = value.replace(emailPattern, maskEmail);
  return emailMasked.replace(phonePattern, (match) => {
    const digits = match.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15 ? maskPhone(match) : match;
  });
}

function getMaskedIndicator(node: Extract<ThreatGraphNode, { kind: 'indicator' }>): string {
  if (node.indicatorType === 'email') return maskEmail(node.indicator);
  if (node.indicatorType === 'phone') return maskPhone(node.indicator);
  return maskSensitiveText(node.indicator);
}

function getNodeLabel(node: ThreatGraphNode): string {
  if (node.kind === 'report') return `${node.report.scanType} report`;
  if (node.indicatorType === 'domain') return node.indicator;
  if (node.indicatorType === 'email') return maskEmail(node.indicator);
  if (node.indicatorType === 'phone') return maskPhone(node.indicator);
  return maskSensitiveText(node.indicator).slice(0, 28);
}

function getNodeAriaLabel(node: ThreatGraphNode): string {
  if (node.kind === 'report') {
    return `${formatCategoryLabel(node.report.scanType.toLowerCase() as 'message' | 'url' | 'call')} scan report, ${getRiskLabel(node.riskLevel)}`;
  }
  return `${getRelationshipLabel(node.indicatorType)}: ${getMaskedIndicator(node)}, ${node.certainty} relationship, ${getRiskLabel(node.riskLevel)}`;
}

function getCertaintyLabel(certainty: 'observed' | 'confirmed' | 'possible'): string {
  if (certainty === 'confirmed') return 'Exact indicator match';
  if (certainty === 'possible') return 'Possible similarity';
  return 'Observed in report';
}

function supportsWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function AccessibleGraph2D({
  nodes,
  edges,
  positions,
  selectedNodeId,
  onSelect,
}: {
  nodes: ThreatGraphNode[];
  edges: ThreatGraphEdge[];
  positions: Map<string, [number, number, number]>;
  selectedNodeId: string | null;
  onSelect: (id: string) => void;
}) {
  const coords = new Map(nodes.map((node) => {
    const [x = 0, y = 0, z = 0] = positions.get(node.id) ?? [0, 0, 0];
    return [node.id, { x: 400 + x * 42, y: 205 + z * 22 + y * 8 }];
  }));
  const handleKeyDown = (event: React.KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(id);
    }
  };

  return (
    <svg
      viewBox="0 0 800 410"
      className="h-full min-h-[340px] w-full"
      role="group"
      aria-label="Accessible two-dimensional threat relationship graph"
    >
      {edges.map((edge) => {
        const start = coords.get(edge.sourceId);
        const end = coords.get(edge.targetId);
        if (!start || !end) return null;
        return (
          <line
            key={edge.id}
            x1={start.x}
            y1={start.y}
            x2={end.x}
            y2={end.y}
            stroke={relationshipColors[edge.indicatorType]}
            strokeWidth={edge.certainty === 'confirmed' ? 1.8 : 1.2}
            strokeOpacity={edge.certainty === 'possible' ? 0.58 : 0.75}
            strokeDasharray={edge.certainty === 'possible' ? '5 5' : undefined}
          >
            <title>{`${getCertaintyLabel(edge.certainty)}: ${getRelationshipLabel(edge.indicatorType)}`}</title>
          </line>
        );
      })}
      {nodes.map((node) => {
        const position = coords.get(node.id);
        if (!position) return null;
        const radius = node.kind === 'report' ? 15 : 10;
        const selected = node.id === selectedNodeId;
        return (
          <g
            key={node.id}
            role="button"
            tabIndex={0}
            aria-label={getNodeAriaLabel(node)}
            aria-pressed={selected}
            onClick={() => onSelect(node.id)}
            onKeyDown={(event) => handleKeyDown(event, node.id)}
            className="cursor-pointer outline-none"
          >
            <circle
              cx={position.x}
              cy={position.y}
              r={radius + (selected ? 6 : 3)}
              fill={getNodeColor(node)}
              fillOpacity={selected ? 0.17 : 0.08}
              stroke={selected ? getNodeColor(node) : 'transparent'}
              strokeWidth="1.5"
            />
            <circle
              cx={position.x}
              cy={position.y}
              r={radius}
              fill="#0C1C30"
              stroke={getNodeColor(node)}
              strokeWidth={node.kind === 'report' ? 2.5 : 1.8}
            />
            <text
              x={position.x}
              y={position.y + radius + 15}
              fill="#DCE7F4"
              fontSize="10"
              textAnchor="middle"
            >
              {getNodeLabel(node).slice(0, 22)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function EmptyGraphState({
  authenticated,
}: {
  authenticated: boolean;
}) {
  return (
    <div className="flex min-h-[340px] flex-col items-center justify-center px-6 text-center">
      <div className="relative mb-4 flex size-16 items-center justify-center rounded-full border border-[#20A890]/25 bg-[#20A890]/[.07]">
        <span className="absolute inset-2 rounded-full border border-dashed border-[#20A890]/30" />
        <span className="size-2.5 rounded-full bg-[#20A890] shadow-[0_0_18px_rgba(32,168,144,.8)]" />
      </div>
      <p className="font-heading text-sm font-semibold text-white/90">Not enough saved evidence to map yet</p>
      <p className="mt-2 max-w-md text-xs leading-5 text-white/55">
        {authenticated
          ? 'Run a scanner while signed in. Your graph will use only reports and indicators stored for your account.'
          : 'Run a scan and save its report to this session’s vault. Guest graph data is temporary and is not retained as a personal graph.'}
      </p>
    </div>
  );
}

function GraphDetailPanel({
  node,
  graphNodes,
  edges,
  onSelect,
}: {
  node: ThreatGraphNode | null;
  graphNodes: ThreatGraphNode[];
  edges: ThreatGraphEdge[];
  onSelect: (id: string) => void;
}) {
  if (!node) {
    return (
      <aside className="flex min-h-[210px] flex-col justify-center rounded-xl border border-white/[.08] bg-[#06111F]/70 p-4">
        <Info className="size-4 text-[#20A890]" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-white/80">Select a graph node</p>
        <p className="mt-1 text-xs leading-5 text-white/50">
          Choose a report or indicator to inspect its evidence and related reports.
        </p>
      </aside>
    );
  }

  if (node.kind === 'report') {
    const report = node.report;
    const indicatorNodes = edges
      .filter((edge) => edge.sourceId === node.id)
      .map((edge) => graphNodes.find((candidate) => candidate.id === edge.targetId))
      .filter((candidate): candidate is Extract<ThreatGraphNode, { kind: 'indicator' }> =>
        candidate?.kind === 'indicator',
      );
    return (
      <aside className="max-h-[390px] overflow-y-auto rounded-xl border border-white/[.08] bg-[#06111F]/70 p-4" aria-live="polite">
        <p className="text-[10px] font-semibold tracking-[.12em] text-[#20A890]">SOURCE SCAN REPORT</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-sm font-semibold text-white/90">
            {formatCategoryLabel(report.scanType.toLowerCase() as 'message' | 'url' | 'call')} scan
          </h3>
          <span className="rounded-full border px-2 py-1 text-[10px] font-semibold" style={{ color: riskColors[node.riskLevel], borderColor: `${riskColors[node.riskLevel]}55` }}>
            {getRiskLabel(node.riskLevel)}
          </span>
        </div>
        <p className="mt-1 text-[10px] text-white/45">
          {formatTimestamp(report.createdAt)} · {report.id.slice(0, 10)}
        </p>
        {report.explanation && (
          <p className="mt-3 text-xs leading-5 text-white/65">{maskSensitiveText(report.explanation)}</p>
        )}
        {report.findings.length > 0 && (
          <div className="mt-3 border-t border-white/[.08] pt-3">
            <p className="text-[10px] font-semibold tracking-wide text-white/55">DETECTION EVIDENCE</p>
            <ul className="mt-2 space-y-2">
              {report.findings.slice(0, 4).map((finding, index) => (
                <li key={`${report.id}-finding-${index}`} className="text-[11px] leading-4 text-white/65">
                  <span className="font-medium text-white/80">{maskSensitiveText(finding.indicator)}</span>
                  <span className="block text-white/45">{maskSensitiveText(finding.evidence)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {indicatorNodes.length > 0 && (
          <div className="mt-3 border-t border-white/[.08] pt-3">
            <p className="text-[10px] font-semibold tracking-wide text-white/55">OBSERVED INDICATORS</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {indicatorNodes.slice(0, 8).map((indicator) => (
                <button
                  key={indicator.id}
                  type="button"
                  onClick={() => onSelect(indicator.id)}
                  className="max-w-full truncate rounded-full border border-white/10 px-2 py-1 text-[10px] text-white/65 hover:border-[#20A890]/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                >
                  {getNodeLabel(indicator)}
                </button>
              ))}
            </div>
          </div>
        )}
        {report.recommendations.length > 0 && (
          <div className="mt-3 border-t border-white/[.08] pt-3">
            <p className="text-[10px] font-semibold tracking-wide text-white/55">RECOMMENDED ACTIONS</p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-[11px] leading-4 text-white/65">
              {report.recommendations.slice(0, 3).map((action) => (
                <li key={action}>{maskSensitiveText(action)}</li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    );
  }

  return (
    <aside className="max-h-[390px] overflow-y-auto rounded-xl border border-white/[.08] bg-[#06111F]/70 p-4" aria-live="polite">
      <p className="text-[10px] font-semibold tracking-[.12em] text-[#20A890]">INDICATOR DETAIL</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold text-white/90">
          {getRelationshipLabel(node.indicatorType)}
        </h3>
        <span className="rounded-full border px-2 py-1 text-[10px] font-semibold" style={{ color: riskColors[node.riskLevel], borderColor: `${riskColors[node.riskLevel]}55` }}>
          {getRiskLabel(node.riskLevel)}
        </span>
      </div>
      <p className="mt-2 break-all font-mono text-xs font-medium text-[#E8F4FF]">
        {getMaskedIndicator(node)}
      </p>
      <p className={`mt-2 inline-flex rounded-full border px-2 py-1 text-[10px] ${
        node.certainty === 'confirmed'
          ? 'border-[#20A890]/30 bg-[#20A890]/[.08] text-[#8BE4D1]'
          : node.certainty === 'possible'
            ? 'border-[#FFE65A]/25 bg-[#FFE65A]/[.06] text-[#FFE989]'
            : 'border-white/10 text-white/55'
      }`}>
        {getCertaintyLabel(node.certainty)}
      </p>
      {node.certainty === 'confirmed' && (
        <p className="mt-2 text-[10px] leading-4 text-white/45">
          The same indicator string appears in multiple reports; this does not establish a shared owner or campaign.
        </p>
      )}
      {node.certainty === 'possible' && (
        <p className="mt-2 text-[10px] leading-4 text-white/45">
          Repeated finding labels are possible similarities only, not proof of a shared artifact.
        </p>
      )}
      <div className="mt-3 border-t border-white/[.08] pt-3">
        <p className="text-[10px] font-semibold tracking-wide text-white/55">
          SOURCE & RELATED REPORTS · {node.sources.length}
        </p>
        <ul className="mt-2 space-y-3">
          {node.sources.map(({ report, evidence }) => (
            <li key={`${node.id}-${report.id}`}>
              <button
                type="button"
                onClick={() => onSelect(`report:${report.id}`)}
                className="text-left text-[11px] font-semibold text-[#8BE4D1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
              >
                {formatCategoryLabel(report.scanType.toLowerCase() as 'message' | 'url' | 'call')} · {getRiskLabel(report.riskLevel)}
              </button>
              <p className="mt-0.5 text-[10px] text-white/40">{formatTimestamp(report.createdAt)} · {report.id.slice(0, 10)}</p>
              <ul className="mt-1 space-y-1 text-[10px] leading-4 text-white/55">
                {evidence.slice(0, 3).map((item) => (
                  <li key={item}>{maskSensitiveText(item)}</li>
                ))}
              </ul>
              {report.recommendations.slice(0, 1).map((action) => (
                <p key={action} className="mt-1 text-[10px] leading-4 text-[#FFE989]/75">
                  Action: {maskSensitiveText(action)}
                </p>
              ))}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/[.08] pt-3 text-[10px] text-white/55">
      <span className="font-semibold tracking-wide text-white/65">RISK</span>
      {(['HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'] as const).map((risk) => (
        <span key={risk} className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ backgroundColor: riskColors[risk] }} aria-hidden="true" />
          {risk === 'UNKNOWN' ? 'Unknown' : risk.charAt(0) + risk.slice(1).toLowerCase()}
        </span>
      ))}
      <span className="ml-1 font-semibold tracking-wide text-white/65">LINKS</span>
      {(['domain', 'email', 'phone', 'indicator'] as const).map((type) => (
        <span key={type} className="inline-flex items-center gap-1.5">
          <span className="h-px w-4" style={{ backgroundColor: relationshipColors[type] }} aria-hidden="true" />
          {getRelationshipLabel(type)}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="w-4 border-t border-dashed border-[#FFE65A]" aria-hidden="true" />
        Possible
      </span>
    </div>
  );
}

export function ThreatRelationshipGraph({
  reports,
  authenticated,
  loading = false,
  error = null,
}: {
  reports: SecurityVaultReport[];
  authenticated: boolean;
  loading?: boolean;
  error?: string | null;
}) {
  const [scanFilter, setScanFilter] = useState<GraphScanFilter>('ALL');
  const [riskFilter, setRiskFilter] = useState<GraphRiskFilter>('ALL');
  const [relationshipFilter, setRelationshipFilter] = useState<GraphRelationshipFilter>('ALL');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const [accessible2D, setAccessible2D] = useState(false);
  const [webglAvailable] = useState(supportsWebGL);
  const reducedMotion = useMemo(prefersReducedMotion, []);
  const recentReports = useMemo(
    () => [...reports]
      .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
      .slice(0, MAX_GRAPH_REPORTS),
    [reports],
  );
  const fullGraph = useMemo(() => buildThreatGraph(recentReports), [recentReports]);
  const filteredGraph = useMemo(
    () => filterThreatGraph(fullGraph, {
      scanType: scanFilter,
      riskLevel: riskFilter,
      relationshipType: relationshipFilter,
    }),
    [fullGraph, relationshipFilter, riskFilter, scanFilter],
  );
  const positions = useMemo(
    () => createThreatGraphLayout(filteredGraph.nodes, filteredGraph.edges),
    [filteredGraph],
  );
  const selectedNode = filteredGraph.nodes.find((node) => node.id === selectedNodeId) ?? null;
  const activeNodeId = selectedNodeId ?? hoveredNodeId;
  const show2D = !webglAvailable || accessible2D;

  useEffect(() => {
    if (selectedNodeId && !filteredGraph.nodes.some((node) => node.id === selectedNodeId)) {
      setSelectedNodeId(null);
    }
  }, [filteredGraph.nodes, selectedNodeId]);

  return (
    <div className="min-w-0 space-y-3">
      {reports.length > 0 && !loading && !error && <div className="flex flex-col gap-3">
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-white/50">Scan type</span>
            <select
              value={scanFilter}
              onChange={(event) => setScanFilter(event.target.value as GraphScanFilter)}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#071425] px-2.5 text-xs text-white/80 outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
            >
              <option value="ALL">All scans</option>
              <option value="MESSAGE">Message</option>
              <option value="URL">URL</option>
              <option value="CALL">Call</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-white/50">Risk level</span>
            <select
              value={riskFilter}
              onChange={(event) => setRiskFilter(event.target.value as GraphRiskFilter)}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#071425] px-2.5 text-xs text-white/80 outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
            >
              <option value="ALL">All risk levels</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
              <option value="UNKNOWN">Unknown</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-white/50">Relationship type</span>
            <select
              value={relationshipFilter}
              onChange={(event) => setRelationshipFilter(event.target.value as GraphRelationshipFilter)}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#071425] px-2.5 text-xs text-white/80 outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
            >
              <option value="ALL">All relationships</option>
              <option value="domain">Domains / URLs</option>
              <option value="email">Email addresses</option>
              <option value="phone">Phone numbers</option>
              <option value="indicator">Finding labels</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] leading-4 text-white/45">
            {filteredGraph.nodes.filter((node) => node.kind === 'report').length} reports · {filteredGraph.nodes.filter((node) => node.kind === 'indicator').length} indicators · {filteredGraph.edges.length} evidence links
          </p>
          <div className="flex items-center gap-2">
              {webglAvailable && (
                <button
                  type="button"
                  onClick={() => setAccessible2D((value) => !value)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[10px] font-medium text-white/65 transition-colors hover:border-[#20A890]/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  {accessible2D ? 'Return to 3D' : '2D accessible view'}
                </button>
              )}
            {webglAvailable && !show2D && (
              <button
                type="button"
                onClick={() => setResetToken((value) => value + 1)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[10px] font-medium text-white/65 transition-colors hover:border-[#20A890]/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset camera
              </button>
            )}
          </div>
        </div>
      </div>}

      <div className={reports.length === 0 && !loading && !error
        ? 'min-w-0'
        : 'grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1.55fr)_minmax(235px,.8fr)]'}>
        <div className="relative min-h-[340px] overflow-hidden rounded-xl border border-white/[.09] bg-[radial-gradient(ellipse_at_50%_42%,rgba(32,168,144,.12),rgba(7,20,37,.9)_58%,#050D18)]">
          {loading ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center gap-3 text-white/60">
              <LoaderCircle className="size-5 animate-spin text-[#20A890]" aria-hidden="true" />
              <p className="text-xs">Loading account-owned reports…</p>
            </div>
          ) : error ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center px-6 text-center">
              <AlertCircle className="size-5 text-[#FF9A4A]" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-white/85">Threat graph unavailable</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-white/50">{error}</p>
            </div>
          ) : reports.length === 0 ? (
            <EmptyGraphState authenticated={authenticated} />
          ) : filteredGraph.nodes.length === 0 ? (
            <div className="flex min-h-[340px] items-center justify-center px-6 text-center text-xs text-white/55">
              No evidence nodes match the selected filters.
            </div>
          ) : show2D ? (
            <AccessibleGraph2D
              nodes={filteredGraph.nodes}
              edges={filteredGraph.edges}
              positions={positions}
              selectedNodeId={selectedNodeId}
              onSelect={setSelectedNodeId}
            />
          ) : (
            <Suspense fallback={
              <div className="flex min-h-[340px] items-center justify-center text-xs text-white/55">
                Loading the 3D graph renderer…
              </div>
            }>
              <ThreatGraph3D
                nodes={filteredGraph.nodes}
                edges={filteredGraph.edges}
                positions={positions}
                selectedNodeId={activeNodeId}
                reducedMotion={reducedMotion}
                resetToken={resetToken}
                onSelect={setSelectedNodeId}
                onClearSelection={() => setSelectedNodeId(null)}
                onHover={setHoveredNodeId}
              />
            </Suspense>
          )}
          {!loading && !error && reports.length > 0 && filteredGraph.edges.length === 0 && (
            <p className="absolute bottom-2 right-3 rounded-md bg-[#050D18]/80 px-2 py-1 text-[9px] text-white/45">
              No evidence links match these filters.
            </p>
          )}
          {reports.length > MAX_GRAPH_REPORTS && !loading && !error && (
            <p className="absolute bottom-2 left-3 rounded-md bg-[#050D18]/80 px-2 py-1 text-[9px] text-white/45">
              Showing the latest {MAX_GRAPH_REPORTS} of {reports.length} reports for performance.
            </p>
          )}
        </div>
        {reports.length > 0 && !loading && !error && (
          <GraphDetailPanel
            node={selectedNode}
            graphNodes={filteredGraph.nodes}
            edges={filteredGraph.edges}
            onSelect={setSelectedNodeId}
          />
        )}
      </div>

      {filteredGraph.totalIndicatorCount > MAX_GRAPH_INDICATORS && (
        <p className="text-[10px] text-white/40">
          Showing {MAX_GRAPH_INDICATORS} of {filteredGraph.totalIndicatorCount} indicators from the displayed reports.
        </p>
      )}
      <Legend />
      <p className="text-[10px] leading-4 text-white/40">
        Lines connect reports only to indicators found in their stored values or evidence. Exact repeats confirm a shared string, not common attribution; repeated labels remain possible similarities.
      </p>
    </div>
  );
}
