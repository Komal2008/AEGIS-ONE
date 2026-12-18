import { useEffect, useState } from 'react';
import {
  Bell,
  ChevronRight,
  FlaskConical,
  History,
  Menu,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import { RiskBadge } from '@/src/components/ui/RiskBadge';
import type { AnalysisMode, DashboardSection, ThreatReport } from '@/src/types/security';
import { formatCategoryLabel, formatTimestamp } from '@/src/utils/formatters';
import { cn } from '@/lib/utils';

const primaryNavigation: { id: 'home' | 'security-tools' | 'how-it-works' | 'about'; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'security-tools', label: 'Security Tools' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'about', label: 'About' },
];

type HomeAnchor = (typeof primaryNavigation)[number]['id'];
type PageAnchor = HomeAnchor | 'security-history';

interface HeaderProps {
  activeSection: DashboardSection;
  onNavigate: (section: DashboardSection) => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  effectiveMode: AnalysisMode;
  notifications: ThreatReport[];
  onInspectReport: (report: ThreatReport) => void;
  onClearNotifications: () => void;
  onToggleDemoMode: () => void;
  geminiConfigured: boolean;
  onGetProtected: () => void;
}

function NavigationLinks({
  activeAnchor,
  onNavigateAnchor,
  mobile = false,
}: {
  activeAnchor: HomeAnchor | null;
  onNavigateAnchor: (anchor: HomeAnchor) => void;
  mobile?: boolean;
}) {
  return (
    <>
      {primaryNavigation.map(({ id, label }) => {
        const active = activeAnchor === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigateAnchor(id)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              mobile
                ? 'flex w-full items-center justify-between rounded-xl px-3 py-3.5 text-left text-sm font-medium transition-colors'
                : 'relative whitespace-nowrap px-1 py-2 text-[13px] font-medium transition-colors',
              active
                ? mobile
                  ? 'bg-white/[.08] text-white'
                  : 'text-white'
                : mobile
                  ? 'text-white/60 hover:bg-white/[.05] hover:text-white'
                  : 'text-white/55 hover:text-white'
            )}
          >
            <span>{label}</span>
            {mobile && <ChevronRight className="size-4 text-white/30" aria-hidden="true" />}
            {!mobile && active && (
              <span className="absolute inset-x-1 -bottom-[14px] h-[2px] rounded-full bg-[#FF7100] shadow-[0_0_12px_rgba(255,113,0,.7)]" />
            )}
          </button>
        );
      })}
    </>
  );
}

export function Header({
  activeSection,
  onNavigate,
  mobileOpen,
  onMobileOpenChange,
  effectiveMode,
  notifications,
  onInspectReport,
  onClearNotifications,
  onToggleDemoMode,
  geminiConfigured,
  onGetProtected,
}: HeaderProps) {
  const handleModeClick = () => {
    if (geminiConfigured) onToggleDemoMode();
    else onNavigate('settings');
  };

  const [activeAnchor, setActiveAnchor] = useState<HomeAnchor | null>('home');
  const [pendingAnchor, setPendingAnchor] = useState<PageAnchor | null>(null);

  useEffect(() => {
    if (activeSection !== 'overview') {
      setActiveAnchor(null);
      return;
    }

    const updateActiveAnchor = () => {
      const marker = window.innerHeight * 0.28;
      let nextAnchor: HomeAnchor = 'home';
      for (const id of ['security-tools', 'how-it-works', 'about'] as const) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= marker) nextAnchor = id;
      }
      setActiveAnchor(nextAnchor);
    };

    window.addEventListener('scroll', updateActiveAnchor, { passive: true });
    updateActiveAnchor();
    return () => window.removeEventListener('scroll', updateActiveAnchor);
  }, [activeSection]);

  useEffect(() => {
    if (activeSection !== 'overview' || !pendingAnchor) return;
    const frame = window.requestAnimationFrame(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth';
      document.getElementById(pendingAnchor)?.scrollIntoView({ behavior, block: 'start' });
      if (pendingAnchor !== 'security-history') setActiveAnchor(pendingAnchor);
      setPendingAnchor(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeSection, pendingAnchor]);

  const navigateToAnchor = (anchor: PageAnchor) => {
    onMobileOpenChange(false);
    if (activeSection !== 'overview') {
      setPendingAnchor(anchor);
      onNavigate('overview');
      return;
    }
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    document.getElementById(anchor)?.scrollIntoView({ behavior, block: 'start' });
    if (anchor !== 'security-history') setActiveAnchor(anchor);
  };

  return (
    <header className="sticky top-0 z-50 h-[84px] bg-[#071425] px-3 pt-3 text-white sm:h-[92px] sm:px-6 sm:pt-4">
      <div className="aegis-floating-nav relative mx-auto flex h-[60px] max-w-[1380px] items-center justify-between gap-3 rounded-full border border-white/[.1] bg-[#0A1B2C]/80 px-4 shadow-[0_14px_44px_rgba(0,0,0,.22)] backdrop-blur-2xl sm:h-[68px] sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigateToAnchor('home')}
          aria-label="AEGIS ONE home"
          className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
        >
          <BrandLogo variant="inverse" />
        </button>

        <nav
          aria-label="Main navigation"
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 xl:flex"
        >
          <NavigationLinks
            activeAnchor={activeAnchor}
            onNavigateAnchor={navigateToAnchor}
          />
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Security alerts and notifications"
              className="relative flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white/65 transition-colors hover:border-white/20 hover:bg-white/[.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              <Bell className="size-4" aria-hidden="true" />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF7100] px-1 text-[9px] font-bold text-white tabular-nums">
                  {notifications.length}
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-80 border border-[#E9E7DC] bg-white p-1.5 text-[#263449]"
            >
              <DropdownMenuGroup>
                <div className="flex items-center justify-between px-2 py-1.5">
                  <DropdownMenuLabel className="p-0 text-xs font-semibold text-[#142D4E]">
                    Threat alerts
                  </DropdownMenuLabel>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearNotifications}
                      className="text-xs font-medium text-[#FF7100] hover:underline"
                    >
                      Dismiss all
                    </button>
                  )}
                </div>
              </DropdownMenuGroup>
              <DropdownMenuSeparator className="bg-[#E9E7DC]" />
              {notifications.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-[#718096]">
                  No unread threat alerts.
                </div>
              ) : (
                <div className="flex max-h-72 flex-col gap-1 overflow-y-auto py-1">
                  {notifications.map((alert) => (
                    <DropdownMenuItem
                      key={alert.id}
                      onClick={() => onInspectReport(alert)}
                      className="flex cursor-pointer flex-col items-start gap-1 rounded-lg p-2.5 hover:bg-[#FFFDF5] focus:bg-[#FFFDF5]"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <RiskBadge level={alert.riskLevel} />
                        <span className="text-[11px] tabular-nums text-[#718096]">
                          {formatTimestamp(alert.timestamp)}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs font-medium text-[#142D4E]">
                        {formatCategoryLabel(alert.category)} · {alert.inputPreview}
                      </p>
                    </DropdownMenuItem>
                  ))}
                </div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={onGetProtected}
            className="hidden h-9 items-center gap-2 rounded-full bg-[#FF7100] px-4 text-xs font-semibold text-white shadow-[0_4px_18px_rgba(255,113,0,.2)] transition-all hover:-translate-y-0.5 hover:bg-[#FF8425] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071425] sm:flex"
          >
            Get Protected
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onMobileOpenChange(true)}
            aria-label="Open navigation menu"
            className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white transition-colors hover:bg-white/[.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A] xl:hidden"
          >
            <Menu className="size-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="right"
          className="w-[min(88vw,360px)] gap-0 border-l border-white/10 bg-[#071425] p-0 text-white"
        >
          <SheetHeader className="flex min-h-[76px] flex-row items-center border-b border-white/[.08] bg-[#0B1A2C] px-5">
            <SheetTitle className="sr-only">AEGIS ONE navigation</SheetTitle>
            <BrandLogo variant="inverse" />
          </SheetHeader>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-4 py-6">
            <NavigationLinks
              activeAnchor={activeAnchor}
              onNavigateAnchor={navigateToAnchor}
              mobile
            />
            <div className="my-3 border-t border-white/[.08]" />
            <button
              type="button"
              onClick={() => navigateToAnchor('security-history')}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-white/60 transition-colors hover:bg-white/[.05] hover:text-white"
            >
              <History className="size-4" />
              Security History
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-white/60 transition-colors hover:bg-white/[.05] hover:text-white"
            >
              <Settings className="size-4" />
              Settings
            </button>
            <button
              type="button"
              onClick={handleModeClick}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-white/60 transition-colors hover:bg-white/[.05] hover:text-white"
            >
              {effectiveMode === 'live' ? (
                <ShieldCheck className="size-4 text-[#20A890]" />
              ) : (
                <FlaskConical className="size-4 text-[#FFE65A]" />
              )}
              {effectiveMode === 'live' ? 'Live AI active' : 'Demo mode active'}
            </button>
          </nav>
          <div className="mt-auto border-t border-white/[.08] p-5">
            <button
              type="button"
              onClick={() => {
                onMobileOpenChange(false);
                onGetProtected();
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF7100] text-sm font-semibold text-white transition-colors hover:bg-[#FF8425]"
            >
              Get Protected
              <ChevronRight className="size-4" />
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
