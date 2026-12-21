import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createAuthEmailSender,
} from './services/authEmailService.js';
import { getTrustedOrigins } from './config/trustedOrigins.js';
import { getAuthTestDatabaseUrl } from './config/authTestDatabaseUrl.js';
import { getRuntimeDatabaseUrl } from './config/prisma.js';
import { getProductionMigrationDatabaseUrl } from './config/productionMigrationDatabaseUrl.js';

const smtpEnvironment: NodeJS.ProcessEnv = {
  SMTP_HOST: 'smtp.gmail.com',
  SMTP_PORT: '587',
  SMTP_USER: 'aegis@example.test',
  SMTP_PASS: 'test-only-app-password',
  EMAIL_FROM: 'AEGIS ONE <aegis@example.test>',
};

test('Gmail email sender requires TLS and sends verification and reset links', async () => {
  let transportOptions: {
    host: string;
    port: number;
    secure: boolean;
    requireTLS: boolean;
    tls: { minVersion: 'TLSv1.2' };
  } | undefined;
  const sentMessages: Array<Record<string, string>> = [];
  const sender = createAuthEmailSender(smtpEnvironment, (options) => {
    transportOptions = options;
    return {
      async sendMail(message) {
        sentMessages.push(message);
      },
    };
  });

  await sender.sendVerificationEmail(
    'person@example.test',
    'https://auth.example.test/verify?token=verification-test',
  );
  await sender.sendPasswordResetEmail(
    'person@example.test',
    'https://auth.example.test/reset?token=reset-test',
  );

  assert.equal(transportOptions?.host, 'smtp.gmail.com');
  assert.equal(transportOptions?.port, 587);
  assert.equal(transportOptions?.secure, false);
  assert.equal(transportOptions?.requireTLS, true);
  assert.deepEqual(transportOptions?.tls, { minVersion: 'TLSv1.2' });
  assert.equal(sentMessages.length, 2);
  assert.match(sentMessages[0].subject, /Verify your AEGIS ONE email address/);
  assert.match(sentMessages[0].text, /verification-test/);
  assert.match(sentMessages[1].subject, /Reset your AEGIS ONE password/);
  assert.match(sentMessages[1].text, /reset-test/);
});

test('Gmail port 465 uses implicit TLS', () => {
  let transportOptions: {
    host: string;
    port: number;
    secure: boolean;
    requireTLS: boolean;
    tls: { minVersion: 'TLSv1.2' };
  } | undefined;
  createAuthEmailSender(
    { ...smtpEnvironment, SMTP_PORT: '465' },
    (options) => {
      transportOptions = options;
      return { async sendMail() {} };
    },
  );

  assert.equal(transportOptions?.secure, true);
  assert.equal(transportOptions?.requireTLS, false);
});

test('email sender rejects unsupported SMTP configuration without exposing values', () => {
  assert.throws(
    () => createAuthEmailSender({ ...smtpEnvironment, SMTP_HOST: 'mail.invalid' }),
    /SMTP_HOST must be smtp\.gmail\.com/,
  );
  assert.throws(
    () => createAuthEmailSender({ ...smtpEnvironment, SMTP_PORT: '25' }),
    /SMTP_PORT must be 465 or 587/,
  );
  assert.throws(
    () => createAuthEmailSender({ ...smtpEnvironment, EMAIL_FROM: 'sender@example.test\r\nBcc: other@example.test' }),
    /EMAIL_FROM must be a single-line sender address/,
  );
});

test('trusted origins require exact HTTP or HTTPS origins', () => {
  assert.deepEqual(
    getTrustedOrigins({ NODE_ENV: 'development' }),
    [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:4173',
      'http://127.0.0.1:4173',
    ],
  );
  assert.deepEqual(
    getTrustedOrigins({
      NODE_ENV: 'production',
      CORS_ALLOWED_ORIGINS: 'https://aegis.example,https://admin.aegis.example',
    }),
    ['https://aegis.example', 'https://admin.aegis.example'],
  );
  assert.throws(
    () => getTrustedOrigins({
      NODE_ENV: 'production',
      CORS_ALLOWED_ORIGINS: 'https://aegis.example/path',
    }),
    /exact HTTP or HTTPS origins/,
  );
  assert.throws(
    () => getTrustedOrigins({ NODE_ENV: 'production', CORS_ALLOWED_ORIGINS: '' }),
    /must be configured in production/,
  );
});

test('application runtime uses DATABASE_URL and never falls back to the auth-test URL', () => {
  const applicationUrl = 'postgresql://app:app@localhost:5432/aegis_app';
  const authTestUrl =
    'postgresql://test-user:test-password@127.0.0.1:5432/aegis_auth_test';

  for (const nodeEnv of ['development', 'test', 'production']) {
    assert.equal(
      getRuntimeDatabaseUrl({
        NODE_ENV: nodeEnv,
        DATABASE_URL: applicationUrl,
        AUTH_TEST_DATABASE_URL: authTestUrl,
      }),
      applicationUrl,
      `Unexpected database selection in ${nodeEnv}.`,
    );
  }
  assert.throws(
    () => getRuntimeDatabaseUrl({
      NODE_ENV: 'test',
      AUTH_TEST_DATABASE_URL: authTestUrl,
    }),
    /DATABASE_URL is not configured/,
  );
});

test('auth test database guard accepts only the dedicated local database URL', () => {
  const testDatabaseUrl =
    'postgresql://test-user:test-password@localhost:5432/aegis_auth_test?schema=public';

  assert.equal(
    getAuthTestDatabaseUrl({
      AUTH_TEST_DATABASE_URL: testDatabaseUrl,
      DATABASE_URL: 'postgresql://ignored:ignored@db.example/aegis_prod',
    }),
    testDatabaseUrl,
  );
  assert.throws(
    () => getAuthTestDatabaseUrl({
      DATABASE_URL: testDatabaseUrl,
    }),
    /AUTH_TEST_DATABASE_URL is required/,
  );
  assert.throws(
    () => getAuthTestDatabaseUrl({
      AUTH_TEST_DATABASE_URL:
        'postgresql://test-user:test-password@db.example:5432/aegis_auth_test',
    }),
    /must target localhost or 127\.0\.0\.1/,
  );
  assert.throws(
    () => getAuthTestDatabaseUrl({
      AUTH_TEST_DATABASE_URL:
        'postgresql://test-user:test-password@localhost:5432/aegis_prod',
    }),
    /must target aegis_auth_test/,
  );
  assert.throws(
    () => getAuthTestDatabaseUrl({
      AUTH_TEST_DATABASE_URL:
        'postgresql://test-user:test-password@localhost:5432/aegis_auth_test?host=remote.example',
    }),
    /must not override its local connection target/,
  );
});

test('auth test database guard rejects all connection-target query overrides', () => {
  const connectionTargetParameters = [
    'dbname=aegis_prod',
    'database=aegis_prod',
    'db=aegis_prod',
    'host=remote.example',
    'hostaddr=192.0.2.10',
    'service=remote',
    'port=5433',
    'target_session_attrs=prefer-standby',
    'load_balance_hosts=1',
  ];

  for (const parameter of connectionTargetParameters) {
    assert.throws(
      () => getAuthTestDatabaseUrl({
        AUTH_TEST_DATABASE_URL:
          `postgresql://test-user:test-password@localhost:5432/aegis_auth_test?${parameter}`,
      }),
      /must not override its local connection target/,
      parameter,
    );
  }
});

test('auth test database guard rejects unapproved and duplicate query parameters', () => {
  for (const query of [
    'sslmode=require',
    'Schema=public',
    'schema=public&schema=private',
  ]) {
    assert.throws(
      () => getAuthTestDatabaseUrl({
        AUTH_TEST_DATABASE_URL:
          `postgresql://test-user:test-password@localhost:5432/aegis_auth_test?${query}`,
      }),
      /may contain only one schema query parameter/,
      query,
    );
  }
});

const productionMigrationEnvironment: NodeJS.ProcessEnv = {
  DATABASE_URL:
    'postgresql://migration-user:migration-password@ep-test-endpoint.us-east-1.aws.neon.tech/aegis_prod?sslmode=require&channel_binding=require',
  EXPECTED_NEON_PROJECT_ID: 'test-project-id',
  NEON_PROJECT_ID: 'test-project-id',
  EXPECTED_NEON_HOST: 'ep-test-endpoint.us-east-1.aws.neon.tech',
  EXPECTED_NEON_DATABASE: 'aegis_prod',
  NODE_ENV: 'production',
};

test('production migration guard accepts only the explicitly matched Neon target', () => {
  assert.equal(
    getProductionMigrationDatabaseUrl(productionMigrationEnvironment),
    productionMigrationEnvironment.DATABASE_URL,
  );
});

test('production migration guard fails closed when any required setting is missing', () => {
  const requiredNames = [
    'DATABASE_URL',
    'EXPECTED_NEON_PROJECT_ID',
    'NEON_PROJECT_ID',
    'EXPECTED_NEON_HOST',
    'EXPECTED_NEON_DATABASE',
    'NODE_ENV',
  ];

  for (const name of requiredNames) {
    const env = { ...productionMigrationEnvironment };
    delete env[name];
    if (name === 'DATABASE_URL') {
      env.AUTH_TEST_DATABASE_URL =
        'postgresql://test:test@localhost:5432/aegis_auth_test';
    }
    assert.throws(
      () => getProductionMigrationDatabaseUrl(env),
      new RegExp(`${name} is required|NODE_ENV must be production`),
      name,
    );
  }
});

test('production migration guard rejects a mismatched or non-Neon host', () => {
  assert.throws(
    () => getProductionMigrationDatabaseUrl({
      ...productionMigrationEnvironment,
      EXPECTED_NEON_HOST: 'another-endpoint.us-east-1.aws.neon.tech',
    }),
    /hostname does not match EXPECTED_NEON_HOST/,
  );
  assert.throws(
    () => getProductionMigrationDatabaseUrl({
      ...productionMigrationEnvironment,
      DATABASE_URL:
        'postgresql://migration-user:migration-password@db.example.invalid/aegis_prod',
      EXPECTED_NEON_HOST: 'db.example.invalid',
    }),
    /EXPECTED_NEON_HOST must be a Neon hostname/,
  );
});

test('production migration guard rejects a mismatched database name', () => {
  assert.throws(
    () => getProductionMigrationDatabaseUrl({
      ...productionMigrationEnvironment,
      EXPECTED_NEON_DATABASE: 'another_database',
    }),
    /database name does not match EXPECTED_NEON_DATABASE/,
  );
});

test('production migration guard rejects a mismatched Neon project identifier', () => {
  assert.throws(
    () => getProductionMigrationDatabaseUrl({
      ...productionMigrationEnvironment,
      NEON_PROJECT_ID: 'different-project-id',
    }),
    /NEON_PROJECT_ID does not match EXPECTED_NEON_PROJECT_ID/,
  );
});

test('production migration guard rejects non-production mode and URL target overrides', () => {
  assert.throws(
    () => getProductionMigrationDatabaseUrl({
      ...productionMigrationEnvironment,
      NODE_ENV: 'development',
    }),
    /NODE_ENV must be production/,
  );
  assert.throws(
    () => getProductionMigrationDatabaseUrl({
      ...productionMigrationEnvironment,
      DATABASE_URL:
        `${productionMigrationEnvironment.DATABASE_URL}&host=another-endpoint.neon.tech`,
    }),
    /must not override its host or database/,
  );
});
