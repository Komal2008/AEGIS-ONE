import { Shield } from 'lucide-react';

interface ScannerLoadingStateProps {
  title: string;
  subtitle: string;
}

export function ScannerLoadingState({ title, subtitle }: ScannerLoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[#E9E7DC] bg-white p-6 animate-aegis-enter"
    >
      <div className="flex items-center gap-3.5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE65A] text-[#142D4E]">
          <Shield className="size-5" aria-hidden="true" />
        </div>
        <div>
          <p className="font-heading text-sm font-bold text-[#142D4E]">{title}</p>
          <p className="mt-0.5 text-xs text-[#718096]">{subtitle}</p>
        </div>
      </div>

      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#FAF7EB]">
        <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#FFE65A] via-[#FF7100] to-[#FFE65A] animate-aegis-scan" />
      </div>
    </div>
  );
}
