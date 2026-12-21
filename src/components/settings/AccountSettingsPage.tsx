import { useState } from 'react';
import { ArrowLeft, BadgeCheck, LoaderCircle, MailCheck, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import type { AuthenticatedUser } from '@/src/services/authService';

interface AccountSettingsPageProps {
  user: AuthenticatedUser;
  onBack: () => void;
  onResendVerification: () => Promise<void>;
}

export function AccountSettingsPage({
  user,
  onBack,
  onResendVerification,
}: AccountSettingsPageProps) {
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resendVerification = async () => {
    setIsSending(true);
    setMessage(null);
    setError(null);
    try {
      await onResendVerification();
      setMessage('If this address still needs verification, a new link has been sent.');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The verification email could not be sent.',
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#071425] px-4 py-6 text-white sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto w-full max-w-[820px]">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
          <BrandLogo variant="inverse" />
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm text-white/75 transition-colors hover:bg-white/[.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Workspace
          </button>
        </header>

        <section className="mt-8 rounded-2xl border border-white/10 bg-[#0C1C30]/80 p-5 shadow-[0_18px_48px_rgba(0,0,0,.2)] sm:p-8">
          <p className="font-mono text-[10px] tracking-[.2em] text-[#8BE4D1]">ACCOUNT SETTINGS</p>
          <h1 className="mt-3 font-heading text-3xl font-semibold text-[#FFFDF5]">Profile information</h1>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#071425]/50 p-4">
              <dt className="text-xs font-medium text-white/55">Full name</dt>
              <dd className="mt-1 break-words text-sm font-semibold text-white">{user.name}</dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#071425]/50 p-4">
              <dt className="text-xs font-medium text-white/55">Email address</dt>
              <dd className="mt-1 break-all text-sm font-semibold text-white">{user.email}</dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-white/10 bg-[#071425]/50 p-4">
            <div className="flex items-start gap-3">
              {user.emailVerified
                ? <BadgeCheck className="mt-0.5 size-5 shrink-0 text-[#20A890]" aria-hidden="true" />
                : <ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#FF9A4A]" aria-hidden="true" />}
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Email {user.emailVerified ? 'verified' : 'not verified'}
                </h2>
                <p className="mt-1 text-sm leading-6 text-white/60">
                  {user.emailVerified
                    ? 'Your account email address has been verified.'
                    : 'You can use your account now. Verify your email to confirm ownership and help secure account recovery.'}
                </p>
              </div>
            </div>
            {!user.emailVerified && (
              <button
                type="button"
                onClick={() => void resendVerification()}
                disabled={isSending}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#20A890]/30 px-4 text-sm font-semibold text-[#8BE4D1] transition-colors hover:bg-[#20A890]/[.08] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
              >
                {isSending
                  ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  : <MailCheck className="size-4" aria-hidden="true" />}
                Send verification email
              </button>
            )}
            {message && <p role="status" className="mt-3 text-sm text-[#8BE4D1]">{message}</p>}
            {error && <p role="alert" className="mt-3 text-sm text-[#FFB3AA]">{error}</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
