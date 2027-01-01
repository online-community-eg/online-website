import { AppError } from "./errors.ts";

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  now?: () => number;
}

/**
 * Per-instance sliding-window rate limiter baseline for serverless functions.
 * Note: in-memory limits are scoped to one warm instance; for strict global
 * enforcement across concurrent Vercel instances, pair with Vercel KV / Upstash.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const now = options.now ?? (() => Date.now());
  const hits = new Map<string, number[]>();

  function prune(bucketKey: string, current: number): number[] {
    const windowStart = current - options.windowMs;
    const recent = (hits.get(bucketKey) ?? []).filter((ts) => ts > windowStart);
    if (recent.length === 0) hits.delete(bucketKey);
    else hits.set(bucketKey, recent);
    return recent;
  }

  return {
    check(clientKey: string): { allowed: boolean; retryAfterSec: number } {
      const current = now();
      const recent = prune(clientKey, current);
      if (recent.length >= options.maxRequests) {
        const oldest = recent[0];
        const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - current) / 1000));
        return { allowed: false, retryAfterSec };
      }
      recent.push(current);
      hits.set(clientKey, recent);
      return { allowed: true, retryAfterSec: 0 };
    },
    assertAllowed(clientKey: string): void {
      const result = this.check(clientKey);
      if (!result.allowed) {
        throw new AppError(
          "RATE_LIMITED",
          429,
          `Too many requests. Please wait ${result.retryAfterSec} seconds before trying again.`,
          { retryAfterSec: result.retryAfterSec },
        );
      }
    },
    clear(): void {
      hits.clear();
    },
  };
}

export function extractClientIp(headers: Record<string, string | string[] | undefined>): string {
  const forwarded = headers["x-forwarded-for"];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (raw) {
    const first = raw.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers["x-real-ip"];
  const fallback = Array.isArray(realIp) ? realIp[0] : realIp;
  return fallback?.trim() || "unknown";
}

export const submissionRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 10,
});

export const publicApiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 120,
});
