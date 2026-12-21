export function getProductionMigrationDatabaseUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const connectionString = requiredValue(env, 'DATABASE_URL');
  const expectedProjectId = requiredValue(env, 'EXPECTED_NEON_PROJECT_ID');
  // Neon connection URLs expose an endpoint host, not the owning project ID.
  const configuredProjectId = requiredValue(env, 'NEON_PROJECT_ID');
  const expectedHost = requiredValue(env, 'EXPECTED_NEON_HOST').toLowerCase();
  const expectedDatabase = requiredValue(env, 'EXPECTED_NEON_DATABASE');

  if (env.NODE_ENV !== 'production') {
    throw new Error('NODE_ENV must be production for production migrations.');
  }

  if (configuredProjectId !== expectedProjectId) {
    throw new Error('NEON_PROJECT_ID does not match EXPECTED_NEON_PROJECT_ID.');
  }

  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL.');
  }

  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('DATABASE_URL must use PostgreSQL.');
  }

  if (!expectedHost.endsWith('.neon.tech')) {
    throw new Error('EXPECTED_NEON_HOST must be a Neon hostname.');
  }
  if (!url.hostname.endsWith('.neon.tech') || url.hostname !== expectedHost) {
    throw new Error('DATABASE_URL hostname does not match EXPECTED_NEON_HOST.');
  }
  if (url.port && url.port !== '5432') {
    throw new Error('DATABASE_URL must use the standard PostgreSQL port.');
  }

  const connectionTargetParameters = new Set([
    'db',
    'database',
    'dbname',
    'host',
    'hostaddr',
    'load_balance_hosts',
    'port',
    'service',
    'target_session_attrs',
  ]);
  if ([...url.searchParams.keys()].some((key) =>
    connectionTargetParameters.has(key.toLowerCase()),
  )) {
    throw new Error('DATABASE_URL must not override its host or database.');
  }

  let databaseName: string;
  try {
    databaseName = decodeURIComponent(url.pathname.slice(1));
  } catch {
    throw new Error('DATABASE_URL database name is invalid.');
  }
  if (!databaseName || databaseName.includes('/') || databaseName !== expectedDatabase) {
    throw new Error('DATABASE_URL database name does not match EXPECTED_NEON_DATABASE.');
  }

  return connectionString;
}

function requiredValue(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key]?.trim();
  if (!value) {
    throw new Error(`${key} is required for production migrations.`);
  }
  return value;
}
