import {
  ArrowRight,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { BrandLogo } from '@/src/components/ui/BrandLogo';

type AuthMode = 'sign-in' | 'register';
type ModalPurpose = 'entry' | 'save-report';

interface GetProtectedModalProps {
  open: boolean;
  purpose: ModalPurpose;
  onOpenChange: (open: boolean) => void;
  onChooseAuth: (mode: AuthMode) => void;
  onContinueAsGuest: () => void;
}

export function GetProtectedModal({
  open,
  purpose,
  onOpenChange,
  onChooseAuth,
  onContinueAsGuest,
}: GetProtectedModalProps) {
  const isSavePrompt = purpose === 'save-report';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-[#030B15]/75 backdrop-blur-md"
        className="block max-h-[calc(100dvh-2rem)] max-w-[calc(100%-1.5rem)] overflow-y-auto rounded-[26px] border border-white/10 bg-[#0A1B2C]/95 p-5 text-white shadow-[0_30px_100px_rgba(0,0,0,.55)] backdrop-blur-2xl sm:max-w-[620px] sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <BrandLogo variant="inverse" />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close dialog"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white/65 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <DialogHeader className="mt-7 gap-2">
          <DialogTitle className="font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl">
            {isSavePrompt ? 'Keep this report close.' : 'Welcome to AEGIS ONE'}
          </DialogTitle>
          <DialogDescription className="max-w-[480px] text-sm leading-6 text-white/60">
            {isSavePrompt
              ? 'Create an account to save this report and revisit it from your personal security history.'
              : 'Choose how you want to protect your digital world.'}
          </DialogDescription>
        </DialogHeader>

        {isSavePrompt ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onChooseAuth('register')}
              className="group flex min-h-14 items-center justify-between gap-3 rounded-xl bg-[#FF7100] px-4 text-left text-sm font-semibold text-white shadow-[0_8px_24px_rgba(255,113,0,.18)] transition-all hover:-translate-y-0.5 hover:bg-[#FF8425] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              Create Account
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onChooseAuth('sign-in')}
              className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.04] px-4 text-sm font-semibold text-white/85 transition-colors hover:bg-white/[.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="text-center text-xs text-white/45 transition-colors hover:text-white/75 focus-visible:outline-none focus-visible:underline sm:col-span-2"
            >
              Maybe later
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-3">
            <article className="rounded-2xl border border-white/[.12] bg-white/[.045] p-4 transition-colors hover:border-[#FF7100]/45 hover:bg-white/[.065] sm:p-5">
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#FF7100]/25 bg-[#FF7100]/10 text-[#FF9A4A]">
                  <UserRound className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif text-xl font-medium text-white">
                    Sign In / Create Account
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-white/55 sm:text-sm">
                    Save security reports, access your personal security history, and manage your digital protection.
                  </p>
                  <button
                    type="button"
                    onClick={() => onChooseAuth('sign-in')}
                    className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#FF7100] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#FF8425] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                  >
                    Sign In
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>

            <article className="rounded-2xl border border-white/[.12] bg-white/[.035] p-4 transition-colors hover:border-[#20A890]/45 hover:bg-white/[.055] sm:p-5">
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#20A890]/25 bg-[#20A890]/10 text-[#6FE0C9]">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif text-xl font-medium text-white">Continue as Guest</h3>
                  <p className="mt-1 text-xs leading-5 text-white/55 sm:text-sm">
                    Explore all security scanners without creating an account.
                  </p>
                  <button
                    type="button"
                    onClick={onContinueAsGuest}
                    className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[.04] px-4 text-xs font-semibold text-white/85 transition-colors hover:border-[#20A890]/45 hover:bg-[#20A890]/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                  >
                    Continue as Guest
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          </div>
        )}

        <p className="mt-6 text-center font-mono text-[9px] tracking-[.18em] text-white/35">
          YOUR SECURITY. YOUR CHOICE. YOUR CONTROL.
        </p>
      </DialogContent>
    </Dialog>
  );
}
