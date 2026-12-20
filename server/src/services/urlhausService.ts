const urlhausEndpoint = 'https://urlhaus-api.abuse.ch/v1/url/';
const maxUrlLength = 2_048;
const maxResponseBytes = 256 * 1_024;
const lookupTimeoutMs = 8_000;

export type UrlInputErrorCode =
  | 'URL_REQUIRED'
  | 'URL_TOO_LONG'
  | 'INVALID_URL'
  | 'UNSUPPORTED_URL_PROTOCOL'
  | 'URL_CREDENTIALS_NOT_ALLOWED';

export class UrlInputError extends Error {
  constructor(readonly code: UrlInputErrorCode) {
    super(code);
    this.name = 'UrlInputError';
  }
}

export type UrlhausLookup =
  | { status: 'no_match' }
  | {
      status: 'match';
      entryId: string;
      threat: string;
      urlStatus: 'online' | 'offline' | 'unknown';
      tags: string[];
    };

export type UrlhausLookupErrorCode =
  | 'URLHAUS_RATE_LIMITED'
  | 'URLHAUS_UNAVAILABLE';

export class UrlhausLookupError extends Error {
  constructor(readonly code: UrlhausLookupErrorCode) {
    super(code);
    this.name = 'UrlhausLookupError';
  }
}

export type UrlhausLookupFunction = (
  normalizedUrl: string,
  authKey: string,
) => Promise<UrlhausLookup>;

export function normalizeHttpUrl(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new UrlInputError('URL_REQUIRED');
  }

  const input = value.trim();
  if (input.length > maxUrlLength) {
    throw new UrlInputError('URL_TOO_LONG');
  }

  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(input)?.[1]?.toLowerCase();
  if (scheme && scheme !== 'http' && scheme !== 'https') {
    throw new UrlInputError('UNSUPPORTED_URL_PROTOCOL');
  }

  if (
    !/^https?:\/\//i.test(input) ||
    /[\u0000-\u001f\u007f\\]/.test(input)
  ) {
    throw new UrlInputError('INVALID_URL');
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new UrlInputError('INVALID_URL');
  }

  const authority = /^https?:\/\/([^/?#]*)/i.exec(input)?.[1];
  if (
    parsed.protocol !== 'http:' &&
    parsed.protocol !== 'https:'
  ) {
    throw new UrlInputError('UNSUPPORTED_URL_PROTOCOL');
  }

  if (parsed.username || parsed.password || authority?.includes('@')) {
    throw new UrlInputError('URL_CREDENTIALS_NOT_ALLOWED');
  }

  if (!parsed.hostname || parsed.origin === 'null') {
    throw new UrlInputError('INVALID_URL');
  }

  return parsed.href;
}

export async function lookupUrlhaus(
  normalizedUrl: string,
  authKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<UrlhausLookup> {
  let response: Response;
  try {
    response = await fetchImpl(urlhausEndpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Auth-Key': authKey,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ url: normalizedUrl }).toString(),
      redirect: 'error',
      signal: AbortSignal.timeout(lookupTimeoutMs),
    });
  } catch {
    throw new UrlhausLookupError('URLHAUS_UNAVAILABLE');
  }

  if (response.status === 429) {
    throw new UrlhausLookupError('URLHAUS_RATE_LIMITED');
  }
  if (!response.ok) {
    throw new UrlhausLookupError('URLHAUS_UNAVAILABLE');
  }

  let payload: unknown;
  try {
    const declaredLength = Number(response.headers.get('content-length'));
    if (Number.isFinite(declaredLength) && declaredLength > maxResponseBytes) {
      throw new Error('URLhaus response is too large');
    }

    const body = await response.text();
    if (new TextEncoder().encode(body).byteLength > maxResponseBytes) {
      throw new Error('URLhaus response is too large');
    }
    payload = JSON.parse(body);
  } catch {
    throw new UrlhausLookupError('URLHAUS_UNAVAILABLE');
  }

  if (!isRecord(payload)) {
    throw new UrlhausLookupError('URLHAUS_UNAVAILABLE');
  }

  if (payload.query_status === 'no_results') {
    return { status: 'no_match' };
  }

  const urlStatus = payload.url_status;
  const tags = payload.tags;
  if (
    payload.query_status !== 'ok' ||
    typeof payload.id !== 'string' ||
    !/^\d+$/.test(payload.id) ||
    payload.threat !== 'malware_download' ||
    (urlStatus !== 'online' &&
      urlStatus !== 'offline' &&
      urlStatus !== 'unknown') ||
    (tags !== undefined &&
      (!Array.isArray(tags) ||
        !tags.every((tag) => typeof tag === 'string')))
  ) {
    throw new UrlhausLookupError('URLHAUS_UNAVAILABLE');
  }

  return {
    status: 'match',
    entryId: payload.id,
    threat: payload.threat.trim(),
    urlStatus,
    tags: Array.isArray(tags) ? tags.slice(0, 20) : [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
