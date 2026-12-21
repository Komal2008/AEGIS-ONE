import { API_BASE_URL } from './apiClient';

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface RegistrationDetails extends SignInCredentials {
  fullName: string;
}

export type OAuthProvider = 'google' | 'github';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

export interface WorkspaceUser extends AuthenticatedUser {
  profileCreatedAt: string;
  profileUpdatedAt: string;
}

export interface WorkspaceFinding {
  indicator: string;
  evidence: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  source?: string;
}

export interface WorkspaceSummary {
  user: WorkspaceUser;
  stats: {
    totalScans: number;
    highRiskScans: number;
    mediumRiskScans: number;
    lowRiskScans: number;
  };
  recentScans: Array<{
    id: string;
    scanType: 'MESSAGE' | 'URL' | 'CALL';
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';
    status: 'COMPLETED' | 'FAILED' | 'PROCESSING';
    createdAt: string;
    explanation: string | null;
    findings: WorkspaceFinding[];
    recommendations: string[];
  }>;
}

export interface SecurityVaultReport {
  id: string;
  scanType: 'MESSAGE' | 'URL' | 'CALL';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';
  status: 'COMPLETED' | 'FAILED' | 'PROCESSING';
  createdAt: string;
  explanation: string | null;
  findings: WorkspaceFinding[];
  recommendations: string[];
  threatIndicators: Array<{
    id: string;
    type: string;
    value: string;
    evidence: string | null;
    confidence: number | null;
    createdAt: string;
  }>;
}

export interface SecurityVaultSummary {
  reports: SecurityVaultReport[];
}

export class AuthenticationNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationNotConfiguredError';
  }
}

export class AuthenticationRequestError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'AuthenticationRequestError';
  }
}

function getAuthBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new AuthenticationNotConfiguredError(
      'Set VITE_API_BASE_URL to the backend origin before using registered accounts.',
    );
  }
  return `${API_BASE_URL}/api/auth`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mapAuthError(code: string | undefined, fallback: string): string {
  switch (code) {
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'An account already exists for this email address. Sign in instead.';
    case 'INVALID_EMAIL_OR_PASSWORD':
    case 'INVALID_PASSWORD':
      return 'The email or password is incorrect.';
    case 'EMAIL_NOT_VERIFIED':
      return 'Verify your email address before signing in.';
    case 'INVALID_EMAIL':
      return 'Enter a valid email address.';
    case 'INVALID_TOKEN':
      return 'This link is invalid or has expired. Request a new one and try again.';
    case 'SOCIAL_PROVIDER_NOT_FOUND':
      return 'This sign-in provider is not configured on the server.';
    case 'AUTH_RATE_LIMITED':
      return 'Too many authentication attempts. Please wait and try again.';
    default:
      return fallback;
  }
}

async function authRequest(
  path: string,
  method: 'GET' | 'POST',
  body?: Record<string, unknown>,
): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(`${getAuthBaseUrl()}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const error = isRecord(payload) && isRecord(payload.error)
        ? payload.error
        : isRecord(payload)
          ? payload
          : {};
      const code = typeof error.code === 'string' ? error.code : undefined;
      if (response.status >= 500) {
        console.error('Authentication API request failed.', {
          method,
          path,
          status: response.status,
          code: code ?? 'AUTH_SERVER_ERROR',
        });
      }
      const message = mapAuthError(
        code,
        typeof error.message === 'string'
          ? error.message
          : response.status === 429
            ? 'Too many authentication attempts. Please wait and try again.'
            : 'Authentication could not be completed. Please try again.',
      );
      throw new AuthenticationRequestError(message, code, response.status);
    }

    return payload;
  } catch (error) {
    if (error instanceof AuthenticationRequestError ||
        error instanceof AuthenticationNotConfiguredError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new AuthenticationRequestError(
        'The authentication service timed out. Please try again.',
        'REQUEST_TIMEOUT',
      );
    }
    console.error('Authentication API request could not reach the backend.', {
      method,
      path,
      code: 'BACKEND_UNAVAILABLE',
    });
    throw new AuthenticationRequestError(
      'The authentication service is unavailable. Check the backend connection and try again.',
      'BACKEND_UNAVAILABLE',
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function parseUser(value: unknown): AuthenticatedUser | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.emailVerified !== 'boolean'
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    email: value.email,
    emailVerified: value.emailVerified,
  };
}

function parseWorkspaceUser(value: unknown): WorkspaceUser | null {
  const user = parseUser(value);
  if (
    !user ||
    !isRecord(value) ||
    typeof value.profileCreatedAt !== 'string' ||
    typeof value.profileUpdatedAt !== 'string'
  ) {
    return null;
  }

  return {
    ...user,
    profileCreatedAt: value.profileCreatedAt,
    profileUpdatedAt: value.profileUpdatedAt,
  };
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const payload = await authRequest('/get-session', 'GET');
  if (payload === null) return null;
  if (!isRecord(payload) || payload.user === null || payload.user === undefined) {
    return null;
  }
  const user = parseUser(payload.user);
  if (!user) {
    throw new AuthenticationRequestError(
      'The authentication service returned an invalid session.',
      'INVALID_SESSION_RESPONSE',
    );
  }
  return user;
}

export async function signInWithEmailPassword(
  credentials: SignInCredentials,
): Promise<AuthenticatedUser> {
  await authRequest('/sign-in/email', 'POST', {
    email: credentials.email,
    password: credentials.password,
  });
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthenticationRequestError(
      'The server did not establish an authenticated session.',
      'SESSION_NOT_CREATED',
    );
  }
  return user;
}

export async function registerWithEmailPassword(
  details: RegistrationDetails,
): Promise<AuthenticatedUser> {
  await authRequest('/sign-up/email', 'POST', {
    name: details.fullName,
    email: details.email,
    password: details.password,
    callbackURL: `${window.location.origin}/dashboard`,
  });
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthenticationRequestError(
      'The account was created, but the server did not establish the requested session.',
      'SESSION_NOT_CREATED',
    );
  }
  return user;
}

export async function signInWithOAuth(provider: OAuthProvider): Promise<void> {
  const payload = await authRequest('/sign-in/social', 'POST', {
    provider,
    callbackURL: `${window.location.origin}/dashboard`,
    errorCallbackURL: `${window.location.origin}/login?authError=oauth`,
    disableRedirect: true,
  });
  if (!isRecord(payload) || typeof payload.url !== 'string') {
    throw new AuthenticationRequestError(
      'The authentication service did not return an OAuth redirect.',
      'OAUTH_REDIRECT_MISSING',
    );
  }

  const redirectUrl = new URL(payload.url);
  const allowedHosts = provider === 'google'
    ? ['accounts.google.com']
    : ['github.com'];
  if (
    redirectUrl.protocol !== 'https:' ||
    !allowedHosts.includes(redirectUrl.hostname)
  ) {
    throw new AuthenticationRequestError(
      'The authentication service returned an invalid OAuth redirect.',
      'OAUTH_REDIRECT_INVALID',
    );
  }
  window.location.assign(redirectUrl.toString());
}

export async function requestPasswordReset(email: string): Promise<void> {
  await authRequest('/request-password-reset', 'POST', {
    email,
    redirectTo: `${window.location.origin}/reset-password`,
  });
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  await authRequest('/reset-password', 'POST', { token, newPassword });
}

export async function resendVerificationEmail(email: string): Promise<void> {
  await authRequest('/send-verification-email', 'POST', {
    email,
    callbackURL: `${window.location.origin}/dashboard`,
  });
}

export async function signOut(): Promise<void> {
  await authRequest('/sign-out', 'POST', {});
}

export async function getWorkspaceSummary(): Promise<WorkspaceSummary> {
  const payload = await fetch(`${API_BASE_URL}/api/account/workspace`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  let result: unknown;
  try {
    result = await payload.json();
  } catch {
    result = null;
  }

  if (!payload.ok) {
    const error = isRecord(result) ? result : {};
    throw new AuthenticationRequestError(
      typeof error.error === 'string'
        ? error.error
        : 'Your personal workspace could not be loaded.',
      typeof error.code === 'string' ? error.code : undefined,
      payload.status,
    );
  }

  if (!isRecord(result) || !isRecord(result.user) || !isRecord(result.stats)) {
    throw new AuthenticationRequestError(
      'The personal workspace returned an invalid response.',
      'INVALID_WORKSPACE_RESPONSE',
    );
  }

  const user = parseWorkspaceUser(result.user);
  const stats = result.stats;
  if (
    !user ||
    typeof stats.totalScans !== 'number' ||
    typeof stats.highRiskScans !== 'number' ||
    typeof stats.mediumRiskScans !== 'number' ||
    typeof stats.lowRiskScans !== 'number' ||
    !Array.isArray(result.recentScans)
  ) {
    throw new AuthenticationRequestError(
      'The personal workspace returned an invalid response.',
      'INVALID_WORKSPACE_RESPONSE',
    );
  }

  return {
    user,
    stats: {
      totalScans: stats.totalScans,
      highRiskScans: stats.highRiskScans,
      mediumRiskScans: stats.mediumRiskScans,
      lowRiskScans: stats.lowRiskScans,
    },
    recentScans: result.recentScans.filter(isWorkspaceScan),
  };
}

export async function getSecurityVault(): Promise<SecurityVaultSummary> {
  if (!API_BASE_URL) {
    throw new AuthenticationNotConfiguredError(
      'Set VITE_API_BASE_URL to the backend origin before using registered accounts.',
    );
  }

  const response = await fetch(`${API_BASE_URL}/api/account/vault`, {
    credentials: 'include',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = isRecord(payload) ? payload : {};
    throw new AuthenticationRequestError(
      typeof error.error === 'string'
        ? error.error
        : 'Your security vault could not be loaded.',
      typeof error.code === 'string' ? error.code : undefined,
      response.status,
    );
  }

  if (
    !isRecord(payload) ||
    !Array.isArray(payload.reports) ||
    !payload.reports.every(isSecurityVaultReport)
  ) {
    throw new AuthenticationRequestError(
      'The security vault returned an invalid response.',
      'INVALID_VAULT_RESPONSE',
    );
  }

  return { reports: payload.reports };
}

function isWorkspaceScan(value: unknown): value is WorkspaceSummary['recentScans'][number] {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    (value.scanType === 'MESSAGE' || value.scanType === 'URL' || value.scanType === 'CALL') &&
    (value.riskLevel === 'LOW' ||
      value.riskLevel === 'MEDIUM' ||
      value.riskLevel === 'HIGH' ||
      value.riskLevel === 'UNKNOWN') &&
    (value.status === 'COMPLETED' ||
      value.status === 'FAILED' ||
      value.status === 'PROCESSING') &&
    typeof value.createdAt === 'string' &&
    (typeof value.explanation === 'string' || value.explanation === null) &&
    Array.isArray(value.findings) &&
    value.findings.every(isWorkspaceFinding) &&
    Array.isArray(value.recommendations) &&
    value.recommendations.every((item) => typeof item === 'string')
  );
}

function isSecurityVaultReport(value: unknown): value is SecurityVaultReport {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    (value.scanType === 'MESSAGE' || value.scanType === 'URL' || value.scanType === 'CALL') &&
    (value.riskLevel === 'LOW' ||
      value.riskLevel === 'MEDIUM' ||
      value.riskLevel === 'HIGH' ||
      value.riskLevel === 'UNKNOWN') &&
    (value.status === 'COMPLETED' ||
      value.status === 'FAILED' ||
      value.status === 'PROCESSING') &&
    typeof value.createdAt === 'string' &&
    (typeof value.explanation === 'string' || value.explanation === null) &&
    Array.isArray(value.findings) &&
    value.findings.every(isWorkspaceFinding) &&
    Array.isArray(value.recommendations) &&
    value.recommendations.every((item) => typeof item === 'string') &&
    Array.isArray(value.threatIndicators) &&
    value.threatIndicators.every(isSecurityVaultIndicator)
  );
}

function isSecurityVaultIndicator(
  value: unknown,
): value is SecurityVaultReport['threatIndicators'][number] {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.type === 'string' &&
    typeof value.value === 'string' &&
    (typeof value.evidence === 'string' || value.evidence === null) &&
    (typeof value.confidence === 'number' || value.confidence === null) &&
    typeof value.createdAt === 'string'
  );
}

function isWorkspaceFinding(value: unknown): value is WorkspaceFinding {
  return (
    isRecord(value) &&
    typeof value.indicator === 'string' &&
    typeof value.evidence === 'string' &&
    (value.severity === 'LOW' || value.severity === 'MEDIUM' || value.severity === 'HIGH') &&
    (value.source === undefined || typeof value.source === 'string')
  );
}
