import { cn } from '@/lib/utils';

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
  variant?: 'default' | 'inverse';
}

export function BrandLogo({
  collapsed = false,
  className,
  variant = 'default',
}: BrandLogoProps) {
  return (
    <div className={cn('flex items-center gap-3 select-none', className)}>
      <div
        className={cn(
          'relative flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs',
          variant === 'inverse'
            ? 'border border-white/10 bg-white/[.07]'
            : 'bg-[#142D4E]'
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.75L4.75 5.95V11.6C4.75 16.35 7.84 20.67 12 22C16.16 20.67 19.25 16.35 19.25 11.6V5.95L12 2.75Z"
            stroke="#FFE65A"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M9.25 12.1L11.15 14L15 10.1"
            stroke="#FF7100"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'font-heading text-base font-bold tracking-tight whitespace-nowrap',
              variant === 'inverse' ? 'text-white' : 'text-[#142D4E]'
            )}
          >
            AEGIS ONE
          </span>
          <span
            className={cn(
              'mt-0.5 text-[11px] font-medium whitespace-nowrap',
              variant === 'inverse' ? 'text-white/45' : 'text-[#718096]'
            )}
          >
            Threat Protection
          </span>
        </div>
      )}
    </div>
  );
}
