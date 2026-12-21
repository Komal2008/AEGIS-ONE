import type { SecurityVaultReport } from './authService';
import {
  getReportIndicators,
  type CorrelationIndicatorType,
} from './threatCorrelation';

export type GraphRiskFilter = 'ALL' | SecurityVaultReport['riskLevel'];
export type GraphScanFilter = 'ALL' | SecurityVaultReport['scanType'];
export type GraphRelationshipFilter = 'ALL' | CorrelationIndicatorType;
export type GraphRelationshipCertainty = 'observed' | 'confirmed' | 'possible';

export interface ThreatGraphReportNode {
  id: string;
  kind: 'report';
  riskLevel: SecurityVaultReport['riskLevel'];
  report: SecurityVaultReport;
}

export interface ThreatGraphIndicatorSource {
  report: SecurityVaultReport;
  evidence: string[];
}

export interface ThreatGraphIndicatorNode {
  id: string;
  kind: 'indicator';
  indicatorType: CorrelationIndicatorType;
  indicator: string;
  riskLevel: SecurityVaultReport['riskLevel'];
  certainty: GraphRelationshipCertainty;
  sources: ThreatGraphIndicatorSource[];
}

export type ThreatGraphNode = ThreatGraphReportNode | ThreatGraphIndicatorNode;

export interface ThreatGraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  indicatorType: CorrelationIndicatorType;
  certainty: GraphRelationshipCertainty;
  evidence: string[];
}

export interface ThreatGraph {
  nodes: ThreatGraphNode[];
  edges: ThreatGraphEdge[];
  totalIndicatorCount: number;
}

export interface ThreatGraphFilters {
  scanType: GraphScanFilter;
  riskLevel: GraphRiskFilter;
  relationshipType: GraphRelationshipFilter;
}

export const MAX_GRAPH_REPORTS = 40;
export const MAX_GRAPH_INDICATORS = 60;

const riskRank: Record<SecurityVaultReport['riskLevel'], number> = {
  HIGH: 4,
  MEDIUM: 3,
  LOW: 2,
  UNKNOWN: 1,
};

interface IndicatorGroup {
  id: string;
  indicatorType: CorrelationIndicatorType;
  indicator: string;
  sources: Map<string, ThreatGraphIndicatorSource>;
}

export function buildThreatGraph(
  reports: SecurityVaultReport[],
  maxIndicators = MAX_GRAPH_INDICATORS,
): ThreatGraph {
  const groups = new Map<string, IndicatorGroup>();
  const reportNodes: ThreatGraphReportNode[] = reports.map((report) => ({
    id: `report:${report.id}`,
    kind: 'report',
    riskLevel: report.riskLevel,
    report,
  }));

  for (const report of reports) {
    for (const indicator of getReportIndicators(report)) {
      let group = groups.get(indicator.id);
      if (!group) {
        group = {
          id: `indicator:${indicator.id}`,
          indicatorType: indicator.indicatorType,
          indicator: indicator.indicator,
          sources: new Map(),
        };
        groups.set(indicator.id, group);
      }

      const source = group.sources.get(report.id);
      if (source) {
        for (const evidence of indicator.evidence) {
          if (!source.evidence.includes(evidence)) source.evidence.push(evidence);
        }
      } else {
        group.sources.set(report.id, { report, evidence: indicator.evidence });
      }
    }
  }

  const sortedGroups = Array.from(groups.values()).sort((left, right) => {
    const leftCertainty = getCertainty(left);
    const rightCertainty = getCertainty(right);
    const certaintyRank: Record<GraphRelationshipCertainty, number> = {
      confirmed: 0,
      possible: 1,
      observed: 2,
    };
    return certaintyRank[leftCertainty] - certaintyRank[rightCertainty] ||
      right.sources.size - left.sources.size ||
      left.indicator.localeCompare(right.indicator);
  });
  const visibleGroups = sortedGroups.slice(0, Math.max(0, maxIndicators));
  const indicatorNodes: ThreatGraphIndicatorNode[] = visibleGroups.map((group) => ({
    id: group.id,
    kind: 'indicator',
    indicatorType: group.indicatorType,
    indicator: group.indicator,
    riskLevel: getHighestRisk(Array.from(group.sources.values(), ({ report }) => report)),
    certainty: getCertainty(group),
    sources: Array.from(group.sources.values()),
  }));
  const edges = visibleGroups.flatMap((group) => {
    const certainty = getCertainty(group);
    return Array.from(group.sources.values(), (source) => ({
      id: `${group.id}:${source.report.id}`,
      sourceId: `report:${source.report.id}`,
      targetId: group.id,
      indicatorType: group.indicatorType,
      certainty,
      evidence: source.evidence,
    }));
  });

  return {
    nodes: [...reportNodes, ...indicatorNodes],
    edges,
    totalIndicatorCount: groups.size,
  };
}

export function filterThreatGraph(
  graph: ThreatGraph,
  filters: ThreatGraphFilters,
): ThreatGraph {
  const visibleReportIds = new Set(
    graph.nodes
      .filter((node): node is ThreatGraphReportNode => node.kind === 'report')
      .filter((node) =>
        (filters.scanType === 'ALL' || node.report.scanType === filters.scanType) &&
        (filters.riskLevel === 'ALL' || node.riskLevel === filters.riskLevel),
      )
      .map((node) => node.id),
  );
  const candidateIndicatorIds = new Set(
    graph.nodes
      .filter((node): node is ThreatGraphIndicatorNode => node.kind === 'indicator')
      .filter((node) =>
        (filters.relationshipType === 'ALL' ||
          node.indicatorType === filters.relationshipType) &&
        (filters.riskLevel === 'ALL' || node.riskLevel === filters.riskLevel),
      )
      .map((node) => node.id),
  );
  const edges = graph.edges.filter((edge) =>
    visibleReportIds.has(edge.sourceId) &&
    candidateIndicatorIds.has(edge.targetId),
  );
  const connectedIndicatorIds = new Set(edges.map((edge) => edge.targetId));
  const nodes = graph.nodes.filter((node) =>
    node.kind === 'report'
      ? visibleReportIds.has(node.id)
      : connectedIndicatorIds.has(node.id),
  );

  return {
    nodes,
    edges,
    totalIndicatorCount: graph.totalIndicatorCount,
  };
}

export function createThreatGraphLayout(
  nodes: ThreatGraphNode[],
  edges: ThreatGraphEdge[],
): Map<string, [number, number, number]> {
  const positions = nodes.map((_, index) => {
    const vertical = 1 - (2 * (index + 0.5)) / Math.max(1, nodes.length);
    const radius = Math.sqrt(Math.max(0, 1 - vertical * vertical));
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    return {
      x: Math.cos(angle) * radius * 4,
      y: vertical * 3.2,
      z: Math.sin(angle) * radius * 4,
    };
  });
  const nodeIndex = new Map(nodes.map((node, index) => [node.id, index]));
  const links = edges.flatMap((edge) => {
    const source = nodeIndex.get(edge.sourceId);
    const target = nodeIndex.get(edge.targetId);
    return source === undefined || target === undefined ? [] : [{ source, target }];
  });
  const iterations = 56;

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const forces = positions.map(() => ({ x: 0, y: 0, z: 0 }));
    for (let left = 0; left < positions.length; left += 1) {
      const a = positions[left];
      if (!a) continue;
      for (let right = left + 1; right < positions.length; right += 1) {
        const b = positions[right];
        const forceA = forces[left];
        const forceB = forces[right];
        if (!b || !forceA || !forceB) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        const distanceSquared = Math.max(0.04, dx * dx + dy * dy + dz * dz);
        const strength = 0.11 / distanceSquared;
        forceA.x += dx * strength;
        forceA.y += dy * strength;
        forceA.z += dz * strength;
        forceB.x -= dx * strength;
        forceB.y -= dy * strength;
        forceB.z -= dz * strength;
      }
    }

    for (const link of links) {
      const source = positions[link.source];
      const target = positions[link.target];
      const sourceForce = forces[link.source];
      const targetForce = forces[link.target];
      if (!source || !target || !sourceForce || !targetForce) continue;
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const dz = target.z - source.z;
      const distance = Math.max(0.1, Math.sqrt(dx * dx + dy * dy + dz * dz));
      const strength = ((distance - 1.8) / distance) * 0.018;
      sourceForce.x += dx * strength;
      sourceForce.y += dy * strength;
      sourceForce.z += dz * strength;
      targetForce.x -= dx * strength;
      targetForce.y -= dy * strength;
      targetForce.z -= dz * strength;
    }

    const cooling = 0.8 * (1 - iteration / iterations) + 0.12;
    positions.forEach((position, index) => {
      const force = forces[index];
      if (!force) return;
      position.x = clamp(position.x + (force.x - position.x * 0.002) * cooling);
      position.y = clamp(position.y + (force.y - position.y * 0.002) * cooling);
      position.z = clamp(position.z + (force.z - position.z * 0.002) * cooling);
    });
  }

  return new Map(nodes.map((node, index) => {
    const position = positions[index];
    return [node.id, position ? [position.x, position.y, position.z] : [0, 0, 0]];
  }));
}

function getCertainty(group: IndicatorGroup): GraphRelationshipCertainty {
  if (group.sources.size === 1) return 'observed';
  return group.indicatorType === 'indicator' ? 'possible' : 'confirmed';
}

function getHighestRisk(
  reports: SecurityVaultReport[],
): SecurityVaultReport['riskLevel'] {
  return reports.reduce<SecurityVaultReport['riskLevel']>(
    (highest, report) =>
      riskRank[report.riskLevel] > riskRank[highest] ? report.riskLevel : highest,
    'UNKNOWN',
  );
}

function clamp(value: number): number {
  return Math.max(-7, Math.min(7, value));
}
