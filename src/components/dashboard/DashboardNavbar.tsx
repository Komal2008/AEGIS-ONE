import { useState } from 'react';
import {
  Archive,
  Bell,
  ChevronDown,
  GitCompareArrows,
  LayoutDashboard,
  Menu,
  Moon,
  ScanSearch,
  ShieldCheck,
  Sun,
  X,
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
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import type { DashboardAnchor } from '@/src/types/dashboard';
import { cn } from '@/lib/utils';

const links = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'security-tools', label: 'Security Tools', Icon: ScanSearch },
  { id: 'threat-intelligence', label: 'Threat Intelligence', Icon: GitCompareArrows },
  { id: 'defense-assistant', label: 'Defense Assistant', Icon: ShieldCheck },
  { id: 'vault', label: 'Security Vault', Icon: Archive },
] satisfies { id: DashboardAnchor; label: string; Icon: typeof LayoutDashboard }[];

interface DashboardNavbarProps {
  email: string;
  userName?: string;
  isAuthenticated?: boolean;
  activeAnchor: DashboardAnchor;
  alertCount: number;
  theme: 'dark' | 'light';
  onNavigate: (anchor: DashboardAnchor) => void;
  onToggleTheme: () => void;
  onAccountSettings?: () => void;
  onSignOut: () => void;
}

export function DashboardNavbar({
  email,
  userName,
  isAuthenticated = false,
  activeAnchor,
  alertCount,
  theme,
  onNavigate,
  onToggleTheme,
  onAccountSettings,
  onSignOut,
}: DashboardNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const userLabel = userName?.trim() || email.split('@')[0].replace(/[._-]+/g, ' ');
  const initials = userLabel
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'D';

  const handleNavigate = (anchor: DashboardAnchor) => {
    setMobileOpen(false);
    onNavigate(anchor);
  };

  return (
    <>
      <header className="dashboard-navbar sticky top-0 z-50 border-b border-white/[.08] bg-[#071425]/95 text-white shadow-[0_8px_32px_rgba(0,0,0,.16)] backdrop-blur-xl">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-[68px] items-center justify-between gap-3">
          <div className="shrink-0">
            <span className="hidden sm:inline-flex">
              <BrandLogo variant="inverse" />
            </span>
            <span className="inline-flex items-center gap-2 sm:hidden">
              <BrandLogo collapsed variant="inverse" />
              <span className="font-heading text-sm font-bold tracking-tight text-white">AEGIS ONE</span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20A890]/25 bg-[#20A890]/[.07] px-2 py-1.5 text-[11px] font-medium text-[#8BE4D1] sm:hidden">
              <span className="size-1.5 rounded-full bg-[#20A890]" aria-hidden="true" />
              {isAuthenticated ? 'ACCOUNT' : 'DEMO'}
            </span>
            <span className="hidden items-center gap-1.5 rounded-full border border-[#20A890]/25 bg-[#20A890]/[.07] px-2.5 py-1.5 text-[11px] font-medium text-[#8BE4D1] sm:inline-flex">
              <span className="size-1.5 rounded-full bg-[#20A890]" aria-hidden="true" />
              {isAuthenticated ? 'Personal Workspace' : 'Demo Access'}
            </span>
            <button
              type="button"
              onClick={() => handleNavigate('vault')}
              aria-label={`Open Security Vault${alertCount ? `, ${alertCount} medium- or high-risk reports` : ''}`}
              className="relative flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white/70 transition-colors hover:border-white/20 hover:bg-white/[.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              <Bell className="size-[18px]" aria-hidden="true" />
              {alertCount > 0 && (
                <span className="absolute -right-1 -top-1 flex size-[18px] items-center justify-center rounded-full bg-[#FF7100] text-[10px] font-bold text-white tabular-nums">
                  {alertCount > 9 ? '9+' : alertCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="dashboard-theme-control flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white/75 transition-colors hover:border-white/20 hover:bg-white/[.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              {theme === 'dark'
                ? <Sun className="size-[18px]" aria-hidden="true" />
                : <Moon className="size-[18px]" aria-hidden="true" />}
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Open profile menu"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/10 bg-white/[.04] pl-1 pr-2 text-white/75 transition-colors hover:bg-white/[.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-[#142D4E] text-[11px] font-bold text-[#FFE65A]">
                  {initials}
                </span>
                <ChevronDown className="size-4" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-64 border border-[#E9E7DC] bg-white p-1.5 text-[#263449]"
              >
                <DropdownMenuGroup>
                  <div className="px-2 py-2">
                    <DropdownMenuLabel className="p-0">
                      <p className="text-xs font-semibold uppercase tracking-[.1em] text-[#20A890]">
                        {isAuthenticated ? 'Account Profile' : 'Demo Profile'}
                      </p>
                      <p className="mt-1 truncate text-sm font-semibold text-[#142D4E]">{userLabel}</p>
                      <p className="mt-1 truncate text-sm font-medium text-[#142D4E]">{email}</p>
                    </DropdownMenuLabel>
                  </div>
                </DropdownMenuGroup>
                <DropdownMenuSeparator className="bg-[#E9E7DC]" />
                <div className="px-2 py-2 text-xs leading-5 text-[#718096]">
                  {isAuthenticated
                    ? 'Your account workspace is protected by your authenticated session.'
                    : 'Session data stays in this tab. Passwords are never stored.'}
                </div>
                {isAuthenticated && (
                  <>
                    <DropdownMenuSeparator className="bg-[#E9E7DC]" />
                    <DropdownMenuItem
                      onClick={onAccountSettings}
                      className="cursor-pointer rounded-lg px-2 py-2 text-sm font-medium text-[#142D4E] focus:bg-[#20A890]/[.06]"
                    >
                      Account Settings
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator className="bg-[#E9E7DC]" />
                <DropdownMenuItem
                  onClick={onSignOut}
                  className="cursor-pointer rounded-lg px-2 py-2 text-sm font-medium text-[#B42318] focus:bg-[#D92D20]/[.06] focus:text-[#B42318]"
                >
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close dashboard navigation' : 'Open dashboard navigation'}
              className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white/75 transition-colors hover:bg-white/[.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A] xl:hidden"
            >
              {mobileOpen ? <X className="size-[18px]" /> : <Menu className="size-[18px]" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav aria-label="Mobile dashboard sections" className="border-t border-white/[.08] py-2 xl:hidden">
            {links.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-current={activeAnchor === id ? 'location' : undefined}
                onClick={() => handleNavigate(id)}
                className={cn(
                  'flex min-h-12 w-full items-center justify-between rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]',
                  activeAnchor === id
                    ? 'bg-white/[.07] font-semibold text-white'
                    : 'text-white/65 hover:bg-white/[.04] hover:text-white',
                )}
              >
                {label}
                {activeAnchor === id && <span className="size-1.5 rounded-full bg-[#FF7100]" />}
              </button>
            ))}
            <p className="px-3 pb-2 pt-1 text-xs text-[#8BE4D1] sm:hidden">
              {isAuthenticated ? 'Authenticated account' : 'Demo Access'}
            </p>
          </nav>
        )}
      </div>
      </header>

      <nav
        aria-label="Dashboard sections"
        className="dashboard-floating-nav fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-1.5 rounded-2xl border border-white/10 bg-[#0C1C30]/90 p-2 shadow-[0_18px_48px_rgba(0,0,0,.3)] backdrop-blur-xl xl:flex"
      >
        {links.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-current={activeAnchor === id ? 'location' : undefined}
            onClick={() => handleNavigate(id)}
            className={cn(
              'group relative flex size-12 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]',
              activeAnchor === id
                ? 'bg-[#FF7100]/15 text-[#FF9A4A]'
                : 'text-white/45 hover:bg-white/[.06] hover:text-white/85',
            )}
          >
            {activeAnchor === id && (
              <span className="absolute -left-2 h-5 w-0.5 rounded-full bg-[#FF7100] shadow-[0_0_12px_rgba(255,113,0,.55)]" />
            )}
            <Icon className="size-5 transition-transform group-hover:scale-105" aria-hidden="true" />
            <span className="pointer-events-none absolute right-[calc(100%+0.75rem)] whitespace-nowrap rounded-lg border border-white/10 bg-[#0C1C30] px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              {label}
            </span>
          </button>
        ))}
      </nav>
    </>
  );
}
