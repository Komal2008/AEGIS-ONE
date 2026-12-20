import { ArrowLeft, FlaskConical, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import type { AnalysisMode } from '@/src/types/security';

interface GuestWorkspaceNavbarProps {
  mode: AnalysisMode;
  onBackToTools: () => void;
  onToggleMode: () => void;
}

export function GuestWorkspaceNavbar({
  mode,
  onBackToTools,
  onToggleMode,
}: GuestWorkspaceNavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[.08] bg-[#071425]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1160px] flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7 lg:px-10">
        <div className="flex items-center gap-3">
          <BrandLogo collapsed variant="inverse" />
          <div>
            <p className="font-heading text-sm font-bold tracking-[.02em] text-white">AEGIS ONE</p>
            <p className="mt-1 font-mono text-[9px] tracking-[.2em] text-white/45">
              GUEST WORKSPACE
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#20A890]/25 bg-[#20A890]/[.08] px-3 text-[11px] font-medium text-[#8BE4D1]">
            <span className="size-1.5 rounded-full bg-[#20A890]" aria-hidden="true" />
            Guest Access
          </span>
          <button
            type="button"
            onClick={onToggleMode}
            className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[.035] px-3 font-mono text-[9px] tracking-[.08em] text-white/65 transition-colors hover:border-[#20A890]/30 hover:bg-[#20A890]/[.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
          >
            {mode === 'live' ? (
              <FlaskConical className="size-3.5 text-[#FFE65A]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-3.5 text-[#8BE4D1]" aria-hidden="true" />
            )}
            {mode === 'live' ? 'SWITCH TO DEMO' : 'USE LIVE ANALYSIS'}
          </button>
          <button
            type="button"
            onClick={onBackToTools}
            className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-3.5 text-[11px] font-medium text-white/75 transition-colors hover:border-white/20 hover:bg-white/[.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to Security Tools
          </button>
        </div>
      </div>
    </header>
  );
}
