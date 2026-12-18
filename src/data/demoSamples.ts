import type { ThreatReport } from '@/src/types/security';

export const MESSAGE_SAMPLES = [
  {
    id: 'phishing-bank',
    label: 'Sample: Urgent Bank Lockout SMS',
    content:
      'SECURITY ALERT: Your Horizon Bank checking account has been temporarily suspended due to unusual login activity. Verify your identity within 2 hours to avoid permanent closure and fee charges: https://horizon-secure-verify.support-portal.click/auth/login. Reply STOP to opt out.',
  },
  {
    id: 'benign-receipt',
    label: 'Sample: Routine Appointment Reminder',
    content:
      'Hi Maya, this is a reminder for your dental checkup with Dr. Patel tomorrow at 10:30 AM at Oakridge Clinic. Please reply C to confirm or call our front desk at (555) 014-8920 if you need to reschedule.',
  },
];

export const CALL_TRANSCRIPT_SAMPLES = [
  {
    id: 'vishing-bank-otp',
    label: 'Sample: Fraudulent Bank Fraud-Desk Call',
    transcript:
      'Caller: "Hello, this is Marcus Vance from the Federal Fraud Prevention Unit at your bank. We detected an unauthorized $2,400 wire transfer from your savings account 12 minutes ago. If we do not reverse it right now, your funds will be frozen for 90 days and a warrant may be issued for negligence."\nRecipient: "Wait, let me hang up and call the number on the back of my card."\nCaller: "Do NOT hang up—if you disconnect, the automated hold locks your account and the fraudster completes the transfer. Read me the 6-digit verification code we just texted to your phone so I can cancel the wire immediately. Keep this confidential while our investigation is active."',
  },
  {
    id: 'benign-pharmacy',
    label: 'Sample: Legitimate Pharmacy Pickup Notice',
    transcript:
      'Caller: "Hello, this is an automated courtesy call from Maple Street Pharmacy. Your prescription is ready for pickup during regular business hours Monday through Saturday. No payment or personal information is needed over the phone. Please call us back at our listed store number if you have any questions."',
  },
];

export const INITIAL_DEMO_HISTORY: ThreatReport[] = [
  {
    id: 'demo-msg-101',
    category: 'message',
    inputPreview: 'SECURITY ALERT: Your Horizon Bank checking account has been temporarily suspended...',
    rawInput: MESSAGE_SAMPLES[0].content,
    riskLevel: 'HIGH',
    riskScore: 92,
    summary: 'High-confidence phishing message combining artificial urgency with a deceptive lookalike domain.',
    explanation:
      'This message pressures the recipient with an immediate 2-hour account closure deadline and directs them to an unverified third-party domain masquerading as a bank login portal.',
    suspiciousPhrases: [
      'temporarily suspended',
      'within 2 hours to avoid permanent closure',
      'horizon-secure-verify.support-portal.click',
    ],
    detectedIndicators: [
      {
        label: 'Artificial Urgency',
        severity: 'high',
        detail: 'Forces rapid action with a 2-hour deadline and threat of permanent closure.',
      },
      {
        label: 'Suspicious Redirect Domain',
        severity: 'high',
        detail: 'Uses an unrelated ".click" domain mimicking a bank support portal.',
      },
      {
        label: 'Credential Harvesting Pattern',
        severity: 'medium',
        detail: 'Requests immediate identity verification via an external login path.',
      },
    ],
    recommendedActions: [
      'Do not tap or open the link included in the message.',
      'Open your bank’s official app or type its known website directly into your browser.',
      'Report the SMS to your mobile carrier and delete the message.',
    ],
    timestamp: '2026-12-17T08:45:00.000Z',
    mode: 'demo',
    isDemoRecord: true,
  },
  {
    id: 'demo-url-102',
    category: 'url',
    inputPreview: 'https://www.nist.gov/cyberframework',
    rawInput: 'https://www.nist.gov/cyberframework',
    riskLevel: 'SAFE',
    riskScore: 4,
    summary: 'Official U.S. government domain using encrypted HTTPS with clean structural characteristics.',
    explanation:
      'The URL points to nist.gov over HTTPS with no obfuscated parameters, IP literals, or lookalike character substitutions.',
    suspiciousPhrases: [],
    detectedIndicators: [
      {
        label: 'Encrypted Transport (HTTPS)',
        severity: 'low',
        detail: 'Uses standard TLS transport encryption.',
      },
      {
        label: 'Official Government TLD (.gov)',
        severity: 'low',
        detail: 'Restricted top-level domain requiring verified institutional registration.',
      },
    ],
    recommendedActions: [
      'Proceed normally while ensuring your browser shows a valid TLS certificate.',
    ],
    urlDetails: {
      normalizedUrl: 'https://www.nist.gov/cyberframework',
      protocol: 'https',
      hostname: 'www.nist.gov',
      tld: '.gov',
      hasIpAddress: false,
      hasPunycode: false,
      subdomainDepth: 1,
      dnsResolved: true,
      verificationStatus: 'verified',
    },
    timestamp: '2026-12-17T07:20:00.000Z',
    mode: 'demo',
    isDemoRecord: true,
  },
  {
    id: 'demo-call-103',
    category: 'call',
    inputPreview: 'Caller: "Hello, this is Marcus Vance from the Federal Fraud Prevention Unit..."',
    rawInput: CALL_TRANSCRIPT_SAMPLES[0].transcript,
    riskLevel: 'HIGH',
    riskScore: 95,
    summary: 'Severe voice-phishing transcript exhibiting OTP theft, authority impersonation, and isolation tactics.',
    explanation:
      'The caller claims to represent a fraud unit, uses legal and financial threats to prevent critical thinking, demands a 6-digit SMS code, and explicitly blocks the victim from hanging up to verify.',
    suspiciousPhrases: [
      'warrant may be issued',
      'Do NOT hang up',
      'Read me the 6-digit verification code',
      'Keep this confidential',
    ],
    detectedIndicators: [
      {
        label: 'OTP / 2FA Code Harvesting',
        severity: 'high',
        detail: 'Explicitly asks the target to read back a 6-digit SMS verification code.',
      },
      {
        label: 'Anti-Verification Isolation',
        severity: 'high',
        detail: 'Pressures the caller not to hang up or dial the official number on their card.',
      },
      {
        label: 'Authority & Threat Escalation',
        severity: 'high',
        detail: 'Invokes a "Federal Fraud Prevention Unit" and threatens a warrant and 90-day freeze.',
      },
    ],
    recommendedActions: [
      'Hang up immediately and never share one-time passcodes over the phone.',
      'Call the customer support number printed on the back of your bank card.',
      'Change your online banking password if any account details were disclosed.',
    ],
    timestamp: '2026-12-16T18:10:00.000Z',
    mode: 'demo',
    isDemoRecord: true,
  },
  {
    id: 'demo-url-104',
    category: 'url',
    inputPreview: 'https://portal.northstar-logistics-example.io/invoice/4810',
    rawInput: 'https://portal.northstar-logistics-example.io/invoice/4810',
    riskLevel: 'UNKNOWN',
    riskScore: null,
    summary: 'Verification unavailable for this unindexed custom domain; structural checks found no obvious exploit tokens.',
    explanation:
      'Although the URL uses HTTPS and shows no IP literal or punycode spoofing, external threat-feed reputation and live domain ownership cannot be verified in offline demo mode.',
    suspiciousPhrases: [],
    detectedIndicators: [
      {
        label: 'Unverified Domain Reputation',
        severity: 'medium',
        detail: 'No verified threat-feed record is available in Demo Mode for this domain.',
      },
    ],
    recommendedActions: [
      'Confirm the invoice link directly with the sender through an independent channel.',
      'Connect Live AI & DNS verification before trusting unfamiliar invoice portals.',
    ],
    urlDetails: {
      normalizedUrl: 'https://portal.northstar-logistics-example.io/invoice/4810',
      protocol: 'https',
      hostname: 'portal.northstar-logistics-example.io',
      tld: '.io',
      hasIpAddress: false,
      hasPunycode: false,
      subdomainDepth: 1,
      dnsResolved: false,
      verificationStatus: 'unverified',
    },
    timestamp: '2026-12-16T14:05:00.000Z',
    mode: 'demo',
    isDemoRecord: true,
  },
];
