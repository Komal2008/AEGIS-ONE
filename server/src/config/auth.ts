import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { getPrismaClient, getRuntimeDatabaseUrl } from './prisma.js';
import { getTrustedOrigins } from './trustedOrigins.js';
import {
  createAuthEmailSender,
  type AuthEmailSender,
} from '../services/authEmailService.js';
import { syncAuthUserProfile } from '../services/profileService.js';

interface AuthDependencies {
  env?: NodeJS.ProcessEnv;
  prisma?: PrismaClient;
  emailSender?: AuthEmailSender;
}

export class AuthConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthConfigurationError';
  }
}

function requiredValue(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key]?.trim();
  if (!value) {
    throw new AuthConfigurationError(
      `Missing required authentication configuration: ${key}.`,
    );
  }
  return value;
}

function getProviderCredentials(
  env: NodeJS.ProcessEnv,
  idKey: string,
  secretKey: string,
): { clientId: string; clientSecret: string } | undefined {
  const clientId = env[idKey]?.trim();
  const clientSecret = env[secretKey]?.trim();
  if (!clientId || !clientSecret) return undefined;
  return { clientId, clientSecret };
}

export function createAuth(dependencies: AuthDependencies = {}) {
  const env = dependencies.env ?? process.env;
  const secret = requiredValue(env, 'BETTER_AUTH_SECRET');
  if (secret.length < 32) {
    throw new AuthConfigurationError(
      'BETTER_AUTH_SECRET must be at least 32 characters long.',
    );
  }

  const baseURL = requiredValue(env, 'BETTER_AUTH_URL');
  let baseOrigin: string;
  try {
    const parsedBaseURL = new URL(baseURL);
    if (!['http:', 'https:'].includes(parsedBaseURL.protocol)) {
      throw new Error();
    }
    baseOrigin = parsedBaseURL.origin;
  } catch {
    throw new AuthConfigurationError(
      'BETTER_AUTH_URL must be an absolute HTTP or HTTPS URL.',
    );
  }

  if (!dependencies.prisma) {
    try {
      getRuntimeDatabaseUrl(env);
    } catch (error) {
      throw new AuthConfigurationError(
        error instanceof Error ? error.message : 'The authentication database is not configured.',
      );
    }
  }

  const trustedOrigins = getTrustedOrigins(env);
  if (!trustedOrigins.includes(baseOrigin)) {
    trustedOrigins.push(baseOrigin);
  }

  const google = getProviderCredentials(
    env,
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
  );
  const github = getProviderCredentials(
    env,
    'GITHUB_CLIENT_ID',
    'GITHUB_CLIENT_SECRET',
  );
  const prisma = dependencies.prisma ?? getPrismaClient();
  let emailSender = dependencies.emailSender;
  const getEmailSender = () => {
    if (!emailSender) emailSender = createAuthEmailSender(env);
    return emailSender;
  };
  const socialProviders: NonNullable<BetterAuthOptions['socialProviders']> = {};
  if (google) socialProviders.google = google;
  if (github) socialProviders.github = github;
  const production = env.NODE_ENV === 'production';

  return betterAuth({
    appName: 'AEGIS ONE',
    baseURL,
    basePath: '/api/auth',
    secret,
    trustedOrigins,
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        try {
          await getEmailSender().sendPasswordResetEmail(user.email, url);
        } catch {
          console.error('Password reset email delivery failed.');
          throw new Error('Unable to deliver the password reset email.');
        }
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: 60 * 60,
      sendVerificationEmail: async ({ user, url }) => {
        try {
          await getEmailSender().sendVerificationEmail(user.email, url);
        } catch {
          console.error('Email verification delivery failed.');
          throw new Error('Unable to deliver the verification email.');
        }
      },
    },
    socialProviders,
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/sign-up/email': { window: 60, max: 5 },
        '/request-password-reset': { window: 60, max: 3 },
        '/send-verification-email': { window: 60, max: 3 },
      },
    },
    advanced: {
      useSecureCookies: production,
      defaultCookieAttributes: {
        httpOnly: true,
        secure: production,
        sameSite: production ? 'none' : 'lax',
        path: '/',
      },
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        if (context.path !== '/sign-up/email' || context.method !== 'POST') return;
        const body = context.body;
        const name = isRecord(body) && typeof body.name === 'string'
          ? body.name.trim()
          : '';
        const password = isRecord(body) && typeof body.password === 'string'
          ? body.password
          : '';

        if (name.length < 2 || name.length > 100) {
          throw APIError.from('BAD_REQUEST', {
            code: 'INVALID_NAME',
            message: 'Name must be between 2 and 100 characters.',
          });
        }
        body.name = name;

        if (!isStrongPassword(password)) {
          throw APIError.from('BAD_REQUEST', {
            code: 'WEAK_PASSWORD',
            message: 'Use at least 10 characters with upper- and lowercase letters, a number, and a symbol.',
          });
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await syncAuthUserProfile(prisma, user);
          },
        },
        update: {
          after: async (user) => {
            await syncAuthUserProfile(prisma, user);
          },
        },
      },
      session: {
        create: {
          after: async (session) => {
            const user = await prisma.user.findUnique({
              where: { id: session.userId },
              select: { id: true, name: true, email: true },
            });
            if (!user) {
              throw new Error('Cannot synchronize a profile for a missing authenticated user.');
            }
            await syncAuthUserProfile(prisma, user);
          },
        },
      },
    },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStrongPassword(password: string): boolean {
  if (password.length < 10 || password.length > 128) return false;
  const characterGroups = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  return characterGroups.every(Boolean);
}
