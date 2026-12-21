import 'dotenv/config';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { RequestHandler } from 'express';
import cors, { type CorsOptions } from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  RateLimitError,
} from 'groq-sdk';
import {
  disconnectPrisma,
  getPrismaClient,
  getRuntimeDatabaseUrl,
} from './config/prisma.js';
import type { PrismaClient } from '../generated/prisma/client.js';
import { AuthConfigurationError, createAuth } from './config/auth.js';
import { getTrustedOrigins } from './config/trustedOrigins.js';
import {
  analyzeMessageWithGroq,
  createGroqMessageClient,
  InvalidGroqResponseError,
} from './services/groqMessageAnalyzer.js';
import type { GroqMessageClient } from './services/groqMessageAnalyzer.js';
import { explainUrlhausMatch } from './services/urlhausGroqExplainer.js';
import {
  analyzeCallTranscriptWithGroq,
  InvalidCallAnalysisError,
} from './services/groqCallAnalyzer.js';
import {
  lookupUrlhaus,
  normalizeHttpUrl,
  UrlInputError,
  UrlhausLookupError,
} from './services/urlhausService.js';
import type {
  UrlhausLookup,
  UrlhausLookupFunction,
  UrlInputErrorCode,
} from './services/urlhausService.js';
import { createSecurityReport } from './services/securityReport.js';
import type {
  SecurityReportDraft,
  SecurityScanType,
  SecuritySourceStatus,
} from './services/securityReport.js';
import { persistScanReport } from './services/scanReportPersistence.js';

type CorsOriginHandler = Extract<
  NonNullable<CorsOptions['origin']>,
  (...parameters: never[]) => unknown
>;

const maxMessageLength = 10_000;
const maxCallTranscriptLength = 10_000;
const callAnalysisDisclaimer =
  'AI-generated assessment based only on the submitted transcript; it is not verified threat intelligence. Never share OTPs, PINs, passwords, or banking credentials with callers.';
const urlAnalysisDisclaimer =
  'A URLhaus no-match does not prove a URL is safe. Any AI explanation is supplemental and not independently verified threat intelligence.';

interface AppDependencies {
  getGroqConfig?: () => { apiKey?: string; model?: string };
  createGroqClient?: (apiKey: string) => GroqMessageClient;
  getUrlhausAuthKey?: () => string | undefined;
  lookupUrlhaus?: UrlhausLookupFunction;
  authHandler?: RequestHandler;
  auth?: ReturnType<typeof createAuth>;
  prisma?: PrismaClient;
  allowedOrigins?: string[];
}

export function createApp(dependencies: AppDependencies = {}) {
  const app = express();
  const allowedOrigins = new Set(dependencies.allowedOrigins ?? getTrustedOrigins());
  let auth = dependencies.auth;
  if (!auth && !dependencies.authHandler) {
    try {
      auth = createAuth();
    } catch (error) {
      if (!(error instanceof AuthConfigurationError)) throw error;
      console.error(`Authentication is unavailable: ${error.message}`);
    }
  }
  const authHandler = dependencies.authHandler ??
    (auth
      ? toNodeHandler(auth)
      : ((_request: Request, response: Response) => {
          response.status(503).json({
            code: 'AUTH_UNAVAILABLE',
            error: 'Authentication is not configured on this server.',
          });
        }));
  const loggedAuthHandler: RequestHandler = (request, response, next) => {
    response.once('finish', () => {
      if (response.statusCode >= 500) {
        console.error('Authentication request failed.', {
          method: request.method,
          path: request.path,
          status: response.statusCode,
        });
      }
    });
    authHandler(request, response, next);
  };
  const getGroqConfig =
    dependencies.getGroqConfig ??
    (() => ({
      apiKey: process.env.GROQ_API_KEY?.trim(),
      model: process.env.GROQ_MODEL?.trim(),
    }));
  const createGroqClient = dependencies.createGroqClient ?? createGroqMessageClient;
  const getUrlhausAuthKey =
    dependencies.getUrlhausAuthKey ??
    (() => process.env.URLHAUS_AUTH_KEY?.trim());
  const queryUrlhaus = dependencies.lookupUrlhaus ?? lookupUrlhaus;

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    origin(
      origin: Parameters<CorsOriginHandler>[0],
      callback: Parameters<CorsOriginHandler>[1],
    ) {
      callback(null, !origin || allowedOrigins.has(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  }));

  const authenticationRateLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request: Request, response: Response) => {
      response.status(429).json({
        code: 'AUTH_RATE_LIMITED',
        error: 'Too many authentication requests. Please try again later.',
      });
    },
  });

  app.all('/api/auth/*splat', authenticationRateLimit, loggedAuthHandler);
  app.use(express.json({ limit: '64kb' }));

  const urlAnalysisRateLimit = rateLimit({
    windowMs: 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request: Request, response: Response) => {
      sendFailedSecurityReport(response, 429, 'URL', {
        code: 'URL_SCAN_RATE_LIMITED',
        error: 'Too many URL scans. Please try again later.',
        aiStatus: 'not_run',
        threatIntelligenceStatus: 'not_run',
      });
    },
  });
  const callAnalysisRateLimit = rateLimit({
    windowMs: 60_000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request: Request, response: Response) => {
      sendFailedSecurityReport(response, 429, 'CALL', {
        code: 'CALL_SCAN_RATE_LIMITED',
        error: 'Too many call transcript analyses. Please try again later.',
        aiStatus: 'not_run',
      });
    },
  });

  app.get('/api/health', async (_request: Request, response: Response) => {
    try {
      getRuntimeDatabaseUrl();
    } catch {
      response.status(503).json({
        status: 'error',
        database: 'unconfigured',
        message: 'Database is not configured.',
      });
      return;
    }

    try {
      await getPrismaClient().$queryRaw`SELECT 1`;
      response.status(200).json({
        status: 'ok',
        database: 'connected',
      });
    } catch {
      console.error('Database health check failed.');
      response.status(503).json({
        status: 'error',
        database: 'unavailable',
        message: 'Database connection is unavailable.',
      });
    }
  });

  app.get('/api/account/workspace', async (request: Request, response: Response) => {
    if (!auth) {
      response.status(503).json({
        code: 'AUTH_UNAVAILABLE',
        error: 'Authentication is not configured on this server.',
      });
      return;
    }

    let session: Awaited<ReturnType<typeof auth.api.getSession>>;
    try {
      session = await auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      });
    } catch {
      console.error('Account session verification failed.');
      response.status(503).json({
        code: 'SESSION_UNAVAILABLE',
        error: 'Your account session could not be verified.',
      });
      return;
    }

    if (!session) {
      response.status(401).json({
        code: 'AUTHENTICATION_REQUIRED',
        error: 'Sign in to view your personal workspace.',
      });
      return;
    }

    try {
      const prisma = dependencies.prisma ?? getPrismaClient();
      const profile = await prisma.profile.findUnique({
        where: { authUserId: session.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          updatedAt: true,
          authUser: { select: { emailVerified: true } },
        },
      });

      if (!profile || !profile.authUser) {
        response.status(404).json({
          code: 'PROFILE_NOT_FOUND',
          error: 'Your personal profile is not available.',
        });
        return;
      }

      const ownedReports = { userId: profile.id };
      const [totalScans, highRiskScans, mediumRiskScans, lowRiskScans, recentScans] =
        await Promise.all([
          prisma.scanReport.count({ where: ownedReports }),
          prisma.scanReport.count({ where: { ...ownedReports, riskLevel: 'HIGH' } }),
          prisma.scanReport.count({ where: { ...ownedReports, riskLevel: 'MEDIUM' } }),
          prisma.scanReport.count({ where: { ...ownedReports, riskLevel: 'LOW' } }),
          prisma.scanReport.findMany({
            where: ownedReports,
            orderBy: { createdAt: 'desc' },
            take: 10,
            select: {
              id: true,
              scanType: true,
              riskLevel: true,
              status: true,
              createdAt: true,
              explanation: true,
              findings: true,
              recommendations: true,
            },
          }),
        ]);

      response.status(200).json({
        user: {
          id: session.user.id,
          name: profile.name?.trim() || session.user.name,
          email: profile.email?.trim() || session.user.email,
          emailVerified: profile.authUser.emailVerified,
          profileCreatedAt: profile.createdAt.toISOString(),
          profileUpdatedAt: profile.updatedAt.toISOString(),
        },
        stats: { totalScans, highRiskScans, mediumRiskScans, lowRiskScans },
        recentScans: recentScans.map((report) => ({
          ...report,
          createdAt: report.createdAt.toISOString(),
          findings: normalizeWorkspaceFindings(report.findings),
          recommendations: normalizeWorkspaceRecommendations(report.recommendations),
        })),
      });
    } catch {
      console.error('Personal workspace query failed.');
      response.status(503).json({
        code: 'WORKSPACE_UNAVAILABLE',
        error: 'Your personal workspace is temporarily unavailable.',
      });
    }
  });

  app.get('/api/account/vault', async (request: Request, response: Response) => {
    response.set('Cache-Control', 'private, no-store');

    if (!auth) {
      response.status(503).json({
        code: 'AUTH_UNAVAILABLE',
        error: 'Authentication is not configured on this server.',
      });
      return;
    }

    let session: Awaited<ReturnType<typeof auth.api.getSession>>;
    try {
      session = await auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      });
    } catch {
      console.error('Security vault session verification failed.');
      response.status(503).json({
        code: 'SESSION_UNAVAILABLE',
        error: 'Your account session could not be verified.',
      });
      return;
    }

    if (!session) {
      response.status(401).json({
        code: 'AUTHENTICATION_REQUIRED',
        error: 'Sign in to view your security vault.',
      });
      return;
    }

    try {
      const prisma = dependencies.prisma ?? getPrismaClient();
      const profile = await prisma.profile.findUnique({
        where: { authUserId: session.user.id },
        select: { id: true },
      });

      if (!profile) {
        response.status(404).json({
          code: 'PROFILE_NOT_FOUND',
          error: 'Your personal profile is not available.',
        });
        return;
      }

      const reports = await prisma.scanReport.findMany({
        where: { userId: profile.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          scanType: true,
          riskLevel: true,
          status: true,
          createdAt: true,
          explanation: true,
          findings: true,
          recommendations: true,
          threatIndicators: {
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              type: true,
              value: true,
              evidence: true,
              confidence: true,
              createdAt: true,
            },
          },
        },
      });

      response.status(200).json({
        reports: reports.map((report) => ({
          ...report,
          createdAt: report.createdAt.toISOString(),
          findings: normalizeWorkspaceFindings(report.findings),
          recommendations: normalizeWorkspaceRecommendations(report.recommendations),
          threatIndicators: report.threatIndicators.map((indicator) => ({
            ...indicator,
            createdAt: indicator.createdAt.toISOString(),
          })),
        })),
      });
    } catch {
      console.error('Security vault query failed.');
      response.status(503).json({
        code: 'VAULT_UNAVAILABLE',
        error: 'Your security vault is temporarily unavailable.',
      });
    }
  });

  const sendAuthenticatedScanReport = async <T extends SecurityReportDraft>(
    request: Request,
    response: Response,
    statusCode: number,
    draft: T,
  ) => {
    const persistenceStatus = await persistScanReport(draft, {
      getSession: async () => {
        if (!auth) return null;
        return auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        });
      },
      getPrisma: () => dependencies.prisma ?? getPrismaClient(),
    });

    sendSecurityReport(response, statusCode, {
      ...draft,
      persistenceStatus,
    });
  };

  const sendAuthenticatedFailedReport = async (
    request: Request,
    response: Response,
    statusCode: number,
    scanType: SecurityScanType,
    error: {
      code: string;
      error: string;
      aiStatus: 'not_run' | 'not_configured' | 'unavailable';
      threatIntelligenceStatus?:
        | 'match'
        | 'no_match'
        | 'unavailable'
        | 'not_configured'
        | 'not_run';
    },
  ) => {
    await sendAuthenticatedScanReport(
      request,
      response,
      statusCode,
      createFailedSecurityReportDraft(scanType, error),
    );
  };

  app.post('/api/analyze/message', async (request: Request, response: Response) => {
    const { message } = request.body ?? {};

    if (typeof message !== 'string' || message.trim().length === 0) {
      sendSecurityReport(response, 400, {
        scanType: 'MESSAGE',
        riskLevel: 'UNKNOWN',
        status: 'FAILED',
        explanation: 'A non-empty message string is required.',
        findings: [],
        recommendations: ['Submit message text to receive an analysis.'],
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_run' },
          threatIntelligence: { source: 'none', status: 'not_applicable' },
        },
        code: 'EMPTY_MESSAGE',
        error: 'A non-empty message string is required.',
      });
      return;
    }

    if (message.length > maxMessageLength) {
      sendSecurityReport(response, 413, {
        scanType: 'MESSAGE',
        riskLevel: 'UNKNOWN',
        status: 'FAILED',
        explanation: `Message must not exceed ${maxMessageLength} characters.`,
        findings: [],
        recommendations: ['Submit a shorter message for analysis.'],
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_run' },
          threatIntelligence: { source: 'none', status: 'not_applicable' },
        },
        code: 'MESSAGE_TOO_LONG',
        error: `Message must not exceed ${maxMessageLength} characters.`,
      });
      return;
    }

    const { apiKey, model } = getGroqConfig();
    if (!apiKey || !model) {
      await sendAuthenticatedScanReport(request, response, 503, {
        scanType: 'MESSAGE',
        riskLevel: 'UNKNOWN',
        status: 'FAILED',
        explanation: 'Message analysis is unavailable because the AI provider is not configured.',
        findings: [],
        recommendations: ['Try the analysis again later.'],
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_configured' },
          threatIntelligence: { source: 'none', status: 'not_applicable' },
        },
        code: 'AI_PROVIDER_NOT_CONFIGURED',
        error: 'Message analysis is unavailable because the AI provider is not configured.',
      });
      return;
    }

    try {
      const analysis = await analyzeMessageWithGroq(
        createGroqClient(apiKey),
        model,
        message,
      );
      await sendAuthenticatedScanReport(request, response, 200, {
        scanType: 'MESSAGE',
        status: 'COMPLETED',
        sourceStatus: {
          ai: { source: 'Groq', status: 'available' },
          threatIntelligence: { source: 'none', status: 'not_applicable' },
        },
        ...analysis,
        disclaimer:
          'AI-generated assessment only; this is not verified against live threat intelligence.',
      });
    } catch (error) {
      if (error instanceof InvalidGroqResponseError) {
        await sendAuthenticatedFailedReport(request, response, 502, 'MESSAGE', {
          code: 'AI_INVALID_RESPONSE',
          error: 'The AI provider returned an unusable analysis. Please try again.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof APIConnectionTimeoutError) {
        await sendAuthenticatedFailedReport(request, response, 504, 'MESSAGE', {
          code: 'AI_PROVIDER_TIMEOUT',
          error: 'The AI provider did not respond in time. Please try again.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof RateLimitError || getProviderStatus(error) === 429) {
        await sendAuthenticatedFailedReport(request, response, 429, 'MESSAGE', {
          code: 'AI_PROVIDER_RATE_LIMITED',
          error: 'The AI provider is temporarily rate-limiting requests. Please try again later.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (
        error instanceof APIConnectionError ||
        (error instanceof APIError && (error.status === 503 || error.status >= 500))
      ) {
        await sendAuthenticatedFailedReport(request, response, 503, 'MESSAGE', {
          code: 'AI_PROVIDER_UNAVAILABLE',
          error: 'The AI provider is temporarily unavailable. Please try again later.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof APIError) {
        await sendAuthenticatedFailedReport(request, response, 502, 'MESSAGE', {
          code: 'AI_PROVIDER_ERROR',
          error: 'The AI provider could not complete the analysis.',
          aiStatus: 'unavailable',
        });
        return;
      }

      console.error('Message analysis provider request failed.');
      await sendAuthenticatedFailedReport(request, response, 502, 'MESSAGE', {
        code: 'AI_PROVIDER_ERROR',
        error: 'The AI provider could not complete the analysis.',
        aiStatus: 'unavailable',
      });
    }
  });

  app.post(
    '/api/analyze/call',
    callAnalysisRateLimit,
    async (request: Request, response: Response) => {
    const submittedTranscript = isRecord(request.body)
      ? request.body.transcript
      : undefined;

    if (typeof submittedTranscript !== 'string') {
      sendSecurityReport(response, 400, {
        scanType: 'CALL',
        riskLevel: 'UNKNOWN',
        status: 'FAILED',
        explanation: 'A transcript string is required.',
        findings: [],
        recommendations: ['Submit transcript text for analysis.'],
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_run' },
          threatIntelligence: { source: 'none', status: 'not_applicable' },
        },
        code: 'TRANSCRIPT_REQUIRED',
        error: 'A transcript string is required.',
      });
      return;
    }

    if (submittedTranscript.trim().length === 0) {
      sendSecurityReport(response, 400, {
        scanType: 'CALL',
        riskLevel: 'UNKNOWN',
        status: 'FAILED',
        explanation: 'A non-empty transcript is required.',
        findings: [],
        recommendations: ['Submit transcript text for analysis.'],
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_run' },
          threatIntelligence: { source: 'none', status: 'not_applicable' },
        },
        code: 'EMPTY_TRANSCRIPT',
        error: 'A non-empty transcript is required.',
      });
      return;
    }

    if (submittedTranscript.length > maxCallTranscriptLength) {
      sendSecurityReport(response, 413, {
        scanType: 'CALL',
        riskLevel: 'UNKNOWN',
        status: 'FAILED',
        explanation: `Transcript must not exceed ${maxCallTranscriptLength} characters.`,
        findings: [],
        recommendations: ['Submit a shorter transcript for analysis.'],
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_run' },
          threatIntelligence: { source: 'none', status: 'not_applicable' },
        },
        code: 'TRANSCRIPT_TOO_LONG',
        error: `Transcript must not exceed ${maxCallTranscriptLength} characters.`,
      });
      return;
    }

    const { apiKey, model } = getGroqConfig();
    if (!apiKey || !model) {
      await sendAuthenticatedFailedReport(request, response, 503, 'CALL', {
        code: 'AI_PROVIDER_NOT_CONFIGURED',
        error: 'Call analysis is unavailable because the AI provider is not configured.',
        aiStatus: 'not_configured',
      });
      return;
    }

    try {
      const analysis = await analyzeCallTranscriptWithGroq(
        createGroqClient(apiKey),
        model,
        submittedTranscript,
      );
      await sendAuthenticatedScanReport(request, response, 200, {
        scanType: 'CALL',
        status: 'COMPLETED',
        sourceStatus: {
          ai: { source: 'Groq', status: 'available' },
          threatIntelligence: { source: 'none', status: 'not_applicable' },
        },
        ...analysis,
        disclaimer: callAnalysisDisclaimer,
      });
    } catch (error) {
      if (error instanceof InvalidCallAnalysisError) {
        await sendAuthenticatedFailedReport(request, response, 502, 'CALL', {
          code: 'AI_INVALID_RESPONSE',
          error: 'The AI provider returned an unusable call analysis.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof APIConnectionTimeoutError) {
        await sendAuthenticatedFailedReport(request, response, 504, 'CALL', {
          code: 'AI_PROVIDER_TIMEOUT',
          error: 'The AI provider did not respond in time. Please try again.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof RateLimitError || getProviderStatus(error) === 429) {
        await sendAuthenticatedFailedReport(request, response, 429, 'CALL', {
          code: 'AI_PROVIDER_RATE_LIMITED',
          error: 'The AI provider is temporarily rate-limiting requests. Please try again later.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (
        error instanceof APIConnectionError ||
        (error instanceof APIError && (error.status === 503 || error.status >= 500))
      ) {
        await sendAuthenticatedFailedReport(request, response, 503, 'CALL', {
          code: 'AI_PROVIDER_UNAVAILABLE',
          error: 'The AI provider is temporarily unavailable. Please try again later.',
          aiStatus: 'unavailable',
        });
        return;
      }

      console.error('Call transcript analysis provider request failed.');
      await sendAuthenticatedFailedReport(request, response, 502, 'CALL', {
        code: 'AI_PROVIDER_ERROR',
        error: 'The AI provider could not complete the call analysis.',
        aiStatus: 'unavailable',
      });
    }
    },
  );

  app.post(
    '/api/analyze/url',
    urlAnalysisRateLimit,
    async (request: Request, response: Response) => {
    const submittedUrl = isRecord(request.body) ? request.body.url : undefined;
    let normalizedUrl: string;
    try {
      normalizedUrl = normalizeHttpUrl(submittedUrl);
    } catch (error) {
      if (error instanceof UrlInputError) {
        const statusCode = error.code === 'URL_TOO_LONG' ? 413 : 400;
        sendSecurityReport(response, statusCode, {
          scanType: 'URL',
          riskLevel: 'UNKNOWN',
          status: 'FAILED',
          explanation: urlInputErrorMessage(error.code),
          findings: [],
          recommendations: ['Submit a valid HTTP or HTTPS URL for lookup.'],
          sourceStatus: {
            ai: { source: 'Groq', status: 'not_run' },
            threatIntelligence: { source: 'URLhaus', status: 'not_run' },
          },
          code: error.code,
          error: urlInputErrorMessage(error.code),
        });
        return;
      }
      throw error;
    }

    const authKey = getUrlhausAuthKey();
    if (!authKey) {
      await sendAuthenticatedScanReport(request, response, 503, {
        scanType: 'URL',
        riskLevel: 'UNKNOWN',
        status: 'FAILED',
        explanation: 'URLhaus lookup is not configured, so the URL risk cannot be determined.',
        findings: [],
        recommendations: ['Retry the lookup when URLhaus is configured.'],
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_run' },
          threatIntelligence: { source: 'URLhaus', status: 'not_configured' },
        },
        code: 'URLHAUS_NOT_CONFIGURED',
        error: 'URLhaus lookup is not configured, so the URL risk cannot be determined.',
        threatIntelligence: {
          source: 'URLhaus',
          lookupStatus: 'not_configured',
        },
        aiAnalysis: { status: 'not_run' },
        disclaimer: urlAnalysisDisclaimer,
      });
      return;
    }

    let lookup: UrlhausLookup;
    try {
      lookup = await queryUrlhaus(normalizedUrl, authKey);
    } catch (error) {
      const code =
        error instanceof UrlhausLookupError
          ? error.code
          : 'URLHAUS_UNAVAILABLE';
      await sendAuthenticatedScanReport(request, response, 503, {
        scanType: 'URL',
        riskLevel: 'UNKNOWN',
        status: 'FAILED',
        explanation: 'URLhaus could not complete the lookup, so the URL risk cannot be determined.',
        findings: [],
        recommendations: [
          'Do not treat this URL as safe while threat-intelligence lookup is unavailable.',
        ],
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_run' },
          threatIntelligence: { source: 'URLhaus', status: 'unavailable' },
        },
        code,
        error: 'URLhaus could not complete the lookup, so the URL risk cannot be determined.',
        threatIntelligence: {
          source: 'URLhaus',
          lookupStatus: 'unavailable',
        },
        aiAnalysis: { status: 'not_run' },
        disclaimer: urlAnalysisDisclaimer,
      });
      return;
    }

    if (lookup.status === 'no_match') {
      await sendAuthenticatedScanReport(request, response, 200, {
        scanType: 'URL',
        riskLevel: 'LOW',
        status: 'COMPLETED',
        explanation:
          'URLhaus has no listing for this URL. A no-match does not establish that the URL is safe.',
        findings: [],
        recommendations: [
          'Verify the destination through a trusted channel before opening the link.',
        ],
        confidence: 0.5,
        sourceStatus: {
          ai: { source: 'Groq', status: 'not_run' },
          threatIntelligence: { source: 'URLhaus', status: 'no_match' },
        },
        threatIntelligence: {
          source: 'URLhaus',
          lookupStatus: 'no_match',
        },
        aiAnalysis: { status: 'not_run' },
        disclaimer: urlAnalysisDisclaimer,
      });
      return;
    }

    const evidence = `URLhaus entry ${lookup.entryId} lists ${lookup.threat}; listing status: ${lookup.urlStatus}.`;
    const groqConfig = getGroqConfig();
    let aiAnalysis:
      | { status: 'available'; explanation: string }
      | { status: 'not_configured' }
      | { status: 'unavailable'; errorCode: 'AI_PROVIDER_UNAVAILABLE' };
    let aiSourceStatus: 'available' | 'not_configured' | 'unavailable';
    if (!groqConfig.apiKey || !groqConfig.model) {
      aiAnalysis = { status: 'not_configured' };
      aiSourceStatus = 'not_configured';
    } else {
      try {
        const aiExplanation = await explainUrlhausMatch(
          createGroqClient(groqConfig.apiKey),
          groqConfig.model,
          lookup,
        );
        aiAnalysis = { status: 'available', explanation: aiExplanation };
        aiSourceStatus = 'available';
      } catch {
        aiAnalysis = {
          status: 'unavailable',
          errorCode: 'AI_PROVIDER_UNAVAILABLE',
        };
        aiSourceStatus = 'unavailable';
      }
    }

    await sendAuthenticatedScanReport(request, response, 200, {
      scanType: 'URL',
      riskLevel: 'HIGH',
      status: 'COMPLETED',
      explanation: evidence,
      findings: [
        {
          indicator: 'URLhaus malware URL listing',
          evidence,
          severity: 'HIGH',
          source: 'URLhaus',
        },
      ],
      recommendations: [
        'Do not visit or download content from this URL.',
        'If it was received in a message, remove it and report it to your security team.',
      ],
      confidence: 1,
      sourceStatus: {
        ai: { source: 'Groq', status: aiSourceStatus },
        threatIntelligence: { source: 'URLhaus', status: 'match' },
      },
      threatIntelligence: {
        source: 'URLhaus',
        lookupStatus: 'match',
        entryId: lookup.entryId,
        reference: `https://urlhaus.abuse.ch/url/${lookup.entryId}/`,
        threat: lookup.threat,
        urlStatus: lookup.urlStatus,
        tags: lookup.tags,
      },
      aiAnalysis,
      disclaimer: urlAnalysisDisclaimer,
    });
    },
  );

  const requestErrorHandler: ErrorRequestHandler = (
    error: unknown,
    request: Request,
    response: Response,
    next: NextFunction,
  ) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    const errorType =
      typeof error === 'object' && error !== null && 'type' in error
        ? error.type
        : undefined;

    const scanType =
      request.path === '/api/analyze/message'
        ? 'MESSAGE'
        : request.path === '/api/analyze/url'
          ? 'URL'
          : request.path === '/api/analyze/call'
            ? 'CALL'
            : undefined;

    if (errorType === 'entity.parse.failed') {
      if (scanType) {
        sendFailedSecurityReport(response, 400, scanType, {
          code: 'INVALID_JSON',
          error: 'Request body must contain valid JSON.',
          aiStatus: 'not_run',
          threatIntelligenceStatus: 'not_run',
        });
        return;
      }
      response.status(400).json({
        code: 'INVALID_JSON',
        error: 'Request body must contain valid JSON.',
      });
      return;
    }

    if (errorType === 'entity.too.large') {
      if (scanType) {
        sendFailedSecurityReport(response, 413, scanType, {
          code: 'REQUEST_BODY_TOO_LARGE',
          error: 'Request body exceeds the allowed size.',
          aiStatus: 'not_run',
          threatIntelligenceStatus: 'not_run',
        });
        return;
      }
      response.status(413).json({
        code: 'REQUEST_BODY_TOO_LARGE',
        error: 'Request body exceeds the allowed size.',
      });
      return;
    }

    console.error('Unhandled API request error.');
    if (scanType) {
      sendFailedSecurityReport(response, 500, scanType, {
        code: 'INTERNAL_SERVER_ERROR',
        error: 'An unexpected server error occurred.',
        aiStatus: 'unavailable',
        threatIntelligenceStatus: 'unavailable',
      });
      return;
    }
    response.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      error: 'An unexpected server error occurred.',
    });
  };

  app.use(requestErrorHandler);
  return app;
}

function sendSecurityReport<T extends SecurityReportDraft>(
  response: Response,
  statusCode: number,
  draft: T,
): void {
  response.status(statusCode).json(createSecurityReport(draft));
}

function sendFailedSecurityReport(
  response: Response,
  statusCode: number,
  scanType: SecurityScanType,
  error: {
    code: string;
    error: string;
    aiStatus: 'not_run' | 'not_configured' | 'unavailable';
    threatIntelligenceStatus?:
      | 'match'
      | 'no_match'
      | 'unavailable'
      | 'not_configured'
      | 'not_run';
  },
): void {
  sendSecurityReport(
    response,
    statusCode,
    createFailedSecurityReportDraft(scanType, error),
  );
}

function createFailedSecurityReportDraft(
  scanType: SecurityScanType,
  error: {
    code: string;
    error: string;
    aiStatus: 'not_run' | 'not_configured' | 'unavailable';
    threatIntelligenceStatus?:
      | 'match'
      | 'no_match'
      | 'unavailable'
      | 'not_configured'
      | 'not_run';
  },
): SecurityReportDraft & { code: string; error: string } {
  const threatIntelligenceStatus = error.threatIntelligenceStatus;
  const recommendations =
    scanType === 'CALL'
      ? ['Do not disclose credentials to callers; retry the analysis later.']
      : scanType === 'URL'
        ? ['Do not treat this URL as safe while analysis is unavailable.']
        : ['Try the analysis again later.'];

  return {
    scanType,
    riskLevel: 'UNKNOWN',
    status: 'FAILED',
    explanation: error.error,
    findings: [],
    recommendations,
    sourceStatus: {
      ai: { source: 'Groq', status: error.aiStatus },
      threatIntelligence:
        scanType === 'URL'
          ? {
              source: 'URLhaus',
              status: threatIntelligenceStatus ?? 'not_run',
            }
          : { source: 'none', status: 'not_applicable' },
    },
    code: error.code,
    error: error.error,
  };
}

function urlInputErrorMessage(code: UrlInputErrorCode): string {
  switch (code) {
    case 'URL_REQUIRED':
      return 'A non-empty URL string is required.';
    case 'URL_TOO_LONG':
      return 'URL must not exceed 2048 characters.';
    case 'UNSUPPORTED_URL_PROTOCOL':
      return 'Only HTTP and HTTPS URLs are supported.';
    case 'URL_CREDENTIALS_NOT_ALLOWED':
      return 'URLs containing embedded credentials are not allowed.';
    case 'INVALID_URL':
      return 'A valid absolute HTTP or HTTPS URL is required.';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeWorkspaceFindings(value: unknown): Array<{
  indicator: string;
  evidence: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  source?: string;
}> {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!isRecord(item)) return [];
    const indicator = typeof item.indicator === 'string'
      ? item.indicator
      : typeof item.label === 'string'
        ? item.label
        : null;
    const evidence = typeof item.evidence === 'string'
      ? item.evidence
      : typeof item.detail === 'string'
        ? item.detail
        : null;
    const rawSeverity = typeof item.severity === 'string'
      ? item.severity.toUpperCase()
      : '';
    if (
      !indicator ||
      !evidence ||
      (rawSeverity !== 'LOW' && rawSeverity !== 'MEDIUM' && rawSeverity !== 'HIGH')
    ) {
      return [];
    }

    return [{
      indicator,
      evidence,
      severity: rawSeverity,
      ...(typeof item.source === 'string' ? { source: item.source } : {}),
    }];
  });
}

function normalizeWorkspaceRecommendations(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((recommendation): recommendation is string =>
        typeof recommendation === 'string',
      )
    : [];
}

function getProviderStatus(error: unknown): number | undefined {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number'
  ) {
    return error.status;
  }
  return undefined;
}

function startServer(): void {
  const port = Number(process.env.PORT ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  const server = createApp().listen(port, '0.0.0.0', () => {
    console.info(`AEGIS ONE API listening on port ${port}.`);
  });

  let isShuttingDown = false;
  function shutdown(signal: NodeJS.Signals): void {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.info(`Received ${signal}; closing the API server.`);

    server.close((error?: Error) => {
      if (error) {
        console.error('HTTP server shutdown failed.');
        process.exitCode = 1;
      }

      void disconnectPrisma().then(
        () => console.info('Prisma client disconnected.'),
        () => {
          console.error('Prisma client shutdown failed.');
          process.exitCode = 1;
        },
      );
    });
  }

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  startServer();
}
