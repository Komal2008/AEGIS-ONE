import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ScannerErrorBannerProps {
  message: string;
  showDemoSwitch?: boolean;
  onSwitchToDemo?: () => void;
}

export function ScannerErrorBanner({
  message,
  showDemoSwitch = false,
  onSwitchToDemo,
}: ScannerErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-[#D92D20]/30 bg-[#D92D20]/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between animate-aegis-enter"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#B42318]" aria-hidden="true" />
        <div>
          <p className="font-heading text-sm font-semibold text-[#142D4E]">
            Unable to complete analysis
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#263449]">{message}</p>
        </div>
      </div>
      {showDemoSwitch && onSwitchToDemo && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onSwitchToDemo}
          className="shrink-0 rounded-xl border-[#142D4E]/20 bg-white text-xs font-semibold text-[#142D4E] hover:bg-[#FFE65A]/40 cursor-pointer"
        >
          Switch to Demo Mode
        </Button>
      )}
    </div>
  );
}
