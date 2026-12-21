import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { createAuth } from './config/auth.js';
import { getAuthTestDatabaseUrl } from './config/authTestDatabaseUrl.js';
import { createApp } from './server.js';
import type { AuthEmailSender } from './services/authEmailService.js';
import { syncAuthUserProfile } from './services/profileService.js';
import type {
  ChatCompletion,
  ChatCompletionCreateParamsNonStreaming,
} from 'groq-sdk/resources/chat/completions';
import type { GroqMessageClient } from './services/groqMessageAnalyzer.js';
import type { UrlhausLookup } from './services/urlhausService.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function getAvailablePort(): Promise<number> {
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const address = probe.address();
  assert.ok(address && typeof address === 'object');
  await new Promise<void>((resolve, reject) => {
    probe.close((error) => error ? reject(error) : resolve());
  });
  return address.port;
}

function getCookieHeader(response: Response): string {
  const cookies = response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';', 1)[0])
    .filter(Boolean);
  assert.ok(cookies.length > 0, 'Expected Better Auth to issue a session cookie.');
  return cookies.join('; ');
}

async function sendAuthRequest(
  origin: string,
  path: string,
  body?: Record<string, unknown>,
  cookie?: string,
): Promise<Response> {
  const headers = new Headers({ Origin: origin });
  if (body) headers.set('Content-Type', 'application/json');
  if (cookie) headers.set('Cookie', cookie);

  return fetch(`${origin}/api/auth${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
}

function makeScannerCompletion(content: string): ChatCompletion {
  return {
    id: 'auth-integration-scanner-completion',
    choices: [
      {
        finish_reason: 'stop',
        index: 0,
        logprobs: null,
        message: { role: 'assistant', content },
      },
    ],
    created: 0,
    model: 'auth-integration-test-model',
    object: 'chat.completion',
  };
}

function createScannerTestClient(): GroqMessageClient {
  return {
    chat: {
      completions: {
        async create(params: ChatCompletionCreateParamsNonStreaming) {
          const prompt = String(params.messages[1]?.content ?? '');
          if (prompt.includes('untrusted_message')) {
            return makeScannerCompletion(JSON.stringify({
              riskLevel: 'HIGH',
              explanation: 'The message uses urgency and requests account verification.',
              findings: [{
                indicator: 'Urgency and account request',
                evidence: 'verify your account immediately',
                severity: 'HIGH',
              }],
              recommendations: ['Contact the service through its official website.'],
              confidence: 0.9,
            }));
          }
          if (prompt.includes('untrusted_transcript')) {
            return makeScannerCompletion(JSON.stringify({
              riskLevel: 'HIGH',
              explanation: 'The caller requests a one-time passcode.',
              findings: [{
                indicator: 'Request for a one-time passcode',
                evidence: 'Please share your OTP',
                severity: 'HIGH',
              }],
              recommendations: ['End the call and contact the organization directly.'],
              confidence: 0.95,
            }));
          }
          return makeScannerCompletion(JSON.stringify({
            explanation: 'The URLhaus record lists this URL as a malware download.',
          }));
        },
      },
    },
  };
}

async function sendScannerRequest(
  origin: string,
  path: string,
  body: Record<string, unknown>,
  cookie?: string,
): Promise<Response> {
  const headers = new Headers({
    Origin: origin,
    'Content-Type': 'application/json',
  });
  if (cookie) headers.set('Cookie', cookie);

  return fetch(`${origin}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

test('Better Auth database integration uses only the guarded local test database', async (context) => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'test';
  const testDatabaseUrl = getAuthTestDatabaseUrl(process.env);
  const databaseTarget = new URL(testDatabaseUrl);
  assert.ok(
    databaseTarget.hostname === 'localhost' || databaseTarget.hostname === '127.0.0.1',
    'Auth integration tests require a loopback PostgreSQL host.',
  );
  assert.equal(
    decodeURIComponent(databaseTarget.pathname.slice(1)),
    'aegis_auth_test',
  );

  const startedAt = new Date();
  const email = `auth-integration-${randomUUID()}@example.test`;
  const testEmails = [email];
  const port = await getAvailablePort();
  const origin = `http://127.0.0.1:${port}`;
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: testDatabaseUrl }),
  });
  const deliveredVerificationEmails: string[] = [];
  const emailSender: AuthEmailSender = {
    async sendVerificationEmail(to) {
      deliveredVerificationEmails.push(to);
    },
    async sendPasswordResetEmail() {},
  };
  const auth = createAuth({
    env: {
      NODE_ENV: 'test',
      BETTER_AUTH_SECRET: 'isolated-test-only-secret-not-for-production-123456',
      BETTER_AUTH_URL: origin,
      CORS_ALLOWED_ORIGINS: origin,
      GOOGLE_CLIENT_ID: 'test-google-client-id',
      GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
      GITHUB_CLIENT_ID: 'test-github-client-id',
      GITHUB_CLIENT_SECRET: 'test-github-client-secret',
    },
    prisma,
    emailSender,
  });
  const urlhausMatch: Extract<UrlhausLookup, { status: 'match' }> = {
    status: 'match',
    entryId: 'integration-entry',
    threat: 'malware_download',
    urlStatus: 'offline',
    tags: ['integration-test'],
  };
  const app = createApp({
    auth,
    prisma,
    allowedOrigins: [origin],
    getGroqConfig: () => ({ apiKey: 'integration-test-key', model: 'integration-test-model' }),
    createGroqClient: () => createScannerTestClient(),
    getUrlhausAuthKey: () => 'integration-test-key',
    lookupUrlhaus: async (normalizedUrl) =>
      normalizedUrl.includes('clean.example.test')
        ? { status: 'no_match' }
        : urlhausMatch,
  });
  const server = app.listen(port, '127.0.0.1');
  await once(server, 'listening');

  try {
    await context.test('connects only to the guarded local auth-test database', async () => {
      const result =
        await prisma.$queryRaw<Array<Record<string, number>>>`SELECT 1 AS connected`;
      assert.deepEqual(result, [{ connected: 1 }]);
    });

    let userId: string | undefined;
    let sessionCookie = '';

    await context.test('registers a user, sends verification, and maps the profile name', async () => {
      const response = await sendAuthRequest(origin, '/sign-up/email', {
        name: '  Integration Test User  ',
        email,
        password: 'StrongPass!234',
        callbackURL: `${origin}/dashboard`,
      });
      assert.equal(response.ok, true, `Registration failed with status ${response.status}.`);
      const payload: unknown = await response.json();
      assert.ok(isRecord(payload) && isRecord(payload.user));
      assert.equal(payload.user.name, 'Integration Test User');
      assert.equal(payload.user.email, email);
      assert.equal(payload.user.emailVerified, false);
      if (typeof payload.user.id !== 'string') {
        assert.fail('Registration did not return a user ID.');
      }
      userId = payload.user.id;

      const profile = await prisma.profile.findUnique({
        where: { authUserId: userId },
        select: {
          authUserId: true,
          name: true,
          email: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      assert.ok(profile);
      assert.equal(profile.authUserId, userId);
      assert.equal(profile.name, 'Integration Test User');
      assert.equal(profile.email, email);
      assert.ok(profile.createdAt instanceof Date);
      assert.ok(profile.updatedAt instanceof Date);
      assert.ok(deliveredVerificationEmails.includes(email));
      sessionCookie = getCookieHeader(response);
    });

    await context.test('workspace identity and verification status come from PostgreSQL', async () => {
      assert.ok(userId);
      const profile = await prisma.profile.findUniqueOrThrow({
        where: { authUserId: userId },
        select: { name: true, email: true },
      });
      const profileName = 'Database Profile Name';
      const profileEmail = `profile-view-${randomUUID()}@example.test`;
      await prisma.profile.update({
        where: { authUserId: userId },
        data: { name: profileName, email: profileEmail },
      });
      await prisma.user.update({
        where: { id: userId },
        data: { emailVerified: true },
      });

      try {
        const response = await fetch(`${origin}/api/account/workspace`, {
          headers: { Origin: origin, Cookie: sessionCookie },
        });
        assert.equal(response.status, 200);
        const payload: unknown = await response.json();
        assert.ok(isRecord(payload) && isRecord(payload.user));
        assert.equal(payload.user.name, profileName);
        assert.equal(payload.user.email, profileEmail);
        assert.equal(payload.user.emailVerified, true);
        assert.equal(typeof payload.user.profileCreatedAt, 'string');
        assert.equal(typeof payload.user.profileUpdatedAt, 'string');
      } finally {
        await prisma.profile.update({
          where: { authUserId: userId },
          data: { name: profile.name, email: profile.email },
        });
        await prisma.user.update({
          where: { id: userId },
          data: { emailVerified: false },
        });
      }
    });

    await context.test('rejects duplicate email registration', async () => {
      const response = await sendAuthRequest(origin, '/sign-up/email', {
        name: 'Duplicate User',
        email,
        password: 'StrongPass!234',
        callbackURL: `${origin}/dashboard`,
      });
      assert.equal(response.ok, false);
      assert.equal(
        await prisma.profile.count({ where: { authUserId: userId } }),
        1,
      );
    });

    await context.test('rejects incorrect credentials', async () => {
      const response = await sendAuthRequest(origin, '/sign-in/email', {
        email,
        password: 'WrongPass!234',
      });
      assert.equal(response.ok, false);
    });

    await context.test('logs in and retrieves the authenticated session', async () => {
      assert.ok(userId);
      await prisma.profile.update({
        where: { authUserId: userId },
        data: { name: 'Stale Stored Name' },
      });

      const login = await sendAuthRequest(origin, '/sign-in/email', {
        email,
        password: 'StrongPass!234',
      });
      assert.equal(login.ok, true, `Login failed with status ${login.status}.`);
      sessionCookie = getCookieHeader(login);

      const response = await sendAuthRequest(origin, '/get-session', undefined, sessionCookie);
      assert.equal(response.ok, true);
      const payload: unknown = await response.json();
      assert.ok(isRecord(payload) && isRecord(payload.user));
      assert.equal(payload.user.id, userId);
      assert.equal(payload.user.name, 'Integration Test User');
      assert.equal(payload.user.email, email);

      const profile = await prisma.profile.findUniqueOrThrow({
        where: { authUserId: userId },
        select: { name: true, email: true },
      });
      assert.deepEqual(profile, {
        name: 'Integration Test User',
        email,
      });
    });

    await context.test('logs out and invalidates the session', async () => {
      const logout = await sendAuthRequest(origin, '/sign-out', {}, sessionCookie);
      assert.equal(logout.ok, true, `Logout failed with status ${logout.status}.`);

      const response = await sendAuthRequest(origin, '/get-session', undefined, sessionCookie);
      assert.equal(response.ok, true);
      assert.equal(await response.json(), null);
    });

    await context.test('signs in again after logout', async () => {
      const login = await sendAuthRequest(origin, '/sign-in/email', {
        email,
        password: 'StrongPass!234',
      });
      assert.equal(login.ok, true, `Second login failed with status ${login.status}.`);
      sessionCookie = getCookieHeader(login);

      const response = await sendAuthRequest(origin, '/get-session', undefined, sessionCookie);
      assert.equal(response.ok, true);
      const payload: unknown = await response.json();
      assert.ok(isRecord(payload) && isRecord(payload.user));
      assert.equal(payload.user.id, userId);
      assert.equal(payload.user.email, email);
    });

    await context.test('persists all authenticated scanner reports for the session owner', async () => {
      assert.ok(userId);
      const profile = await prisma.profile.findUnique({
        where: { authUserId: userId },
        select: { id: true },
      });
      assert.ok(profile);

      const scans = [
        {
          path: '/api/analyze/message',
          body: {
            message: 'Please verify your account immediately using this link.',
            userId: 'untrusted-client-user',
          },
          scanType: 'MESSAGE',
        },
        {
          path: '/api/analyze/url',
          body: { url: 'https://malware.example.test/download' },
          scanType: 'URL',
        },
        {
          path: '/api/analyze/url',
          body: { url: 'https://clean.example.test/' },
          scanType: 'URL',
        },
        {
          path: '/api/analyze/call',
          body: { transcript: 'The caller said: Please share your OTP to unlock my account.' },
          scanType: 'CALL',
        },
      ] as const;
      const responseReportIds: string[] = [];

      for (const scan of scans) {
        const response = await sendScannerRequest(
          origin,
          scan.path,
          scan.body,
          sessionCookie,
        );
        assert.equal(response.status, 200, `${scan.scanType} scan failed.`);
        const report: unknown = await response.json();
        assert.ok(isRecord(report));
        assert.equal(report.scanType, scan.scanType);
        assert.equal(report.persistenceStatus, 'saved');
        assert.equal(report.status, 'COMPLETED');
        if (typeof report.reportId === 'string') responseReportIds.push(report.reportId);
      }

      const storedReports = await prisma.scanReport.findMany({
        where: { userId: profile.id, createdAt: { gte: startedAt } },
        include: { threatIndicators: true },
        orderBy: { createdAt: 'asc' },
      });
      assert.equal(storedReports.length, 4);
      assert.deepEqual(
        storedReports.map((report) => report.scanType).sort(),
        ['CALL', 'MESSAGE', 'URL', 'URL'],
      );
      assert.ok(storedReports.every((report) =>
        report.status === 'COMPLETED' &&
        Array.isArray(report.findings) &&
        Array.isArray(report.recommendations),
      ));
      assert.equal(
        storedReports.reduce((count, report) => count + report.threatIndicators.length, 0),
        3,
      );
      assert.equal(responseReportIds.length, 4);

      const vaultResponse = await fetch(`${origin}/api/account/vault`, {
        headers: { Origin: origin, Cookie: sessionCookie },
      });
      assert.equal(vaultResponse.status, 200);
      assert.equal(vaultResponse.headers.get('cache-control'), 'private, no-store');
      const vaultPayload: unknown = await vaultResponse.json();
      assert.ok(isRecord(vaultPayload) && Array.isArray(vaultPayload.reports));
      assert.equal(vaultPayload.reports.length, 4);
      assert.ok(vaultPayload.reports.every((report) =>
        isRecord(report) &&
        Array.isArray(report.findings) &&
        Array.isArray(report.threatIndicators),
      ));
    });

    await context.test('guest scans remain ephemeral', async () => {
      assert.ok(userId);
      const profile = await prisma.profile.findUnique({
        where: { authUserId: userId },
        select: { id: true },
      });
      assert.ok(profile);
      const before = await prisma.scanReport.count({ where: { userId: profile.id } });

      const response = await sendScannerRequest(origin, '/api/analyze/message', {
        message: 'Please verify your account immediately using this link.',
      });
      assert.equal(response.status, 200);
      const report: unknown = await response.json();
      assert.ok(isRecord(report));
      assert.equal(report.persistenceStatus, 'guest');
      assert.equal(
        await prisma.scanReport.count({ where: { userId: profile.id } }),
        before,
      );
    });

    await context.test('workspace reports are isolated to the authenticated profile', async () => {
      const otherEmail = `auth-integration-other-${randomUUID()}@example.test`;
      testEmails.push(otherEmail);
      const registration = await sendAuthRequest(origin, '/sign-up/email', {
        name: 'Other Integration User',
        email: otherEmail,
        password: 'StrongPass!234',
        callbackURL: `${origin}/dashboard`,
      });
      assert.equal(registration.ok, true);

      const login = await sendAuthRequest(origin, '/sign-in/email', {
        email: otherEmail,
        password: 'StrongPass!234',
      });
      assert.equal(login.ok, true);
      const otherCookie = getCookieHeader(login);
      const otherScan = await sendScannerRequest(
        origin,
        '/api/analyze/message',
        { message: 'Please verify your account immediately using this link.' },
        otherCookie,
      );
      assert.equal(otherScan.status, 200);
      const otherScanReport: unknown = await otherScan.json();
      assert.ok(isRecord(otherScanReport));
      assert.equal(otherScanReport.persistenceStatus, 'saved');

      const ownWorkspace = await fetch(`${origin}/api/account/workspace`, {
        headers: { Origin: origin, Cookie: sessionCookie },
      });
      const otherWorkspace = await fetch(`${origin}/api/account/workspace`, {
        headers: { Origin: origin, Cookie: otherCookie },
      });
      const ownVault = await fetch(`${origin}/api/account/vault`, {
        headers: { Origin: origin, Cookie: sessionCookie },
      });
      const otherVault = await fetch(`${origin}/api/account/vault`, {
        headers: { Origin: origin, Cookie: otherCookie },
      });
      assert.equal(ownWorkspace.status, 200);
      assert.equal(otherWorkspace.status, 200);
      assert.equal(ownVault.status, 200);
      assert.equal(otherVault.status, 200);
      const ownPayload: unknown = await ownWorkspace.json();
      const otherPayload: unknown = await otherWorkspace.json();
      const ownVaultPayload: unknown = await ownVault.json();
      const otherVaultPayload: unknown = await otherVault.json();
      assert.ok(isRecord(ownPayload) && Array.isArray(ownPayload.recentScans));
      assert.ok(isRecord(otherPayload) && Array.isArray(otherPayload.recentScans));
      assert.ok(isRecord(ownVaultPayload) && Array.isArray(ownVaultPayload.reports));
      assert.ok(isRecord(otherVaultPayload) && Array.isArray(otherVaultPayload.reports));
      const otherUser = await prisma.user.findUnique({
        where: { email: otherEmail },
        select: { id: true },
      });
      assert.ok(otherUser);
      const otherProfile = await prisma.profile.findUnique({
        where: { authUserId: otherUser.id },
        select: { id: true },
      });
      assert.ok(otherProfile);
      const otherReports = await prisma.scanReport.findMany({
        where: { userId: otherProfile.id, createdAt: { gte: startedAt } },
        select: { id: true },
      });
      assert.equal(otherPayload.recentScans.length, otherReports.length);
      assert.equal(otherReports.length, 1);
      assert.equal(otherVaultPayload.reports.length, otherReports.length);
      const otherReportId = otherReports[0]?.id;
      assert.ok(otherReportId);
      assert.equal(
        ownPayload.recentScans.some((report) =>
          isRecord(report) && report.id === otherReportId,
        ),
        false,
      );
      assert.equal(
        otherPayload.recentScans.some((report) =>
          isRecord(report) && report.id === otherReportId,
        ),
        true,
      );
      assert.equal(
        ownVaultPayload.reports.some((report) =>
          isRecord(report) && report.id === otherReportId,
        ),
        false,
      );
      assert.equal(
        otherVaultPayload.reports.some((report) =>
          isRecord(report) && report.id === otherReportId,
        ),
        true,
      );
    });

    await context.test('builds Google and GitHub authorization URLs without contacting providers', async () => {
      for (const provider of ['google', 'github'] as const) {
        const response = await sendAuthRequest(origin, '/sign-in/social', {
          provider,
          callbackURL: `${origin}/dashboard`,
          errorCallbackURL: `${origin}/login?authError=oauth`,
          disableRedirect: true,
        });
        assert.equal(response.ok, true, `${provider} provider was not configured.`);
        const payload: unknown = await response.json();
        assert.ok(isRecord(payload) && typeof payload.url === 'string');
        const authorizationUrl = new URL(payload.url);
        assert.equal(
          authorizationUrl.hostname,
          provider === 'google' ? 'accounts.google.com' : 'github.com',
        );
        assert.equal(
          authorizationUrl.searchParams.get('redirect_uri'),
          `${origin}/api/auth/callback/${provider}`,
        );
      }
    });

    await context.test('maps Google provider identity data to one persistent profile', async () => {
      const googleEmail = `google-profile-${randomUUID()}@example.test`;
      testEmails.push(googleEmail);
      const googleUser = await prisma.user.create({
        data: {
          id: randomUUID(),
          name: 'Google Provider User',
          email: googleEmail,
          emailVerified: true,
        },
      });

      await syncAuthUserProfile(prisma, googleUser);
      await syncAuthUserProfile(prisma, googleUser);

      const profile = await prisma.profile.findUnique({
        where: { authUserId: googleUser.id },
        select: {
          authUserId: true,
          name: true,
          email: true,
          authUser: { select: { emailVerified: true } },
        },
      });
      assert.deepEqual(profile, {
        authUserId: googleUser.id,
        name: 'Google Provider User',
        email: googleEmail,
        authUser: { emailVerified: true },
      });
      assert.equal(
        await prisma.profile.count({ where: { authUserId: googleUser.id } }),
        1,
      );

      await syncAuthUserProfile(prisma, {
        id: googleUser.id,
        name: '   ',
        email: '',
      });
      const unchanged = await prisma.profile.findUniqueOrThrow({
        where: { authUserId: googleUser.id },
        select: { name: true, email: true },
      });
      assert.deepEqual(unchanged, {
        name: 'Google Provider User',
        email: googleEmail,
      });
    });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });

    for (const testEmail of testEmails) {
      const user = await prisma.user.findUnique({
        where: { email: testEmail },
        select: { id: true },
      });
      if (user) {
        const profile = await prisma.profile.findUnique({
          where: { authUserId: user.id },
          select: { id: true },
        });
        if (profile) {
          await prisma.scanReport.deleteMany({
            where: { userId: profile.id, createdAt: { gte: startedAt } },
          });
        }
        await prisma.profile.deleteMany({ where: { authUserId: user.id } });
        await prisma.user.delete({ where: { id: user.id } });
      }
      await prisma.verification.deleteMany({
        where: { identifier: testEmail, createdAt: { gte: startedAt } },
      });
    }
    try {
      await prisma.$disconnect();
    } finally {
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousNodeEnv;
    }
  }
});
