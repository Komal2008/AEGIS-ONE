import type { PrismaClient } from '../../generated/prisma/client.js';
import type { SecurityReportDraft } from './securityReport.js';

export type ScanPersistenceStatus = 'saved' | 'failed' | 'guest';

interface ScanSession {
  user: {
    id: string;
  };
}

type ScanReportStore = Pick<PrismaClient, 'profile' | 'scanReport'>;

export async function persistScanReport(
  report: SecurityReportDraft,
  dependencies: {
    getSession: () => Promise<ScanSession | null>;
    getPrisma: () => ScanReportStore;
  },
): Promise<ScanPersistenceStatus> {
  let session: ScanSession | null;
  try {
    session = await dependencies.getSession();
  } catch {
    console.error('Scan session verification failed; report was not persisted.');
    return 'failed';
  }

  if (!session) return 'guest';

  try {
    const prisma = dependencies.getPrisma();
    const profile = await prisma.profile.findUnique({
      where: { authUserId: session.user.id },
      select: { id: true },
    });

    if (!profile) {
      console.error('Authenticated scan has no linked profile; report was not persisted.');
      return 'failed';
    }

    await prisma.scanReport.create({
      data: {
        userId: profile.id,
        scanType: report.scanType,
        riskLevel: report.riskLevel,
        status: report.status,
        explanation: report.explanation,
        findings: report.findings.map((finding) => ({
          indicator: finding.indicator,
          evidence: finding.evidence,
          severity: finding.severity,
          ...(finding.source ? { source: finding.source } : {}),
        })),
        recommendations: [...report.recommendations],
        ...(report.findings.length > 0
          ? {
              threatIndicators: {
                create: report.findings.map((finding) => ({
                  type: finding.source ?? finding.indicator,
                  value: finding.indicator,
                  evidence: finding.evidence,
                  confidence: report.confidence ?? null,
                })),
              },
            }
          : {}),
      },
      select: { id: true },
    });

    return 'saved';
  } catch {
    console.error('Scan report persistence failed.');
    return 'failed';
  }
}
