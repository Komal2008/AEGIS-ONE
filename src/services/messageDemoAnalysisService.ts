export interface MessageDemoSample {
  id: 'bank-sms' | 'appointment-reminder';
  title: string;
  message: string;
}

export interface MessageDemoIndicator {
  label: string;
  detail: string;
  severity: 'high' | 'medium' | 'low' | 'context';
}

export interface MessageDemoResult {
  sampleId: MessageDemoSample['id'];
  risk: 'High' | 'Low';
  explanation: string;
  indicators: MessageDemoIndicator[];
  recommendedActions: string[];
}

export const MESSAGE_DEMO_SAMPLES: MessageDemoSample[] = [
  {
    id: 'bank-sms',
    title: 'Suspicious Bank SMS',
    message:
      'Your bank account will be blocked today. Verify your account immediately using this link and share your OTP to avoid suspension.',
  },
  {
    id: 'appointment-reminder',
    title: 'Routine Appointment Reminder',
    message:
      'Reminder: Your appointment is scheduled for tomorrow at 11:00 AM. Please contact the clinic through its official number if you need to reschedule.',
  },
];

const demoResults: Record<MessageDemoSample['id'], MessageDemoResult> = {
  'bank-sms': {
    sampleId: 'bank-sms',
    risk: 'High',
    explanation:
      'This illustrative sample combines an account-blocking threat with an urgent request to verify details and share a one-time passcode. Banks should not ask you to disclose an OTP in response to an unsolicited message.',
    indicators: [
      {
        label: 'Urgency and account threat',
        detail: '“Blocked today” and “immediately” pressure the recipient to act quickly.',
        severity: 'high',
      },
      {
        label: 'One-time passcode request',
        detail: 'The message asks the recipient to share an OTP, which can enable account access.',
        severity: 'high',
      },
      {
        label: 'Link-based verification request',
        detail: 'The message directs the recipient to verify through a link; no link destination is provided to inspect.',
        severity: 'medium',
      },
    ],
    recommendedActions: [
      'Do not reply or share an OTP, password, or other sign-in code.',
      'Do not follow the message link; contact the bank using the number on your card or its official app.',
      'Report or block the message using your carrier or bank’s official process.',
    ],
  },
  'appointment-reminder': {
    sampleId: 'appointment-reminder',
    risk: 'Low',
    explanation:
      'This illustrative sample gives an appointment time and suggests contacting the clinic through its official number. That wording contains fewer common pressure or credential-request cues, but it does not verify who sent the message.',
    indicators: [
      {
        label: 'No obvious urgency cue in this sample',
        detail: 'The text does not pressure the recipient to act immediately.',
        severity: 'context',
      },
      {
        label: 'No passcode or payment request in this sample',
        detail: 'The text does not ask for an OTP, password, or payment.',
        severity: 'context',
      },
    ],
    recommendedActions: [
      'If the reminder is unexpected, confirm it with the clinic using a number you already trust.',
      'Treat this low illustrative classification as a sample only, not confirmation of the sender’s identity.',
    ],
  },
};

export function analyzeMessageDemo(input: string): MessageDemoResult | null {
  const sample = MESSAGE_DEMO_SAMPLES.find(({ message }) => message === input.trim());
  return sample ? demoResults[sample.id] : null;
}
