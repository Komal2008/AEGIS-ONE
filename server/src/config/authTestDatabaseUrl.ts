export function getAuthTestDatabaseUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const connectionString = env.AUTH_TEST_DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('AUTH_TEST_DATABASE_URL is required for the auth test database.');
  }

  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error('AUTH_TEST_DATABASE_URL must be a valid PostgreSQL URL.');
  }

  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('AUTH_TEST_DATABASE_URL must use PostgreSQL.');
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
  const queryParameters = [...url.searchParams.keys()];
  if (queryParameters.some((key) =>
    connectionTargetParameters.has(key.toLowerCase()),
  )) {
    throw new Error('AUTH_TEST_DATABASE_URL must not override its local connection target.');
  }
  if (
    queryParameters.some((key) => key !== 'schema') ||
    url.searchParams.getAll('schema').length > 1
  ) {
    throw new Error('AUTH_TEST_DATABASE_URL may contain only one schema query parameter.');
  }

  if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
    throw new Error('AUTH_TEST_DATABASE_URL must target localhost or 127.0.0.1.');
  }

  let databaseName: string;
  try {
    databaseName = decodeURIComponent(url.pathname.slice(1));
  } catch {
    throw new Error('AUTH_TEST_DATABASE_URL must target aegis_auth_test.');
  }

  if (databaseName !== 'aegis_auth_test') {
    throw new Error('AUTH_TEST_DATABASE_URL must target aegis_auth_test.');
  }

  return connectionString;
}
