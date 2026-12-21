import nodemailer from 'nodemailer';

export interface AuthEmailSender {
  sendVerificationEmail(to: string, url: string): Promise<void>;
  sendPasswordResetEmail(to: string, url: string): Promise<void>;
}

interface GmailTransportOptions {
  host: string;
  port: number;
  secure: boolean;
  requireTLS: boolean;
  auth: {
    user: string;
    pass: string;
  };
  tls: {
    minVersion: 'TLSv1.2';
  };
}

interface MailTransport {
  sendMail(message: {
    from: string;
    to: string;
    subject: string;
    text: string;
  }): Promise<unknown>;
}

type TransportFactory = (options: GmailTransportOptions) => MailTransport;

function requiredValue(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key]?.trim();
  if (!value) {
    throw new Error(`Missing required mail configuration: ${key}.`);
  }
  return value;
}

export function createAuthEmailSender(
  env: NodeJS.ProcessEnv = process.env,
  createTransport: TransportFactory = (options) => nodemailer.createTransport(options),
): AuthEmailSender {
  const host = requiredValue(env, 'SMTP_HOST').toLowerCase();
  const port = Number(requiredValue(env, 'SMTP_PORT'));
  const user = requiredValue(env, 'SMTP_USER');
  const password = requiredValue(env, 'SMTP_PASS').replace(/\s/g, '');
  const from = requiredValue(env, 'EMAIL_FROM');

  if (host !== 'smtp.gmail.com') {
    throw new Error('SMTP_HOST must be smtp.gmail.com.');
  }
  if (!Number.isInteger(port) || (port !== 465 && port !== 587)) {
    throw new Error('SMTP_PORT must be 465 or 587 for Gmail SMTP.');
  }
  if (/[\r\n]/.test(from)) {
    throw new Error('EMAIL_FROM must be a single-line sender address.');
  }

  const transport = createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass: password },
    tls: { minVersion: 'TLSv1.2' },
  });

  return {
    async sendVerificationEmail(to, url) {
      await transport.sendMail({
        from,
        to,
        subject: 'Verify your AEGIS ONE email address',
        text: `Use this link to verify your email address:\n\n${url}\n\nIf you did not create an AEGIS ONE account, you can ignore this email.`,
      });
    },
    async sendPasswordResetEmail(to, url) {
      await transport.sendMail({
        from,
        to,
        subject: 'Reset your AEGIS ONE password',
        text: `Use this link to reset your AEGIS ONE password:\n\n${url}\n\nIf you did not request a password reset, you can ignore this email.`,
      });
    },
  };
}
