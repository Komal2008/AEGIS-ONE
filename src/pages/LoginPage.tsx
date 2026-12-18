import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import {
  AuthenticationNotConfiguredError,
  registerWithEmailPassword,
  signInWithEmailPassword,
} from '@/src/services/authService';

type AuthMode = 'sign-in' | 'register';
type FieldErrors = Partial<Record<'name' | 'email' | 'password' | 'confirmPassword', string>>;

interface LoginPageProps {
  initialMode: AuthMode;
  onNavigateHome: () => void;
  onDemoAccess: (email: string) => { ok: boolean; error?: string };
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function LoginPage({ initialMode, onNavigateHome, onDemoAccess }: LoginPageProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError(null);
    setFormSuccess(null);
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (mode === 'register' && !fullName.trim()) errors.name = 'Enter your full name.';
    if (!email.trim()) errors.email = 'Enter your email address.';
    else if (!isValidEmail(email.trim())) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';
    else if (mode === 'register' && password.length < 8) {
      errors.password = 'Use at least 8 characters.';
    }
    if (mode === 'register' && !confirmPassword) {
      errors.confirmPassword = 'Confirm your password.';
    } else if (mode === 'register' && password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerWithEmailPassword({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
        });
        setFormSuccess('Your account has been created.');
      } else {
        await signInWithEmailPassword({ email: email.trim().toLowerCase(), password });
        setFormSuccess('You are signed in.');
      }
    } catch (error: unknown) {
      setFormError(
        error instanceof AuthenticationNotConfiguredError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Authentication could not be completed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccess = () => {
    setFormError(null);
    setFormSuccess(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setFieldErrors((current) => ({ ...current, email: 'Enter your email address.' }));
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setFieldErrors((current) => ({ ...current, email: 'Enter a valid email address.' }));
      return;
    }

    setFieldErrors((current) => ({ ...current, email: undefined }));
    const result = onDemoAccess(normalizedEmail);
    if (!result.ok) {
      setFormError(result.error ?? 'Demo Access could not be started. Please try again.');
    }
  };

  const fieldClassName =
    'h-12 w-full rounded-xl border border-[#DDE3E8] bg-white px-3.5 text-sm text-[#142D4E] outline-none transition focus:border-[#20A890] focus:ring-4 focus:ring-[#20A890]/10';

  return (
    <main className="aegis-auth-page min-h-screen bg-[#071425] text-white">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(460px,.95fr)]">
        <section className="aegis-auth-visual relative hidden overflow-hidden border-r border-white/[.08] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
          <div className="relative z-10 flex items-center justify-between">
            <BrandLogo variant="inverse" />
            <span className="font-mono text-[9px] tracking-[.2em] text-white/35">
              ONE PLATFORM / EVERY DIGITAL THREAT
            </span>
          </div>

          <div className="relative z-10 max-w-[620px] py-16">
            <span className="mb-6 inline-flex size-12 items-center justify-center rounded-2xl border border-[#20A890]/25 bg-[#20A890]/10 text-[#74E0CA]">
              <ShieldCheck className="size-6" aria-hidden="true" />
            </span>
            <p className="mb-4 font-mono text-[10px] tracking-[.24em] text-[#74E0CA]/75">
              PERSONAL DIGITAL PROTECTION
            </p>
            <h1 className="max-w-[580px] font-serif text-5xl font-medium leading-[1.05] tracking-[-.035em] text-[#FFFDF5] xl:text-6xl">
              Your Digital Safety Starts Here.
            </h1>
            <p className="mt-6 max-w-[470px] text-base leading-7 text-white/60">
              Review suspicious messages, inspect potentially malicious URLs, and understand scam-call transcripts with one focused security platform.
            </p>
          </div>

          <p className="relative z-10 font-mono text-[9px] tracking-[.18em] text-white/30">
            AEGIS ONE · THREAT PROTECTION
          </p>
        </section>

        <section className="flex min-h-screen flex-col items-center justify-center px-4 py-8 sm:px-8 lg:px-10">
          <div className="mb-6 flex w-full max-w-[460px] items-center justify-between lg:hidden">
            <BrandLogo variant="inverse" />
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Home
            </button>
          </div>

          <div className="w-full max-w-[460px] rounded-[26px] border border-white/10 bg-[#FFFDF5] p-5 text-[#142D4E] shadow-[0_30px_100px_rgba(0,0,0,.28)] sm:p-8">
            <div className="mb-7">
              <p className="font-mono text-[9px] font-medium tracking-[.22em] text-[#20A890]">
                AEGIS ONE / ACCOUNT
              </p>
              <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#142D4E]">
                {mode === 'sign-in' ? 'Welcome back.' : 'Create your account.'}
              </h2>
              <p className="mt-2 text-sm text-[#718096]">
                {mode === 'sign-in'
                  ? 'Sign in to manage your digital protection.'
                  : 'Set up an account for your personal security workspace.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-[#263449]">
                    Full name
                  </label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8995A4]" aria-hidden="true" />
                    <input
                      id="auth-name"
                      name="name"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                      className={`${fieldClassName} pl-10`}
                      placeholder="Your name"
                    />
                  </div>
                  {fieldErrors.name && <p id="auth-name-error" className="mt-1 text-xs text-[#B42318]">{fieldErrors.name}</p>}
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-[#263449]">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8995A4]" aria-hidden="true" />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                    className={`${fieldClassName} pl-10`}
                    placeholder="you@example.com"
                  />
                </div>
                {fieldErrors.email && <p id="auth-email-error" className="mt-1 text-xs text-[#B42318]">{fieldErrors.email}</p>}
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-[#263449]">
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8995A4]" aria-hidden="true" />
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                    className={`${fieldClassName} px-10`}
                    placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F2E9] hover:text-[#142D4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {fieldErrors.password && <p id="auth-password-error" className="mt-1 text-xs text-[#B42318]">{fieldErrors.password}</p>}
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-confirm-password" className="mb-1.5 block text-xs font-semibold text-[#263449]">
                    Confirm password
                  </label>
                  <input
                    id="auth-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={fieldErrors.confirmPassword ? 'auth-confirm-password-error' : undefined}
                    className={fieldClassName}
                    placeholder="Re-enter your password"
                  />
                  {fieldErrors.confirmPassword && <p id="auth-confirm-password-error" className="mt-1 text-xs text-[#B42318]">{fieldErrors.confirmPassword}</p>}
                </div>
              )}

              {formError && (
                <p role="alert" className="rounded-xl border border-[#D92D20]/20 bg-[#D92D20]/[.06] px-3.5 py-3 text-xs leading-5 text-[#A52A22]">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p role="status" className="rounded-xl border border-[#20A890]/25 bg-[#20A890]/[.08] px-3.5 py-3 text-xs leading-5 text-[#126E5E]">
                  {formSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#FF7100] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(255,113,0,.18)] transition-all hover:-translate-y-0.5 hover:bg-[#E56500] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142D4E] focus-visible:ring-offset-2"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    {mode === 'register' ? 'Creating account…' : 'Signing in…'}
                  </>
                ) : (
                  <>
                    {mode === 'register' ? 'Create Account' : 'Sign In'}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#718096]">
              {mode === 'sign-in' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => changeMode(mode === 'sign-in' ? 'register' : 'sign-in')}
                className="font-semibold text-[#142D4E] underline decoration-[#20A890]/55 underline-offset-4 transition-colors hover:text-[#126E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
              >
                {mode === 'sign-in' ? 'Create one' : 'Sign In'}
              </button>
            </p>

            <div className="mt-6 border-t border-[#E9E7DC] pt-5">
              <button
                type="button"
                onClick={handleDemoAccess}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#20A890]/30 bg-[#20A890]/[.07] px-4 text-sm font-semibold text-[#126E5E] transition-colors hover:bg-[#20A890]/[.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890] focus-visible:ring-offset-2"
              >
                Continue with Demo Access
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
              <p className="mt-2 text-center text-[11px] leading-5 text-[#718096]">
                Use a valid email address. No account is created, and no password is needed or stored.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateHome}
            className="mt-5 hidden items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-white/45 transition-colors hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A] lg:inline-flex"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to AEGIS ONE
          </button>
        </section>
      </div>
    </main>
  );
}
