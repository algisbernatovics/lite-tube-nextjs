import 'server-only';

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const WINDOW_MS = 60_000;
const buckets = new Map<string, RateLimitEntry>();
const CLIENT_IP_HEADERS = [
  'x-forwarded-for',
  'x-real-ip',
  'cf-connecting-ip',
  'true-client-ip',
  'x-client-ip',
  'fastly-client-ip',
  'x-vercel-forwarded-for',
];

function getFirstHeaderValue(value: string | null) {
  return value?.split(',')[0]?.trim() || null;
}

function getClientIp(request: Request) {
  for (const header of CLIENT_IP_HEADERS) {
    const ip = getFirstHeaderValue(request.headers.get(header));

    if (ip) {
      return ip;
    }
  }

  return 'unknown';
}

export function checkRateLimit(request: Request, name: string, limit: number) {
  const now = Date.now();
  const key = `${name}:${getClientIp(request)}`;
  const existing = buckets.get(key);
  const entry =
    existing && existing.resetAt > now
      ? existing
      : { count: 0, resetAt: now + WINDOW_MS };

  entry.count += 1;
  buckets.set(key, entry);

  const remaining = Math.max(limit - entry.count, 0);
  const headers = {
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(remaining),
    'X-RateLimit-Reset': String(Math.ceil(entry.resetAt / 1000)),
  };

  return {
    limited: entry.count > limit,
    headers,
  };
}
