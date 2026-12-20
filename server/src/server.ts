import 'dotenv/config';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors, { type CorsOptions } from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  RateLimitError,
} from 'groq-sdk';
import { disconnectPrisma, getPrismaClient } from './config/prisma.js';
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
}

export function createApp(dependencies: AppDependencies = {}) {
  const app = express();
  const allowedOrigins = new Set(
    (process.env.CORS_ALLOWED_ORIGINS ??
      (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000'))
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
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
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
  }));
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
    if (!process.env.DATABASE_URL?.trim()) {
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
      sendSecurityReport(response, 503, {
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
      sendSecurityReport(response, 200, {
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
        sendFailedSecurityReport(response, 502, 'MESSAGE', {
          code: 'AI_INVALID_RESPONSE',
          error: 'The AI provider returned an unusable analysis. Please try again.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof APIConnectionTimeoutError) {
        sendFailedSecurityReport(response, 504, 'MESSAGE', {
          code: 'AI_PROVIDER_TIMEOUT',
          error: 'The AI provider did not respond in time. Please try again.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof RateLimitError || getProviderStatus(error) === 429) {
        sendFailedSecurityReport(response, 429, 'MESSAGE', {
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
        sendFailedSecurityReport(response, 503, 'MESSAGE', {
          code: 'AI_PROVIDER_UNAVAILABLE',
          error: 'The AI provider is temporarily unavailable. Please try again later.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof APIError) {
        sendFailedSecurityReport(response, 502, 'MESSAGE', {
          code: 'AI_PROVIDER_ERROR',
          error: 'The AI provider could not complete the analysis.',
          aiStatus: 'unavailable',
        });
        return;
      }

      console.error('Message analysis provider request failed.');
      sendFailedSecurityReport(response, 502, 'MESSAGE', {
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
      sendFailedSecurityReport(response, 503, 'CALL', {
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
      sendSecurityReport(response, 200, {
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
        sendFailedSecurityReport(response, 502, 'CALL', {
          code: 'AI_INVALID_RESPONSE',
          error: 'The AI provider returned an unusable call analysis.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof APIConnectionTimeoutError) {
        sendFailedSecurityReport(response, 504, 'CALL', {
          code: 'AI_PROVIDER_TIMEOUT',
          error: 'The AI provider did not respond in time. Please try again.',
          aiStatus: 'unavailable',
        });
        return;
      }

      if (error instanceof RateLimitError || getProviderStatus(error) === 429) {
        sendFailedSecurityReport(response, 429, 'CALL', {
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
        sendFailedSecurityReport(response, 503, 'CALL', {
          code: 'AI_PROVIDER_UNAVAILABLE',
          error: 'The AI provider is temporarily unavailable. Please try again later.',
          aiStatus: 'unavailable',
        });
        return;
      }

      console.error('Call transcript analysis provider request failed.');
      sendFailedSecurityReport(response, 502, 'CALL', {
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
      sendSecurityReport(response, 503, {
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
      sendSecurityReport(response, 503, {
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
      sendSecurityReport(response, 200, {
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

    sendSecurityReport(response, 200, {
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
  const threatIntelligenceStatus = error.threatIntelligenceStatus;
  const recommendations =
    scanType === 'CALL'
      ? ['Do not disclose credentials to callers; retry the analysis later.']
      : scanType === 'URL'
        ? ['Do not treat this URL as safe while analysis is unavailable.']
        : ['Try the analysis again later.'];

  sendSecurityReport(response, statusCode, {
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
  });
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
