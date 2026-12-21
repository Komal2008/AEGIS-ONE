import type {
  AnalysisMode,
  HealthStatus,
  RiskLevel,
  ScanCategory,
  ThreatIndicator,
  ThreatReport,
  UrlDomainInfo,
} from '@/src/types/security';
import { securityApi, SecurityApiError } from '@/src/services/apiClient';

export class AnalysisApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'AnalysisApiError';
    this.status = status;
    this.code = code;
  }
}

export async function fetchHealthStatus(): Promise<HealthStatus> {
  return {
    backendAvailable: await securityApi.checkHealth(),
  };
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makePreview(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 90 ? `${clean.slice(0, 87)}...` : clean;
}

const KNOWN_VERIFIED_DOMAINS = new Set([
  'nist.gov',
  'www.nist.gov',
  'cisa.gov',
  'www.cisa.gov',
  'usa.gov',
  'www.usa.gov',
  'google.com',
  'www.google.com',
  'microsoft.com',
  'www.microsoft.com',
  'apple.com',
  'www.apple.com',
  'github.com',
]);

const SUSPICIOUS_TLDS = new Set([
  '.top',
  '.xyz',
  '.click',
  '.zip',
  '.mov',
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
  '.work',
  '.support',
  '.rest',
]);

export function runDemoAnalysis(category: ScanCategory, rawInput: string): ThreatReport {
  const trimmed = rawInput.trim();
  const timestamp = new Date().toISOString();

  if (category === 'message') {
    return analyzeDemoMessage(trimmed, timestamp);
  }
  if (category === 'url') {
    return analyzeDemoUrl(trimmed, timestamp);
  }
  return analyzeDemoCall(trimmed, timestamp);
}

function analyzeDemoMessage(text: string, timestamp: string): ThreatReport {
  const lower = text.toLowerCase();
  const indicators: ThreatIndicator[] = [];
  const phrases: string[] = [];

  const urgencyPatterns = [
    'within 2 hours',
    'within 24 hours',
    'immediately',
    'urgent',
    'act now',
    'account suspended',
    'temporarily suspended',
    'permanent closure',
    'final warning',
    'expires today',
  ];
  const credentialPatterns = [
    'verify your identity',
    'confirm your password',
    'update your payment',
    'ssn',
    'social security',
    'pin',
    'one-time code',
    'otp',
    'click here to login',
    'unlock your account',
  ];
  const financialPatterns = [
    'wire transfer',
    'gift card',
    'crypto',
    'bitcoin',
    'unclaimed prize',
    'refund pending',
    'fee charges',
    'overdue invoice',
  ];

  const extractMatch = (pattern: string) => {
    const idx = lower.indexOf(pattern);
    if (idx !== -1) {
      phrases.push(text.slice(idx, idx + pattern.length));
      return true;
    }
    return false;
  };

  let score = 8;

  const urgencyHits = urgencyPatterns.filter(extractMatch);
  if (urgencyHits.length > 0) {
    score += Math.min(35, urgencyHits.length * 18);
    indicators.push({
      label: 'Artificial Urgency & Pressure',
      severity: urgencyHits.length > 1 ? 'high' : 'medium',
      detail: 'Uses time pressure or account lockout threats to rush a decision.',
    });
  }

  const credHits = credentialPatterns.filter(extractMatch);
  if (credHits.length > 0) {
    score += Math.min(35, credHits.length * 22);
    indicators.push({
      label: 'Credential or Identity Request',
      severity: 'high',
      detail: 'Prompts for login verification, personal details, or authentication codes.',
    });
  }

  const finHits = financialPatterns.filter(extractMatch);
  if (finHits.length > 0) {
    score += Math.min(30, finHits.length * 18);
    indicators.push({
      label: 'Financial Lure or Payment Demand',
      severity: 'medium',
      detail: 'References unexpected charges, transfers, refunds, or gift cards.',
    });
  }

  const urlMatches = text.match(/https?:\/\/[^\s]+/gi) ?? [];
  if (urlMatches.length > 0) {
    const hasRiskyUrl = urlMatches.some((u) => {
      const lu = u.toLowerCase();
      return (
        lu.includes('verify') ||
        lu.includes('secure-') ||
        lu.includes('login') ||
        Array.from(SUSPICIOUS_TLDS).some((tld) => lu.includes(tld))
      );
    });
    if (hasRiskyUrl) {
      score += 28;
      phrases.push(...urlMatches);
      indicators.push({
        label: 'Suspicious Embedded Link',
        severity: 'high',
        detail: 'Contains an embedded URL with phishing-style keywords or a high-risk domain suffix.',
      });
    } else {
      score += 8;
      indicators.push({
        label: 'Embedded External Link',
        severity: 'low',
        detail: 'Includes a hyperlink; verify the destination before opening.',
      });
    }
  }

  score = Math.min(98, score);

  let riskLevel: RiskLevel = 'SAFE';
  if (score >= 60) {
    riskLevel = 'HIGH';
  } else if (score >= 28) {
    riskLevel = 'MEDIUM';
  }

  const uniquePhrases = Array.from(new Set(phrases)).slice(0, 8);

  if (riskLevel === 'HIGH') {
    return {
      id: createId(),
      category: 'message',
      inputPreview: makePreview(text),
      rawInput: text,
      riskLevel,
      riskScore: score,
      summary: 'High-risk phishing patterns detected in Demo Mode inspection.',
      explanation:
        'Demo Mode pattern analysis identified multiple social engineering signals commonly found in credential-theft or payment-scam messages, such as urgent deadlines paired with verification links.',
      suspiciousPhrases: uniquePhrases,
      detectedIndicators: indicators,
      recommendedActions: [
        'Do not click links or reply to the sender.',
        'Navigate independently to the organization’s official website or app.',
        'Block the sender and delete the message.',
      ],
      timestamp,
      mode: 'demo',
    };
  }

  if (riskLevel === 'MEDIUM') {
    return {
      id: createId(),
      category: 'message',
      inputPreview: makePreview(text),
      rawInput: text,
      riskLevel,
      riskScore: score,
      summary: 'Moderate warning signs detected; verify sender authenticity before acting.',
      explanation:
        'Demo Mode detected partial urgency or verification phrasing that warrants caution. Confirm the message through a trusted secondary contact method.',
      suspiciousPhrases: uniquePhrases,
      detectedIndicators: indicators,
      recommendedActions: [
        'Verify the sender’s address or phone number against an official directory.',
        'Avoid entering passwords or payment details from links inside the message.',
      ],
      timestamp,
      mode: 'demo',
    };
  }

  return {
    id: createId(),
    category: 'message',
    inputPreview: makePreview(text),
    rawInput: text,
    riskLevel: 'SAFE',
    riskScore: score,
    summary: 'No common phishing or coercion patterns matched in Demo Mode inspection.',
    explanation:
      'Demo Mode did not detect urgency traps, credential requests, or suspicious link markers in this text. Still exercise standard caution with unexpected senders.',
    suspiciousPhrases: [],
    detectedIndicators:
      indicators.length > 0
        ? indicators
        : [
            {
              label: 'No Coercive Language Matched',
              severity: 'low',
              detail: 'Text lacks common phishing urgency or credential-harvesting markers.',
            },
          ],
    recommendedActions: [
      'Confirm you recognize the sender before sharing sensitive details.',
    ],
    timestamp,
    mode: 'demo',
  };
}

function analyzeDemoUrl(rawUrl: string, timestamp: string): ThreatReport {
  const candidate = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const parsed = new URL(candidate);
  const hostname = parsed.hostname.toLowerCase();
  const parts = hostname.split('.').filter(Boolean);
  const tld = parts.length > 1 ? `.${parts[parts.length - 1]}` : '';
  const hasIpAddress = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.includes(':');
  const hasPunycode = parts.some((p) => p.startsWith('xn--'));
  const subdomainDepth = Math.max(0, parts.length - 2);

  const indicators: ThreatIndicator[] = [];
  const suspiciousPhrases: string[] = [];
  let threatPoints = 0;

  if (parsed.protocol === 'http:') {
    threatPoints += 25;
    suspiciousPhrases.push('http://');
    indicators.push({
      label: 'Unencrypted HTTP Protocol',
      severity: 'medium',
      detail: 'Connection does not enforce TLS encryption.',
    });
  }

  if (hasIpAddress) {
    threatPoints += 45;
    suspiciousPhrases.push(hostname);
    indicators.push({
      label: 'Raw IP Address Host',
      severity: 'high',
      detail: 'Legitimate consumer portals rarely direct users to bare IP addresses.',
    });
  }

  if (hasPunycode) {
    threatPoints += 40;
    suspiciousPhrases.push(hostname);
    indicators.push({
      label: 'Punycode Homograph Encoding',
      severity: 'high',
      detail: 'Domain uses xn-- encoding that can disguise lookalike characters.',
    });
  }

  if (parsed.username || parsed.password) {
    threatPoints += 40;
    indicators.push({
      label: 'Embedded Userinfo Authority (@)',
      severity: 'high',
      detail: 'Uses an @ symbol in the authority section to obscure the real destination.',
    });
  }

  if (SUSPICIOUS_TLDS.has(tld)) {
    threatPoints += 25;
    suspiciousPhrases.push(tld);
    indicators.push({
      label: `High-Abuse TLD (${tld})`,
      severity: 'medium',
      detail: 'This top-level domain is frequently used in disposable phishing campaigns.',
    });
  }

  const lowerFull = parsed.toString().toLowerCase();
  const brandSpoofTokens = ['paypa1', 'arnazon', 'micros0ft', 'app1e', 'verify-account', 'security-check', 'signin'];
  const matchedTokens = brandSpoofTokens.filter((t) => lowerFull.includes(t));
  if (matchedTokens.length > 0) {
    threatPoints += 40;
    suspiciousPhrases.push(...matchedTokens);
    indicators.push({
      label: 'Lookalike or Credential Lure Tokens',
      severity: 'high',
      detail: `URL path or hostname contains deceptive tokens (${matchedTokens.join(', ')}).`,
    });
  }

  if (subdomainDepth >= 3) {
    threatPoints += 20;
    indicators.push({
      label: 'Excessive Subdomain Nesting',
      severity: 'medium',
      detail: `${subdomainDepth} subdomain layers can mask the true registered domain.`,
    });
  }

  const isKnownVerified = KNOWN_VERIFIED_DOMAINS.has(hostname) && parsed.protocol === 'https:' && threatPoints === 0;

  let riskLevel: RiskLevel;
  let riskScore: number | null;
  let verificationStatus: UrlDomainInfo['verificationStatus'];
  let summary: string;
  let explanation: string;
  let recommendedActions: string[];

  if (threatPoints >= 50) {
    riskLevel = 'HIGH';
    riskScore = Math.min(97, threatPoints);
    verificationStatus = 'suspicious';
    summary = 'High-risk deceptive URL indicators detected in Demo Mode structural inspection.';
    explanation =
      'Multiple structural anomalies—such as lookalike characters, unencrypted transport, or high-risk domain suffixes—indicate this URL is likely unsafe.';
    recommendedActions = [
      'Do not open this URL or enter any credentials on the destination page.',
      'Visit the intended service by typing its official domain manually.',
    ];
  } else if (threatPoints >= 20) {
    riskLevel = 'MEDIUM';
    riskScore = threatPoints + 15;
    verificationStatus = 'suspicious';
    summary = 'Cautionary URL characteristics detected; proceed only if source is verified.';
    explanation =
      'Structural inspection flagged warning signs such as unencrypted HTTP or an uncommon domain suffix. Verify the sender before visiting.';
    recommendedActions = [
      'Verify who sent the link through a trusted secondary channel.',
      'Never submit passwords or payment information over unencrypted HTTP.',
    ];
  } else if (isKnownVerified) {
    riskLevel = 'SAFE';
    riskScore = 5;
    verificationStatus = 'verified';
    summary = 'Recognized official domain over HTTPS with clean structural checks.';
    explanation =
      'This URL points to a well-established domain using encrypted HTTPS and exhibits no obfuscation or lookalike characters.';
    indicators.push({
      label: 'Verified Sample Allowlist Match',
      severity: 'low',
      detail: 'Domain matches a known reference domain with clean HTTPS structure.',
    });
    recommendedActions = ['Proceed normally while checking your browser address bar.'];
  } else {
    // Critical rule: Never label an unverified URL as safe.
    riskLevel = 'UNKNOWN';
    riskScore = null;
    verificationStatus = 'unverified';
    summary = 'Verification unavailable in Demo Mode — external domain reputation cannot be confirmed.';
    explanation =
      'Structural parsing found no obvious exploit tokens, but Demo Mode cannot perform live DNS or threat-intelligence verification. AEGIS ONE never labels unverified links as safe.';
    indicators.push({
      label: 'Live Threat Intelligence Unavailable',
      severity: 'medium',
      detail: 'Domain reputation and live DNS status cannot be confirmed offline.',
    });
    recommendedActions = [
      'Enable Live AI & DNS verification or inspect the sender independently before opening.',
      'Avoid entering sensitive credentials on unfamiliar domains.',
    ];
  }

  return {
    id: createId(),
    category: 'url',
    inputPreview: rawUrl,
    rawInput: rawUrl,
    riskLevel,
    riskScore,
    summary,
    explanation,
    suspiciousPhrases: Array.from(new Set(suspiciousPhrases)),
    detectedIndicators: indicators,
    recommendedActions,
    urlDetails: {
      normalizedUrl: parsed.toString(),
      protocol: parsed.protocol.replace(':', ''),
      hostname,
      tld,
      hasIpAddress,
      hasPunycode,
      subdomainDepth,
      dnsResolved: isKnownVerified ? true : undefined,
      verificationStatus,
    },
    timestamp,
    mode: 'demo',
  };
}

function analyzeDemoCall(transcript: string, timestamp: string): ThreatReport {
  const lower = transcript.toLowerCase();
  const indicators: ThreatIndicator[] = [];
  const phrases: string[] = [];
  let score = 6;

  const checkGroup = (
    patterns: string[],
    label: string,
    severity: 'low' | 'medium' | 'high',
    detail: string,
    weight: number
  ) => {
    const matched: string[] = [];
    for (const p of patterns) {
      const idx = lower.indexOf(p);
      if (idx !== -1) {
        matched.push(transcript.slice(idx, idx + p.length));
      }
    }
    if (matched.length > 0) {
      phrases.push(...matched);
      score += weight;
      indicators.push({ label, severity, detail });
    }
  };

  checkGroup(
    ['do not hang up', 'don\'t hang up', 'keep this confidential', 'do not tell anyone', 'if you disconnect'],
    'Anti-Verification & Isolation Tactics',
    'high',
    'Discourages hanging up or calling an official number to confirm the claim.',
    30
  );

  checkGroup(
    ['6-digit', 'verification code', 'one-time', 'otp', 'passcode', 'read me the code', 'pin number'],
    'OTP / Security Code Request',
    'high',
    'Requests a one-time passcode or security PIN—legitimate institutions do not ask for this.',
    34
  );

  checkGroup(
    ['warrant', 'arrested', 'police', 'federal', 'irs', 'frozen for 90 days', 'legal action', 'lawsuit'],
    'Threatening Language & Authority Impersonation',
    'high',
    'Uses fear of arrest, warrants, or government/bank authority to compel compliance.',
    26
  );

  checkGroup(
    ['wire transfer', 'gift card', 'bitcoin', 'crypto', 'zelle', 'send money', 'reverse it right now'],
    'Urgent Money or Transfer Demand',
    'high',
    'Pressures immediate funds movement via irreversible payment channels.',
    28
  );

  checkGroup(
    ['right now', 'immediately', '12 minutes ago', 'today only', 'urgent'],
    'Artificial Time Pressure',
    'medium',
    'Creates panic to prevent the listener from pausing to think or verify.',
    14
  );

  score = Math.min(98, score);

  const riskLevel: RiskLevel = score >= 60 ? 'HIGH' : score >= 28 ? 'MEDIUM' : 'SAFE';

  if (riskLevel === 'HIGH') {
    return {
      id: createId(),
      category: 'call',
      inputPreview: makePreview(transcript),
      rawInput: transcript,
      riskLevel,
      riskScore: score,
      summary: 'High-confidence social engineering vishing script detected in transcript.',
      explanation:
        'The transcript contains classic phone-scam pressure tactics: impersonating an authority figure, demanding a verification code or payment, and discouraging you from hanging up to verify independently.',
      suspiciousPhrases: Array.from(new Set(phrases)),
      detectedIndicators: indicators,
      recommendedActions: [
        'Hang up immediately—legitimate banks and agencies never forbid you from calling back.',
        'Dial the official phone number printed on your card or official statement.',
        'Never read SMS verification codes, PINs, or remote-access codes to an incoming caller.',
      ],
      timestamp,
      mode: 'demo',
    };
  }

  if (riskLevel === 'MEDIUM') {
    return {
      id: createId(),
      category: 'call',
      inputPreview: makePreview(transcript),
      rawInput: transcript,
      riskLevel,
      riskScore: score,
      summary: 'Cautionary urgency signals found in transcript; verify caller independently.',
      explanation:
        'The transcript exhibits urgency or payment/verification language. Confirm the caller’s identity by dialing a published official number.',
      suspiciousPhrases: Array.from(new Set(phrases)),
      detectedIndicators: indicators,
      recommendedActions: [
        'End the call and dial the organization’s verified public phone number.',
        'Do not share account numbers or verification codes.',
      ],
      timestamp,
      mode: 'demo',
    };
  }

  return {
    id: createId(),
    category: 'call',
    inputPreview: makePreview(transcript),
    rawInput: transcript,
    riskLevel: 'SAFE',
    riskScore: score,
    summary: 'No common phone-scam pressure or credential theft patterns matched in transcript.',
    explanation:
      'Demo Mode transcript inspection found no demands for one-time codes, threats of legal action, or attempts to block independent verification.',
    suspiciousPhrases: [],
    detectedIndicators: [
      {
        label: 'No Coercive Vishing Indicators',
        severity: 'low',
        detail: 'Transcript contains no OTP requests, threats, or anti-verification language.',
      },
    ],
    recommendedActions: [
      'As a best practice, always use official contact numbers if you decide to call back.',
    ],
    timestamp,
    mode: 'demo',
  };
}

export async function analyzeThreat(params: {
  category: ScanCategory;
  input: string;
  mode: AnalysisMode;
}): Promise<ThreatReport> {
  const { category, input, mode } = params;

  if (mode === 'demo') {
    // Brief realistic settle delay for smooth scanner feedback
    await new Promise((resolve) => setTimeout(resolve, 650));
    return runDemoAnalysis(category, input);
  }

  try {
    const apiReport =
      category === 'message'
        ? await securityApi.analyzeMessage(input)
        : category === 'url'
          ? await securityApi.analyzeUrl(input)
          : await securityApi.analyzeCall(input);

    return {
      id: apiReport.reportId,
      reportId: apiReport.reportId,
      category,
      inputPreview:
        category === 'url'
          ? 'URL indicator (redacted)'
          : category === 'call'
            ? 'Call transcript (redacted)'
            : 'Message content (redacted)',
      rawInput: '',
      riskLevel: apiReport.riskLevel,
      riskScore: null,
      summary: apiReport.explanation,
      explanation: apiReport.explanation,
      suspiciousPhrases: [],
      detectedIndicators: apiReport.findings.map((finding) => {
        const severity: ThreatIndicator['severity'] =
          finding.severity === 'HIGH'
            ? 'high'
            : finding.severity === 'MEDIUM'
              ? 'medium'
              : 'low';
        return {
          label: finding.indicator,
          severity,
          detail: finding.evidence,
          source: finding.source,
        };
      }),
      recommendedActions: apiReport.recommendations,
      timestamp: apiReport.createdAt,
      mode: 'live',
      status: apiReport.status,
      persistenceStatus: apiReport.persistenceStatus,
      error: apiReport.error,
      code: apiReport.code,
      confidence: apiReport.confidence,
      sourceStatus: apiReport.sourceStatus,
      disclaimer: apiReport.disclaimer,
      threatIntelligence: apiReport.threatIntelligence,
      aiAnalysis: apiReport.aiAnalysis,
    };
  } catch (error) {
    if (error instanceof SecurityApiError) {
      throw new AnalysisApiError(error.message, error.status, error.code);
    }
    if (error instanceof Error) {
      throw new AnalysisApiError(
        'The analysis service could not complete the request.',
        0,
        'ANALYSIS_FAILED',
      );
    }
    throw new AnalysisApiError(
      'The analysis service could not complete the request.',
      0,
      'ANALYSIS_FAILED',
    );
  }
}

export function makeHistorySafeReport(report: ThreatReport): ThreatReport {
  const label =
    report.category === 'url'
      ? 'URL indicator (redacted)'
      : report.category === 'call'
        ? 'Call transcript (redacted)'
        : 'Message content (redacted)';

  return {
    ...report,
    inputPreview: label,
    rawInput: '',
    suspiciousPhrases: [],
    urlDetails: undefined,
    detectedIndicators:
      report.mode === 'live'
        ? report.detectedIndicators.map((indicator) => ({
            ...indicator,
            detail: 'Evidence omitted from saved history; available in the active scan result.',
          }))
        : report.detectedIndicators,
  };
}
