import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RiskLevel } from '@/src/types/security';
import { formatRiskLabel } from '@/src/utils/formatters';
import { cn } from '@/lib/utils';

interface RiskBadgeProps {
  level: RiskLevel;
  size?: 'sm' | 'md';
  className?: string;
}

const RISK_STYLES: Record<
  RiskLevel,
  {
    container: string;
    Icon: typeof CheckCircle2;
  }
> = {
  SAFE: {
    container: 'bg-[#20A890]/10 text-[#126E5E] border-[#20A890]/30',
    Icon: CheckCircle2,
  },
  LOW: {
    container: 'bg-[#20A890]/[.07] text-[#126E5E] border-[#20A890]/25',
    Icon: ShieldCheck,
  },
  MEDIUM: {
    container: 'bg-[#FFE65A]/45 text-[#8A4B00] border-[#D97706]/35',
    Icon: AlertTriangle,
  },
  HIGH: {
    container: 'bg-[#D92D20]/10 text-[#B42318] border-[#D92D20]/30',
    Icon: ShieldAlert,
  },
  UNKNOWN: {
    container: 'bg-[#64748B]/10 text-[#475569] border-[#64748B]/25',
    Icon: HelpCircle,
  },
};

export function RiskBadge({ level, size = 'sm', className }: RiskBadgeProps) {
  const { container, Icon } = RISK_STYLES[level];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap shrink-0',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
        container,
        className
      )}
    >
      <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} aria-hidden="true" />
      <span>{formatRiskLabel(level)}</span>
    </span>
  );
}
