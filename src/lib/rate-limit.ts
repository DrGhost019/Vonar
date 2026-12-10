type Bucket = { count: number; resetAt: number };
const store = new Map<string, Bucket>();
let lastPruneAt = Date.now();

function pruneExpired(now: number) {
  if (now - lastPruneAt < 5 * 60 * 1000 && store.size < 5000) return;
  lastPruneAt = now;
  store.forEach((v, k) => {
    if (now > v.resetAt) store.delete(k);
  });
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneExpired(now);
  const current = store.get(key);

  if (!current || now > current.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((current.resetAt - now) / 1000),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function isRateLimited(
  key: string,
  limit: number
): { allowed: boolean; count: number; retryAfterSec: number } {
  const now = Date.now();
  pruneExpired(now);
  const current = store.get(key);
  if (!current || now > current.resetAt) {
    return { allowed: true, count: 0, retryAfterSec: 0 };
  }
  if (current.count >= limit) {
    return {
      allowed: false,
      count: current.count,
      retryAfterSec: Math.ceil((current.resetAt - now) / 1000),
    };
  }
  return { allowed: true, count: current.count, retryAfterSec: 0 };
}

export function recordFailure(key: string, windowMs: number): number {
  const now = Date.now();
  pruneExpired(now);
  const current = store.get(key);
  if (!current || now > current.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return 1;
  }
  current.count += 1;
  return current.count;
}

export function resetRateLimit(key: string): void {
  store.delete(key);
}

let warnedTrustProxy = false;

export function getClientIp(req: Request): string {
  if (process.env.TRUST_PROXY === "true") {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0].trim();
    const realIp = req.headers.get("x-real-ip");
    if (realIp) return realIp.trim();
  }
  if (process.env.NODE_ENV === "production" && !warnedTrustProxy) {
    warnedTrustProxy = true;
    console.warn("[rate-limit] TRUST_PROXY is not 'true' in production; client IP falls back to 127.0.0.1.");
  }
  return "127.0.0.1";
}
