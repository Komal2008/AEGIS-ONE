import {
  ChevronLeft,
  ChevronRight,
  History,
  LayoutDashboard,
  Link2,
  MailWarning,
  PhoneCall,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { DashboardSection } from '@/src/types/security';
import { cn } from '@/lib/utils';

interface SidebarProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export const NAV_ITEMS: {
  id: DashboardSection;
  label: string;
  Icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'message-scanner', label: 'Message & Email Scanner', Icon: MailWarning },
  { id: 'url-scanner', label: 'URL Scanner', Icon: Link2 },
  { id: 'call-analyzer', label: 'Call Scam Analyzer', Icon: PhoneCall },
  { id: 'history', label: 'Security History', Icon: History },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

function NavList({
  activeSection,
  onSelectSection,
  collapsed,
  drawer = false,
}: {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  collapsed: boolean;
  drawer?: boolean;
}) {
  return (
    <nav
      aria-label="Primary navigation"
      className="relative flex flex-1 flex-col gap-1 px-3 py-6 before:absolute before:top-8 before:bottom-8 before:left-6 before:w-px before:bg-[#E9E7DC]"
    >
      {NAV_ITEMS.map(({ id, label, Icon }) => {
        const isActive = activeSection === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectSection(id)}
            title={collapsed ? label : undefined}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'group relative grid min-h-12 w-full grid-cols-[24px_minmax(0,1fr)] items-center gap-x-2 rounded-2xl py-2 text-left text-sm font-medium transition-[background-color,color,box-shadow] duration-200 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7100] focus-visible:ring-offset-2',
              isActive
                ? 'bg-[#FFF7D6] text-[#142D4E] shadow-[inset_0_0_0_1px_rgba(255,113,0,0.12)]'
                : 'text-[#718096] hover:bg-[#FAF7EB] hover:text-[#142D4E]',
              collapsed && 'lg:grid-cols-[24px_minmax(0,1fr)]'
            )}
          >
            <span className="relative z-10 flex size-6 items-center justify-center bg-white/80">
              <span
                className={cn(
                  'block rounded-full transition-[width,height,background-color,box-shadow] duration-200',
                  isActive
                    ? 'size-2.5 bg-[#FF7100] shadow-[0_0_12px_rgba(255,113,0,0.65)]'
                    : 'size-1.5 bg-[#C7CDD4] group-hover:bg-[#20A890]'
                )}
                aria-hidden="true"
              />
            </span>
            <span className="flex min-w-0 items-center gap-3">
              <Icon
                className={cn(
                  'size-[18px] shrink-0 transition-[transform,color] duration-200 group-hover:translate-x-0.5',
                  isActive ? 'text-[#FF7100]' : 'text-[#8A96A5] group-hover:text-[#142D4E]'
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  'truncate',
                  collapsed ? 'hidden' : drawer ? 'inline' : 'hidden lg:inline'
                )}
              >
                {label}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}

function SidebarBrand({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  return (
    <div
      className={cn(
        'flex min-h-[88px] shrink-0 items-center border-b border-[#E9E7DC] px-5',
        collapsed ? 'justify-center px-0' : 'justify-between'
      )}
    >
      <div className="hidden lg:block">
        <BrandLogo collapsed={collapsed} />
      </div>
      <div className="lg:hidden">
        <BrandLogo collapsed />
      </div>
      {!collapsed && (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Collapse sidebar"
          className="hidden size-8 shrink-0 items-center justify-center rounded-xl text-[#718096] transition-colors hover:bg-[#FAF7EB] hover:text-[#142D4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7100] lg:flex"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function SidebarFooter({
  collapsed,
  onToggleCollapse,
  drawer = false,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  drawer?: boolean;
}) {
  return (
    <div className="mt-auto border-t border-[#E9E7DC] px-4 py-4">
      <div className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}>
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#20A890]/10 text-[#20A890]',
            collapsed && 'lg:hidden'
          )}
        >
          <ShieldCheck className="size-4" aria-hidden="true" />
        </span>
        <div
          className={cn(
            'min-w-0',
            drawer ? 'block' : 'hidden lg:block',
            collapsed && !drawer && 'lg:hidden'
          )}
        >
          <div>
            <p className="text-xs font-semibold text-[#142D4E]">Protected workspace</p>
            <p className="mt-0.5 text-[10px] text-[#718096]">AEGIS ONE security active</p>
          </div>
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="hidden size-8 items-center justify-center rounded-xl text-[#718096] transition-colors hover:bg-[#FAF7EB] hover:text-[#142D4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7100] lg:flex"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileOpenChange,
}: SidebarProps) {
  return (
    <>
      <aside
        className={cn(
          'fixed inset-y-4 left-4 z-40 hidden flex-col overflow-y-auto rounded-[26px] border border-[#E9E7DC] bg-white shadow-[0_14px_44px_rgba(20,45,78,0.08)] md:flex',
          'w-[84px] transition-[width] duration-200 ease-out lg:w-[280px]',
          collapsed && 'lg:w-[84px]'
        )}
      >
        <SidebarBrand collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
        <NavList
          activeSection={activeSection}
          onSelectSection={onSelectSection}
          collapsed={collapsed}
        />
        <SidebarFooter collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
      </aside>

      <div
        aria-hidden="true"
        className={cn(
          'hidden w-[112px] shrink-0 transition-[width] duration-200 ease-out md:block',
          !collapsed && 'lg:w-[312px]'
        )}
      />

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="w-[284px] border-r border-[#E9E7DC] bg-white p-0 shadow-[0_14px_44px_rgba(20,45,78,0.12)]"
        >
          <SheetHeader className="flex min-h-[88px] flex-row items-center border-b border-[#E9E7DC] px-5">
            <SheetTitle className="sr-only">AEGIS ONE Navigation</SheetTitle>
            <BrandLogo />
          </SheetHeader>
          <NavList
            activeSection={activeSection}
            onSelectSection={onSelectSection}
            collapsed={false}
            drawer
          />
          <SidebarFooter collapsed={false} onToggleCollapse={onToggleCollapse} drawer />
        </SheetContent>
      </Sheet>
    </>
  );
}
