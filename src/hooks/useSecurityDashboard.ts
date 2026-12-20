import { useCallback, useEffect, useMemo, useState } from 'react';
import { INITIAL_DEMO_HISTORY } from '@/src/data/demoSamples';
import {
  AnalysisApiError,
  analyzeThreat,
  fetchHealthStatus,
  makeHistorySafeReport,
} from '@/src/services/threatAnalysisService';
import type {
  AnalysisMode,
  AppSettings,
  DashboardSection,
  ScanCategory,
  ThreatReport,
} from '@/src/types/security';

const SETTINGS_STORAGE_KEY = 'aegis_one_settings_v1';
const HISTORY_STORAGE_KEY = 'aegis_one_history_v1';

const DEFAULT_SETTINGS: AppSettings = {
  preferDemoMode: false,
  autoSaveHistory: true,
  includeSampleHistory: true,
  strictUrlVerification: true,
  analystName: 'Elena Vance',
  organizationName: 'Northbridge Security',
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialHistory(includeSamples: boolean): ThreatReport[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ThreatReport[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage read issues
  }
  return includeSamples ? INITIAL_DEMO_HISTORY : [];
}

export function useSecurityDashboard() {
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);
  const [userHistory, setUserHistory] = useState<ThreatReport[]>(() =>
    loadInitialHistory(loadInitialSettings().includeSampleHistory)
  );
  const [backendAvailable, setBackendAvailable] = useState<boolean>(false);
  const [healthChecked, setHealthChecked] = useState<boolean>(false);

  const [selectedReport, setSelectedReport] = useState<ThreatReport | null>(null);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    fetchHealthStatus().then((status) => {
      if (!mounted) return;
      setBackendAvailable(status.backendAvailable);
      setHealthChecked(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(userHistory));
    } catch {
      // ignore storage errors
    }
  }, [userHistory]);

  const effectiveMode: AnalysisMode = useMemo(() => {
    if (settings.preferDemoMode) {
      return 'demo';
    }
    return 'live';
  }, [settings.preferDemoMode]);

  const visibleHistory = useMemo(() => {
    if (settings.includeSampleHistory) {
      return userHistory;
    }
    return userHistory.filter((item) => !item.isDemoRecord);
  }, [userHistory, settings.includeSampleHistory]);

  const stats = useMemo(() => {
    const totalScans = visibleHistory.length;
    const threatsDetected = visibleHistory.filter(
      (item) => item.riskLevel === 'HIGH' || item.riskLevel === 'MEDIUM'
    ).length;
    const safeScans = visibleHistory.filter((item) => item.riskLevel === 'SAFE').length;
    const unverifiedScans = visibleHistory.filter((item) => item.riskLevel === 'UNKNOWN').length;
    const userOnlyCount = visibleHistory.filter((item) => !item.isDemoRecord).length;
    return {
      totalScans,
      threatsDetected,
      safeScans,
      unverifiedScans,
      userOnlyCount,
      includesDemoSamples: visibleHistory.some((item) => item.isDemoRecord),
    };
  }, [visibleHistory]);

  const notifications = useMemo(() => {
    return visibleHistory
      .filter(
        (item) =>
          !item.isDemoRecord &&
          (item.riskLevel === 'HIGH' || item.riskLevel === 'MEDIUM') &&
          !dismissedAlertIds.includes(item.id)
      )
      .slice(0, 5);
  }, [visibleHistory, dismissedAlertIds]);

  const dismissNotification = useCallback((id: string) => {
    setDismissedAlertIds((prev) => [...prev, id]);
  }, []);

  const clearAllNotifications = useCallback(() => {
    setDismissedAlertIds(visibleHistory.map((item) => item.id));
  }, [visibleHistory]);

  const runScan = useCallback(
    async (
      category: ScanCategory,
      input: string,
      options?: { persistHistory?: boolean },
    ): Promise<ThreatReport> => {
      const report = await analyzeThreat({
        category,
        input,
        mode: effectiveMode,
      });
      if (settings.autoSaveHistory && options?.persistHistory !== false) {
        setUserHistory((prev) => [makeHistorySafeReport(report), ...prev].slice(0, 50));
      }
      return report;
    },
    [effectiveMode, settings.autoSaveHistory]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.includeSampleHistory === true) {
        setUserHistory((curr) => {
          const existingIds = new Set(curr.map((item) => item.id));
          const missingDemos = INITIAL_DEMO_HISTORY.filter((d) => !existingIds.has(d.id));
          return [...curr, ...missingDemos];
        });
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setUserHistory([]);
  }, []);

  const restoreDemoSamples = useCallback(() => {
    setUserHistory((prev) => {
      const nonDemo = prev.filter((item) => !item.isDemoRecord);
      return [...nonDemo, ...INITIAL_DEMO_HISTORY];
    });
    setSettings((prev) => ({ ...prev, includeSampleHistory: true }));
  }, []);

  const navigateTo = useCallback((section: DashboardSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  }, []);

  return {
    activeSection,
    navigateTo,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    globalSearch,
    setGlobalSearch,
    settings,
    updateSettings,
    effectiveMode,
    backendAvailable,
    healthChecked,
    visibleHistory,
    stats,
    notifications,
    dismissNotification,
    clearAllNotifications,
    runScan,
    clearHistory,
    restoreDemoSamples,
    selectedReport,
    setSelectedReport,
    isApiError: (err: unknown): err is AnalysisApiError => err instanceof AnalysisApiError,
  };
}
