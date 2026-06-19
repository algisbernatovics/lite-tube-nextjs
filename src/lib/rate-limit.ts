type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const store = new Map<string, RateLimitEntry>();
const CLIENT_IP_HEADERS = [
  'x-forwarded-for',
  'x-real-ip',
  'cf-connecting-ip',
  'true-client-ip',
  'x-client-ip',
  'fastly-client-ip',
  'x-vercel-forwarded-for',
];

type HeaderLike = Pick<Headers, 'get'>;
type HeaderSource = { headers: HeaderLike } | HeaderLike;

function hasHeaders(source: HeaderSource): source is { headers: HeaderLike } {
  return 'headers' in source;
}

function getHeaders(source: HeaderSource): HeaderLike {
  return hasHeaders(source) ? source.headers : source;
}

function getFirstHeaderValue(value: string | null): string | null {
  return value?.split(',')[0]?.trim() || null;
}

export function checkRateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000
): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now >= entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  store.set(key, entry);
  return { allowed: true };
}

export function getClientKey(source: HeaderSource): string {
  const headers = getHeaders(source);

  for (const header of CLIENT_IP_HEADERS) {
    const ip = getFirstHeaderValue(headers.get(header));

    if (ip) {
      return ip;
    }
  }

  const userAgent = headers.get('user-agent')?.trim();
  const acceptLanguage = headers.get('accept-language')?.trim();

  if (userAgent || acceptLanguage) {
    return `anonymous:${userAgent ?? 'unknown'}:${acceptLanguage ?? 'unknown'}`;
  }

  return 'anonymous';
}
