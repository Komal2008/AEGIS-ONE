export function getTrustedOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const configuredOrigins = env.CORS_ALLOWED_ORIGINS ??
    (env.NODE_ENV === 'production'
      ? ''
      : 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:4173,http://127.0.0.1:4173');
  const origins = [...new Set(
    configuredOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  )];

  for (const origin of origins) {
    let parsedOrigin: URL;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error('CORS_ALLOWED_ORIGINS must contain valid origin URLs.');
    }

    if (
      !['http:', 'https:'].includes(parsedOrigin.protocol) ||
      parsedOrigin.origin !== origin
    ) {
      throw new Error('CORS_ALLOWED_ORIGINS must contain exact HTTP or HTTPS origins.');
    }
  }

  if (env.NODE_ENV === 'production' && origins.length === 0) {
    throw new Error('CORS_ALLOWED_ORIGINS must be configured in production.');
  }

  return origins;
}
