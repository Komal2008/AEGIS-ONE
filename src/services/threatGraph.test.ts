import assert from 'node:assert/strict';
import test from 'node:test';
import type { SecurityVaultReport } from './authService';
import {
  buildThreatGraph,
  filterThreatGraph,
} from './threatGraph';

const reports: SecurityVaultReport[] = [
  {
    id: 'report-high-url',
    scanType: 'URL',
    riskLevel: 'HIGH',
    status: 'COMPLETED',
    createdAt: '2026-12-20T10:00:00.000Z',
    explanation: 'A suspicious redirect was observed.',
    findings: [
      {
        indicator: 'Redirect destination',
        evidence: 'Redirected to https://login.example.test/reset',
        severity: 'HIGH',
        source: 'URL',
      },
      {
        indicator: 'Call back number',
        evidence: 'Caller phone: +1 (212) 555-0199',
        severity: 'HIGH',
        source: 'phone',
      },
      {
        indicator: 'Shared IP',
        evidence: 'Observed IP address 8.8.8.8',
        severity: 'HIGH',
        source: 'IP address',
      },
    ],
    recommendations: ['Avoid the redirect destination.'],
    threatIndicators: [],
  },
  {
    id: 'report-medium-message',
    scanType: 'MESSAGE',
    riskLevel: 'MEDIUM',
    status: 'COMPLETED',
    createdAt: '2026-12-20T11:00:00.000Z',
    explanation: 'A message included suspicious contact details.',
    findings: [
      {
        indicator: 'Untrusted destination',
        evidence: 'The link points to login.example.test',
        severity: 'MEDIUM',
        source: 'URL',
      },
      {
        indicator: 'Contact address',
        evidence: 'Reply to alerts@example.test',
        severity: 'MEDIUM',
        source: 'email',
      },
      {
        indicator: 'Call back number',
        evidence: 'Caller phone: +1 212 555 0199',
        severity: 'MEDIUM',
        source: 'phone',
      },
      {
        indicator: 'Shared IP',
        evidence: 'Observed IP address 8.8.8.8',
        severity: 'MEDIUM',
        source: 'IP address',
      },
    ],
    recommendations: ['Verify the sender independently.'],
    threatIndicators: [],
  },
  {
    id: 'report-low-call',
    scanType: 'CALL',
    riskLevel: 'LOW',
    status: 'COMPLETED',
    createdAt: '2026-12-20T12:00:00.000Z',
    explanation: 'No significant scam indicators were found.',
    findings: [
      {
        indicator: 'Contact address',
        evidence: 'The caller referenced alerts@example.test',
        severity: 'LOW',
        source: 'email',
      },
    ],
    recommendations: [],
    threatIndicators: [],
  },
];

test('builds evidence-backed indicator links and separates possible similarities', () => {
  const graph = buildThreatGraph(reports);
  const domain = graph.nodes.find((node) =>
    node.kind === 'indicator' &&
    node.indicatorType === 'domain' &&
    node.indicator === 'login.example.test',
  );
  const email = graph.nodes.find((node) =>
    node.kind === 'indicator' &&
    node.indicatorType === 'email' &&
    node.indicator.toLowerCase() === 'alerts@example.test',
  );
  const phone = graph.nodes.find((node) =>
    node.kind === 'indicator' && node.indicatorType === 'phone',
  );
  const sharedIp = graph.nodes.find((node) =>
    node.kind === 'indicator' && node.indicator === '8.8.8.8',
  );
  const sharedIpLabel = graph.nodes.find((node) =>
    node.kind === 'indicator' && node.indicator === 'Shared IP',
  );

  assert.equal(domain?.kind, 'indicator');
  assert.equal(domain?.certainty, 'confirmed');
  assert.equal(domain?.sources.length, 2);
  assert.equal(email?.kind, 'indicator');
  assert.equal(email?.certainty, 'confirmed');
  assert.equal(email?.sources.length, 2);
  assert.equal(phone?.kind, 'indicator');
  assert.equal(phone?.certainty, 'confirmed');
  assert.equal(phone?.sources.length, 2);
  assert.equal(sharedIp, undefined);
  assert.equal(sharedIpLabel?.kind, 'indicator');
  assert.equal(sharedIpLabel?.certainty, 'possible');
  assert.ok(graph.edges.every((edge) => edge.evidence.length > 0));
  assert.ok(graph.edges.every((edge) =>
    graph.nodes.some((node) => node.id === edge.sourceId) &&
    graph.nodes.some((node) => node.id === edge.targetId),
  ));
});

test('filters graph nodes and edges by scanner, risk, and relationship type', () => {
  const graph = buildThreatGraph(reports);
  const filtered = filterThreatGraph(graph, {
    scanType: 'URL',
    riskLevel: 'HIGH',
    relationshipType: 'domain',
  });

  assert.ok(filtered.nodes.every((node) =>
    node.kind === 'report'
      ? node.report.scanType === 'URL' && node.riskLevel === 'HIGH'
      : node.indicatorType === 'domain' && node.riskLevel === 'HIGH',
  ));
  assert.ok(filtered.edges.every((edge) => edge.indicatorType === 'domain'));
  assert.ok(filtered.edges.every((edge) =>
    filtered.nodes.some((node) => node.id === edge.sourceId) &&
    filtered.nodes.some((node) => node.id === edge.targetId),
  ));
});

test('returns an empty graph when no reports are available', () => {
  assert.deepEqual(buildThreatGraph([]), {
    nodes: [],
    edges: [],
    totalIndicatorCount: 0,
  });
});
