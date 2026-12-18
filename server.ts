import dns from 'node:dns/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface UrlInspection {
  normalizedUrl: string;
  protocol: string;
  hostname: string;
  tld: string;
  hasIpAddress: boolean;
  hasPunycode: boolean;
  subdomainDepth: number;
  dnsResolved: boolean;
  structuralFlags: string[];
}

async function inspectUrlStructure(rawUrl: string): Promise<UrlInspection> {
  const trimmed = rawUrl.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(candidate);
  const hostname = parsed.hostname.toLowerCase();
  const parts = hostname.split('.').filter(Boolean);
  const tld = parts.length > 1 ? `.${parts[parts.length - 1]}` : '';
  const hasIpAddress = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.includes(':');
  const hasPunycode = parts.some((p) => p.startsWith('xn--'));
  const subdomainDepth = Math.max(0, parts.length - 2);

  let dnsResolved = false;
  try {
    await dns.lookup(hostname);
    dnsResolved = true;
  } catch {
    dnsResolved = false;
  }

  const structuralFlags: string[] = [];
  if (parsed.protocol === 'http:') {
    structuralFlags.push('Unencrypted HTTP protocol (lacks TLS transport security)');
  }
  if (hasIpAddress) {
    structuralFlags.push('Uses raw IP address instead of a registered domain name');
  }
  if (hasPunycode) {
    structuralFlags.push('Contains Internationalized Domain Name (punycode xn--) often used in homograph lookalikes');
  }
  if (parsed.username || parsed.password) {
    structuralFlags.push('Contains embedded @ userinfo credentials in URL authority');
  }
  if (subdomainDepth >= 3) {
    structuralFlags.push(`Deeply nested subdomain structure (${subdomainDepth} subdomain levels)`);
  }
  if (!dnsResolved) {
    structuralFlags.push('Domain DNS lookup did not resolve from server resolver');
  }

  return {
    normalizedUrl: parsed.toString(),
    protocol: parsed.protocol.replace(':', ''),
    hostname,
    tld,
    hasIpAddress,
    hasPunycode,
    subdomainDepth,
    dnsResolved,
    structuralFlags,
  };
}

const REPORT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    riskLevel: {
      type: 'string',
      enum: ['SAFE', 'MEDIUM', 'HIGH', 'UNKNOWN'],
      description:
        'Overall risk classification. Never mark an unverified URL with unresolved DNS or unconfirmable reputation as SAFE; use UNKNOWN instead.',
    },
    riskScore: {
      type: 'integer',
      description: 'Numeric risk score from 0 (safe) to 100 (critical threat). Use -1 if UNKNOWN.',
    },
    summary: {
      type: 'string',
      description: 'Concise 1-sentence executive summary of findings in plain language.',
    },
    explanation: {
      type: 'string',
      description:
        'Clear, non-technical 2-3 sentence explanation of why this content was classified this way.',
    },
    suspiciousPhrases: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Exact verbatim short phrases or URL tokens from the user input that triggered concern.',
    },
    detectedIndicators: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          severity: { type: 'string', enum: ['low', 'medium', 'high'] },
          detail: { type: 'string' },
        },
        required: ['label', 'severity', 'detail'],
      },
    },
    recommendedActions: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 4 practical, concrete next steps for the user.',
    },
  },
  required: [
    'riskLevel',
    'riskScore',
    'summary',
    'explanation',
    'suspiciousPhrases',
    'detectedIndicators',
    'recommendedActions',
  ],
} as const;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    const ai = getGeminiClient();
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(ai),
    });
  });

  app.post('/api/analyze', async (req, res) => {
    const { category, input } = req.body ?? {};

    if (category !== 'message' && category !== 'url' && category !== 'call') {
      res.status(400).json({ error: 'Invalid scan category. Expected message, url, or call.' });
      return;
    }

    if (typeof input !== 'string' || input.trim().length < 3) {
      res.status(400).json({ error: 'Please provide valid content to analyze.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'GEMINI_NOT_CONFIGURED',
        error:
          'Live AI service is not configured on this server (GEMINI_API_KEY missing). Switch to Demo Mode in Settings or configure GEMINI_API_KEY.',
      });
      return;
    }

    try {
      let urlInspection: UrlInspection | null = null;
      if (category === 'url') {
        try {
          urlInspection = await inspectUrlStructure(input);
        } catch {
          res.status(400).json({ error: 'The provided URL is malformed and cannot be parsed.' });
          return;
        }
      }

      const systemInstructions: Record<string, string> = {
        message:
          'You are AEGIS ONE, a cybersecurity threat analyst evaluating SMS, email, and chat messages for phishing, credential theft, financial fraud, and social engineering. Identify exact verbatim suspicious phrases from the text, explain tactics in plain language for non-technical users, and provide practical safety actions. Be accurate and avoid false alarms on ordinary benign messages.',
        url: 'You are AEGIS ONE, a cybersecurity analyst evaluating a URL and its technical inspection metadata. CRITICAL RULE: Never label an unverified URL as SAFE if DNS failed to resolve or reputation cannot be confidently assessed without live external threat-feed verification—use UNKNOWN when there are no malicious signals but verification is incomplete, and clearly distinguish clean well-established domains from suspicious/malicious URLs and unverified URLs. Never claim you fetched live webpage HTML.',
        call: 'You are AEGIS ONE, a cybersecurity analyst evaluating a pasted phone call transcript for voice phishing (vishing) and social engineering tactics: artificial urgency, threatening language, authority/bank/government impersonation, OTP/2FA code requests, money/gift-card/crypto transfers, or discouraging independent verification. CRITICAL RULE: State only what is observable in the pasted text transcript; never claim live call interception or voice-clone detection.',
      };

      const promptPayload =
        category === 'url' && urlInspection
          ? `Analyze this URL submission:\nRaw Input: ${input.trim()}\nNormalized URL: ${urlInspection.normalizedUrl}\nProtocol: ${urlInspection.protocol}\nHostname: ${urlInspection.hostname}\nTLD: ${urlInspection.tld}\nDNS Resolved: ${urlInspection.dnsResolved}\nHas IP Host: ${urlInspection.hasIpAddress}\nHas Punycode: ${urlInspection.hasPunycode}\nSubdomain Depth: ${urlInspection.subdomainDepth}\nStructural Flags: ${urlInspection.structuralFlags.join('; ') || 'None'}`
          : `Analyze this ${category === 'message' ? 'message/email' : 'call transcript'}:\n\n"""\n${input.trim().slice(0, 8000)}\n"""`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: promptPayload,
        system_instruction: systemInstructions[category],
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: REPORT_JSON_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Analysis engine returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        riskLevel: 'SAFE' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';
        riskScore: number;
        summary: string;
        explanation: string;
        suspiciousPhrases: string[];
        detectedIndicators: { label: string; severity: 'low' | 'medium' | 'high'; detail: string }[];
        recommendedActions: string[];
      };

      // Enforce URL safety guardrail server-side: never mark unresolved DNS as SAFE
      let finalRiskLevel = parsed.riskLevel;
      let finalRiskScore: number | null = parsed.riskScore >= 0 ? Math.min(100, Math.max(0, parsed.riskScore)) : null;

      if (category === 'url' && urlInspection && !urlInspection.dnsResolved && finalRiskLevel === 'SAFE') {
        finalRiskLevel = 'UNKNOWN';
        finalRiskScore = null;
      }

      if (finalRiskLevel === 'UNKNOWN') {
        finalRiskScore = null;
      }

      res.json({
        riskLevel: finalRiskLevel,
        riskScore: finalRiskScore,
        summary: parsed.summary,
        explanation: parsed.explanation,
        suspiciousPhrases: Array.isArray(parsed.suspiciousPhrases) ? parsed.suspiciousPhrases : [],
        detectedIndicators: Array.isArray(parsed.detectedIndicators) ? parsed.detectedIndicators : [],
        recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions : [],
        urlDetails: urlInspection
          ? {
              normalizedUrl: urlInspection.normalizedUrl,
              protocol: urlInspection.protocol,
              hostname: urlInspection.hostname,
              tld: urlInspection.tld,
              hasIpAddress: urlInspection.hasIpAddress,
              hasPunycode: urlInspection.hasPunycode,
              subdomainDepth: urlInspection.subdomainDepth,
              dnsResolved: urlInspection.dnsResolved,
              verificationStatus:
                finalRiskLevel === 'HIGH' || finalRiskLevel === 'MEDIUM'
                  ? 'suspicious'
                  : finalRiskLevel === 'SAFE'
                    ? 'verified'
                    : 'unverified',
            }
          : undefined,
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const message = errObj?.message || 'Unexpected error while analyzing content.';
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AEGIS ONE server listening on http://localhost:${PORT}`);
  });
}

startServer();
