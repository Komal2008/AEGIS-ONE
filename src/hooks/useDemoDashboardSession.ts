import { useCallback, useState } from 'react';
import type { SavedReportStatus, SavedThreatReport } from '@/src/types/dashboard';
import type { ThreatReport } from '@/src/types/security';

const SESSION_KEY = 'aegis_one_demo_session_v1';
const SCANS_KEY = 'aegis_one_demo_scans_v1';
const VAULT_KEY = 'aegis_one_demo_vault_v1';
const MAX_SESSION_REPORTS = 100;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isThreatReport(value: unknown): value is ThreatReport {
  if (!value || typeof value !== 'object') return false;
  const report = value as Record<string, unknown>;
  return (
    typeof report.id === 'string' &&
    (report.category === 'message' || report.category === 'url' || report.category === 'call') &&
    typeof report.inputPreview === 'string' &&
    typeof report.rawInput === 'string' &&
    (report.riskLevel === 'SAFE' ||
      report.riskLevel === 'MEDIUM' ||
      report.riskLevel === 'HIGH' ||
      report.riskLevel === 'UNKNOWN') &&
    typeof report.summary === 'string' &&
    typeof report.explanation === 'string' &&
    Array.isArray(report.detectedIndicators) &&
    Array.isArray(report.recommendedActions) &&
    typeof report.timestamp === 'string' &&
    (report.mode === 'demo' || report.mode === 'live')
  );
}

function readSessionEmail(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session: unknown = JSON.parse(raw);
    if (!session || typeof session !== 'object') return null;
    const email = (session as Record<string, unknown>).email;
    return typeof email === 'string' && isValidEmail(email) ? email : null;
  } catch {
    return null;
  }
}

function readReports(key: string): ThreatReport[] {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return [];
    const reports: unknown = JSON.parse(raw);
    return Array.isArray(reports) ? reports.filter(isThreatReport) : [];
  } catch {
    return [];
  }
}

function readSavedReports(): SavedThreatReport[] {
  try {
    const raw = sessionStorage.getItem(VAULT_KEY);
    if (!raw) return [];
    const reports: unknown = JSON.parse(raw);
    if (!Array.isArray(reports)) return [];
    return reports.filter(isSavedThreatReport);
  } catch {
    return [];
  }
}

function isSavedThreatReport(value: unknown): value is SavedThreatReport {
  if (!value || typeof value !== 'object') return false;
  const report = value as Record<string, unknown>;
  return (
    isThreatReport(value) &&
    typeof report.vaultStatus === 'string' &&
    ['saved', 'reviewed', 'resolved'].includes(report.vaultStatus)
  );
}

export function useDemoDashboardSession() {
  const [email, setEmail] = useState<string | null>(readSessionEmail);
  const [scans, setScans] = useState<ThreatReport[]>(readReports.bind(null, SCANS_KEY));
  const [savedReports, setSavedReports] = useState<SavedThreatReport[]>(readSavedReports);
  const [storageError, setStorageError] = useState<string | null>(null);

  const startSession = useCallback(
    (rawEmail: string): { ok: boolean; error?: string } => {
      const normalizedEmail = rawEmail.trim().toLowerCase();
      if (!isValidEmail(normalizedEmail)) {
        return { ok: false, error: 'Enter a valid email address to continue with Demo Access.' };
      }

      try {
        if (email !== normalizedEmail) {
          sessionStorage.removeItem(SCANS_KEY);
          sessionStorage.removeItem(VAULT_KEY);
          setScans([]);
          setSavedReports([]);
        }
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email: normalizedEmail }));
        setEmail(normalizedEmail);
        setStorageError(null);
        return { ok: true };
      } catch {
        const error = 'Demo Access could not be stored in this browser session. Check browser storage settings and try again.';
        setStorageError(error);
        return { ok: false, error };
      }
    },
    [email],
  );

  const endSession = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SCANS_KEY);
      sessionStorage.removeItem(VAULT_KEY);
      setStorageError(null);
    } catch {
      setStorageError('The browser could not clear all Demo Access session data.');
    }
    setEmail(null);
    setScans([]);
    setSavedReports([]);
  }, []);

  const recordScan = useCallback(
    (report: ThreatReport): boolean => {
      if (!email) return false;
      const next = [report, ...scans].slice(0, MAX_SESSION_REPORTS);
      try {
        sessionStorage.setItem(SCANS_KEY, JSON.stringify(next));
        setScans(next);
        setStorageError(null);
        return true;
      } catch {
        setStorageError('This scan could not be stored in the current browser session.');
        return false;
      }
    },
    [email, scans],
  );

  const saveReport = useCallback(
    (report: ThreatReport): boolean => {
      if (!email) return false;
      if (savedReports.some((saved) => saved.id === report.id)) return true;

      const savedReport: SavedThreatReport = { ...report, vaultStatus: 'saved' };
      const next = [savedReport, ...savedReports].slice(0, MAX_SESSION_REPORTS);
      try {
        sessionStorage.setItem(VAULT_KEY, JSON.stringify(next));
        setSavedReports(next);
        setStorageError(null);
        return true;
      } catch {
        setStorageError('This report could not be saved to the current browser session.');
        return false;
      }
    },
    [email, savedReports],
  );

  const updateReportStatus = useCallback(
    (id: string, vaultStatus: SavedReportStatus): boolean => {
      const next = savedReports.map((report) =>
        report.id === id ? { ...report, vaultStatus } : report,
      );
      try {
        sessionStorage.setItem(VAULT_KEY, JSON.stringify(next));
        setSavedReports(next);
        setStorageError(null);
        return true;
      } catch {
        setStorageError('The report status could not be updated in the current browser session.');
        return false;
      }
    },
    [savedReports],
  );

  const deleteReport = useCallback(
    (id: string): boolean => {
      const next = savedReports.filter((report) => report.id !== id);
      try {
        sessionStorage.setItem(VAULT_KEY, JSON.stringify(next));
        setSavedReports(next);
        setStorageError(null);
        return true;
      } catch {
        setStorageError('The report could not be removed from the current browser session.');
        return false;
      }
    },
    [savedReports],
  );

  return {
    email,
    scans,
    savedReports,
    storageError,
    startSession,
    endSession,
    recordScan,
    saveReport,
    updateReportStatus,
    deleteReport,
  };
}
