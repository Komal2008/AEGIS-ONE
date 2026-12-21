import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Github,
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
  requestPasswordReset,
  resetPassword,
  signInWithEmailPassword,
  signInWithOAuth,
} from '@/src/services/authService';

type AuthMode = 'sign-in' | 'register' | 'reset-password';
type FieldErrors = Partial<Record<'name' | 'email' | 'password' | 'confirmPassword', string>>;
type AuthAction = 'form' | 'google' | 'github' | 'reset' | null;

interface LoginPageProps {
  initialMode: AuthMode;
  resetToken?: string;
  onNavigateHome: () => void;
  onAuthenticated: () => Promise<void>;
  onDemoAccess: (email: string) => { ok: boolean; error?: string };
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isStrongPassword(password: string) {
  return password.length >= 10 &&
    password.length <= 128 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password);
}

function getErrorMessage(error: unknown) {
  if (error instanceof AuthenticationNotConfiguredError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Authentication could not be completed. Please try again.';
}

export function LoginPage({
  initialMode,
  resetToken,
  onNavigateHome,
  onAuthenticated,
  onDemoAccess,
}: LoginPageProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('authError') === 'oauth'
      ? 'Sign-in was cancelled or the provider could not complete authorization. You can try again.'
      : null,
  );
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<AuthAction>(null);

  const clearMessages = () => {
    setFormError(null);
    setFormSuccess(null);
  };

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFieldErrors({});
    clearMessages();
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (mode === 'register') {
      if (fullName.trim().length < 2) errors.name = 'Enter your full name.';
      else if (fullName.trim().length > 100) errors.name = 'Name must be 100 characters or fewer.';
    }
    if (mode !== 'reset-password') {
      if (!email.trim()) errors.email = 'Enter your email address.';
      else if (!isValidEmail(email.trim())) errors.email = 'Enter a valid email address.';
    }
    if (!password) errors.password = 'Enter your password.';
    else if ((mode === 'register' || mode === 'reset-password') && !isStrongPassword(password)) {
      errors.password = 'Use 10–128 characters with upper- and lowercase letters, a number, and a symbol.';
    }
    if ((mode === 'register' || mode === 'reset-password') && !confirmPassword) {
      errors.confirmPassword = 'Confirm your password.';
    } else if ((mode === 'register' || mode === 'reset-password') && password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  };

  const validateEmail = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFieldErrors((current) => ({ ...current, email: 'Enter your email address.' }));
      return null;
    }
    if (!isValidEmail(trimmedEmail)) {
      setFieldErrors((current) => ({ ...current, email: 'Enter a valid email address.' }));
      return null;
    }
    setFieldErrors((current) => ({ ...current, email: undefined }));
    return trimmedEmail.toLowerCase();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearMessages();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setActiveAction('form');
    try {
      if (mode === 'register') {
        await registerWithEmailPassword({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
        });
        await onAuthenticated();
      } else if (mode === 'sign-in') {
        await signInWithEmailPassword({ email: email.trim().toLowerCase(), password });
        await onAuthenticated();
      } else {
        if (!resetToken) {
          throw new Error('This password reset link is invalid or has expired. Request a new one.');
        }
        await resetPassword(resetToken, password);
        setPassword('');
        setConfirmPassword('');
        setMode('sign-in');
        setFormSuccess('Your password has been reset. Sign in with your new password.');
      }
    } catch (error: unknown) {
      setFormError(getErrorMessage(error));
    } finally {
      setActiveAction(null);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    clearMessages();
    setActiveAction(provider);
    try {
      await signInWithOAuth(provider);
      setFormSuccess(`Continue with ${provider === 'google' ? 'Google' : 'GitHub'} to finish signing in.`);
    } catch (error: unknown) {
      setFormError(getErrorMessage(error));
    } finally {
      setActiveAction(null);
    }
  };

  const handlePasswordReset = async () => {
    clearMessages();
    const normalizedEmail = validateEmail();
    if (!normalizedEmail) return;

    setActiveAction('reset');
    try {
      await requestPasswordReset(normalizedEmail);
      setFormSuccess('If an account exists for this address, password reset instructions will be sent.');
    } catch (error: unknown) {
      setFormError(getErrorMessage(error));
    } finally {
      setActiveAction(null);
    }
  };

  const handleDemoAccess = () => {
    clearMessages();
    const normalizedEmail = validateEmail();
    if (!normalizedEmail) return;

    const result = onDemoAccess(normalizedEmail);
    if (!result.ok) {
      setFormError(result.error ?? 'Demo Access could not be started. Please try again.');
    }
  };

  const isSubmitting = activeAction !== null;
  const fieldClassName =
    'h-11 w-full rounded-xl border border-[#DDE3E8] bg-white px-3.5 text-sm text-[#142D4E] outline-none transition focus:border-[#20A890] focus:ring-4 focus:ring-[#20A890]/10';

  return (
    <main className="aegis-auth-page flex min-h-[100svh] items-center justify-center bg-[#071425] px-3 py-4 text-white sm:px-6 sm:py-8 lg:px-8">
      <div className="grid w-full max-w-[1160px] overflow-hidden rounded-[26px] border border-white/10 bg-[#071425] shadow-[0_32px_110px_rgba(0,0,0,.42)] sm:rounded-[30px] md:min-h-[680px] md:grid-cols-[minmax(230px,.78fr)_minmax(400px,1.22fr)] lg:min-h-[720px] lg:grid-cols-[minmax(0,.94fr)_minmax(0,1.06fr)]">
        <section
          aria-label="AEGIS ONE security platform"
          className="aegis-auth-visual relative flex min-h-[190px] flex-col justify-between overflow-hidden p-5 sm:min-h-[220px] sm:p-8 md:min-h-0 md:p-7 lg:p-11"
        >
          <div className="relative z-10 flex items-center justify-between gap-3">
            <BrandLogo variant="inverse" />
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-white/55 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Home
            </button>
          </div>

          <div className="relative z-10 mt-8 max-w-[470px] md:my-auto md:py-12">
            <span className="mb-5 inline-flex size-10 items-center justify-center rounded-xl border border-[#20A890]/25 bg-[#20A890]/10 text-[#74E0CA] sm:size-11">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <p className="mb-3 font-mono text-[9px] tracking-[.22em] text-[#74E0CA]/75 sm:text-[10px]">
              PERSONAL DIGITAL PROTECTION
            </p>
            <h1 className="font-serif text-[clamp(1.8rem,4vw,3.55rem)] font-medium leading-[1.05] tracking-[-.035em] text-[#FFFDF5]">
              Your digital safety starts here.
            </h1>
            <p className="mt-4 max-w-[400px] text-sm leading-6 text-white/60 sm:mt-5 sm:text-[15px] sm:leading-7">
              One focused workspace to review suspicious messages, inspect URLs, and understand scam-call transcripts.
            </p>
          </div>

          <p className="relative z-10 mt-7 hidden font-mono text-[9px] tracking-[.18em] text-white/30 md:block">
            ONE PLATFORM / EVERY DIGITAL THREAT
          </p>
        </section>

        <section className="flex items-center justify-center bg-[#FFFDF5] px-5 py-7 text-[#142D4E] sm:px-9 sm:py-9 md:px-7 lg:px-12 lg:py-10">
          <div className="w-full max-w-[430px]">
            <div className="mb-5 sm:mb-6">
              <p className="font-mono text-[9px] font-medium tracking-[.22em] text-[#168C78]">
                  AEGIS ONE / ACCOUNT
              </p>
              <h2 className="mt-2.5 font-serif text-[1.85rem] font-medium leading-tight tracking-tight text-[#142D4E] sm:text-3xl">
                  {mode === 'sign-in'
                    ? 'Welcome back.'
                    : mode === 'register'
                      ? 'Create your account.'
                      : 'Set a new password.'}
              </h2>
              <p className="mt-1.5 text-sm text-[#718096]">
                {mode === 'sign-in'
                  ? 'Sign in to your personal security workspace.'
                    : mode === 'register'
                      ? 'Set up your personal security workspace.'
                      : 'Choose a new password for your AEGIS ONE account.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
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
                      maxLength={100}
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

              {mode !== 'reset-password' && <div>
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
                    maxLength={254}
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
              </div>}

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-[#263449]">
                    {mode === 'reset-password' ? 'New password' : 'Password'}
                  </label>
                  {mode === 'sign-in' && (
                    <button
                      type="button"
                      onClick={handlePasswordReset}
                      disabled={isSubmitting}
                      className="text-xs font-semibold text-[#168C78] underline decoration-[#20A890]/45 underline-offset-4 transition-colors hover:text-[#126E5E] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                    >
                      {activeAction === 'reset' ? 'Requesting…' : 'Forgot password?'}
                    </button>
                  )}
                </div>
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
                    placeholder=                    {mode === 'register' || mode === 'reset-password'
                      ? '10+ characters with mixed character types'
                      : 'Enter your password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F2E9] hover:text-[#142D4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                  >
                    {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                  </button>
                </div>
                {fieldErrors.password && <p id="auth-password-error" className="mt-1 text-xs text-[#B42318]">{fieldErrors.password}</p>}
              </div>

              {(mode === 'register' || mode === 'reset-password') && (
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
                <p role="alert" className="rounded-xl border border-[#D92D20]/20 bg-[#D92D20]/[.06] px-3.5 py-2.5 text-xs leading-5 text-[#A52A22]">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p role="status" className="rounded-xl border border-[#20A890]/25 bg-[#20A890]/[.08] px-3.5 py-2.5 text-xs leading-5 text-[#126E5E]">
                  {formSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-0.5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#FF7100] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(255,113,0,.18)] transition-all hover:-translate-y-0.5 hover:bg-[#E56500] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142D4E] focus-visible:ring-offset-2"
              >
                {activeAction === 'form' ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    {mode === 'register'
                      ? 'Creating account…'
                      : mode === 'sign-in'
                        ? 'Signing in…'
                        : 'Resetting password…'}
                  </>
                ) : (
                  <>
                    {mode === 'register'
                      ? 'Create Account'
                      : mode === 'sign-in'
                        ? 'Sign In'
                        : 'Reset Password'}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            {mode !== 'reset-password' && <div className="my-4 flex items-center gap-3 sm:my-5" aria-hidden="true">
              <span className="h-px flex-1 bg-[#E9E7DC]" />
              <span className="font-mono text-[9px] tracking-[.16em] text-[#98A1AD]">OR CONTINUE WITH</span>
              <span className="h-px flex-1 bg-[#E9E7DC]" />
            </div>}

            {mode !== 'reset-password' && <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleOAuth('google')}
                disabled={isSubmitting}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DDE3E8] bg-white px-2.5 text-xs font-semibold text-[#263449] transition-colors hover:border-[#20A890]/50 hover:bg-[#FAFCFB] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {activeAction === 'google' ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
                    <path fill="#4285F4" d="M21.35 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.23a4.47 4.47 0 0 1-1.94 2.93v2.39h3.14c1.84-1.7 2.92-4.2 2.92-7.15Z" />
                    <path fill="#34A853" d="M12 21.75c2.64 0 4.86-.88 6.48-2.37l-3.14-2.39c-.87.58-1.98.93-3.34.93-2.56 0-4.73-1.73-5.51-4.06H3.25v2.46A9.75 9.75 0 0 0 12 21.75Z" />
                    <path fill="#FBBC05" d="M6.49 13.86a5.86 5.86 0 0 1 0-3.72V7.68H3.25a9.75 9.75 0 0 0 0 8.64l3.24-2.46Z" />
                    <path fill="#EA4335" d="M12 6.08c1.44 0 2.73.5 3.75 1.5l2.81-2.82C16.85 3.15 14.64 2.25 12 2.25a9.75 9.75 0 0 0-8.75 5.43l3.24 2.46C7.27 7.81 9.44 6.08 12 6.08Z" />
                  </svg>
                )}
                Continue with Google
              </button>
              <button
                type="button"
                onClick={() => void handleOAuth('github')}
                disabled={isSubmitting}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DDE3E8] bg-white px-2.5 text-xs font-semibold text-[#263449] transition-colors hover:border-[#20A890]/50 hover:bg-[#FAFCFB] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {activeAction === 'github' ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Github className="size-4" aria-hidden="true" />
                )}
                Continue with GitHub
              </button>
            </div>}

            {mode === 'reset-password' ? (
              <p className="mt-5 text-center text-sm text-[#718096]">
                Remembered your password?{' '}
                <button
                  type="button"
                  onClick={() => changeMode('sign-in')}
                  className="font-semibold text-[#142D4E] underline decoration-[#20A890]/55 underline-offset-4 hover:text-[#126E5E]"
                >
                  Sign In
                </button>
              </p>
            ) : <p className="mt-4 text-center text-sm text-[#718096] sm:mt-5">
              {mode === 'sign-in' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => changeMode(mode === 'sign-in' ? 'register' : 'sign-in')}
                className="font-semibold text-[#142D4E] underline decoration-[#20A890]/55 underline-offset-4 transition-colors hover:text-[#126E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
              >
                {mode === 'sign-in' ? 'Create Account' : 'Sign In'}
              </button>
            </p>}

            {mode !== 'reset-password' && <div className="mt-5 border-t border-[#E9E7DC] pt-4 sm:mt-6 sm:pt-5">
              <button
                type="button"
                onClick={handleDemoAccess}
                disabled={isSubmitting}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#20A890]/30 bg-[#20A890]/[.07] px-4 text-sm font-semibold text-[#126E5E] transition-colors hover:bg-[#20A890]/[.12] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890] focus-visible:ring-offset-2"
              >
                Continue with Demo Access
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
              <p className="mt-2 text-center text-[11px] leading-5 text-[#718096]">
                Use a valid email address. No account is created, and no password is needed or stored.
              </p>
            </div>}
          </div>
        </section>
      </div>
    </main>
  );
}
