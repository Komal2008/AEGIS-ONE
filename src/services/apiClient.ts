import type { SecurityApiReport, SecurityScanType } from '@/src/types/security';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
function getDefaultApiBaseUrl(): string {
  if (typeof window === 'undefined') {
    return import.meta.env.DEV ? 'http://localhost:4000' : '';
  }

  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://${hostname}:4000`;
  }

  return import.meta.env.DEV ? 'http://localhost:4000' : '';
}

export const API_BASE_URL = (configuredApiBaseUrl || getDefaultApiBaseUrl()).replace(/\/+$/, '');
const requestTimeoutMs = 35_000;

export class SecurityApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'SecurityApiError';
  }
}

async function requestReport(
  scanType: SecurityScanType,
  body: Record<string, string>,
): Promise<SecurityApiReport> {
  const endpoint = `/api/analyze/${scanType.toLowerCase()}`;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), requestTimeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new SecurityApiError(
        response.ok
          ? 'The analysis service returned an invalid response.'
          : 'The analysis service could not complete the request.',
        response.status,
        'INVALID_API_RESPONSE',
      );
    }

    if (!isSecurityApiReport(payload) || payload.scanType !== scanType) {
      throw new SecurityApiError(
        'The analysis service returned an unexpected report format.',
        response.status,
        'INVALID_API_RESPONSE',
      );
    }

    if (payload.status === 'FAILED') {
      return payload;
    }

    if (!response.ok) {
      throw new SecurityApiError(
        payload.error || payload.explanation || 'The analysis could not be completed.',
        response.status,
        payload.code || 'ANALYSIS_FAILED',
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof SecurityApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new SecurityApiError(
        'The analysis request timed out. Please try again.',
        0,
        'REQUEST_TIMEOUT',
      );
    }
    throw new SecurityApiError(
      'The analysis service is unavailable. Check the backend connection and try again.',
      0,
      'BACKEND_UNAVAILABLE',
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function isSecurityApiReport(value: unknown): value is SecurityApiReport {
  if (!isRecord(value)) return false;
  const validRisk =
    value.riskLevel === 'LOW' ||
    value.riskLevel === 'MEDIUM' ||
    value.riskLevel === 'HIGH' ||
    value.riskLevel === 'UNKNOWN';
  const validType =
    value.scanType === 'MESSAGE' ||
    value.scanType === 'URL' ||
    value.scanType === 'CALL';

  return (
    typeof value.reportId === 'string' &&
    validType &&
    validRisk &&
    (value.status === 'COMPLETED' || value.status === 'FAILED') &&
    typeof value.explanation === 'string' &&
    Array.isArray(value.findings) &&
    value.findings.every(isFinding) &&
    Array.isArray(value.recommendations) &&
    value.recommendations.every((item) => typeof item === 'string') &&
    isSourceStatus(value.sourceStatus) &&
    typeof value.createdAt === 'string' &&
    (value.error === undefined || typeof value.error === 'string') &&
    (value.code === undefined || typeof value.code === 'string') &&
    (value.persistenceStatus === undefined ||
      value.persistenceStatus === 'saved' ||
      value.persistenceStatus === 'failed' ||
      value.persistenceStatus === 'guest') &&
    (value.disclaimer === undefined || typeof value.disclaimer === 'string') &&
    (value.threatIntelligence === undefined || isRecord(value.threatIntelligence)) &&
    (value.aiAnalysis === undefined || isRecord(value.aiAnalysis)) &&
    (value.confidence === undefined ||
      (typeof value.confidence === 'number' &&
        Number.isFinite(value.confidence) &&
        value.confidence >= 0 &&
        value.confidence <= 1))
  );
}

function isFinding(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.indicator === 'string' &&
    typeof value.evidence === 'string' &&
    (value.severity === 'LOW' ||
      value.severity === 'MEDIUM' ||
      value.severity === 'HIGH') &&
    (value.source === undefined || typeof value.source === 'string')
  );
}

function isSourceStatus(value: unknown): value is SecurityApiReport['sourceStatus'] {
  if (!isRecord(value) || !isRecord(value.ai) || !isRecord(value.threatIntelligence)) {
    return false;
  }
  const validAi =
    value.ai.source === 'Groq' &&
    ['available', 'not_configured', 'unavailable', 'not_run'].includes(
      String(value.ai.status),
    );
  const validThreatIntel =
    (value.threatIntelligence.source === 'none' &&
      value.threatIntelligence.status === 'not_applicable') ||
    (value.threatIntelligence.source === 'URLhaus' &&
      ['match', 'no_match', 'unavailable', 'not_configured', 'not_run'].includes(
        String(value.threatIntelligence.status),
      ));
  return validAi && validThreatIntel;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const securityApi = {
  analyzeMessage(message: string) {
    return requestReport('MESSAGE', { message });
  },
  analyzeUrl(url: string) {
    return requestReport('URL', { url });
  },
  analyzeCall(transcript: string) {
    return requestReport('CALL', { transcript });
  },
  async checkHealth(): Promise<boolean> {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5_000);
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`, {
        signal: controller.signal,
      });
      if (!response.ok) return false;
      const payload: unknown = await response.json();
      return (
        isRecord(payload) &&
        payload.status === 'ok' &&
        payload.database === 'connected'
      );
    } catch {
      return false;
    } finally {
      window.clearTimeout(timeoutId);
    }
  },
};
