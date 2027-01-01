/**
 * Cache utility designed for Vercel Functions:
 * - Emits CDN `Cache-Control` headers (`s-maxage` + `stale-while-revalidate`)
 *   for cross-instance edge caching on Vercel.
 * - Uses bounded per-instance in-memory TTL + in-flight deduplication only as
 *   an intra-instance optimization (never assumed shared across instances).
 * - Never caches errors or private submission data.
 */

export const CACHE_TTLS = {
  newsMs: 120 * 1000,
  eventsMs: 120 * 1000,
  committeesMs: 120 * 1000,
  instructorsMs: 180 * 1000,
  coursesMs: 30 * 1000,
  homeMs: 60 * 1000,
  mediaMs: 120 * 1000,
} as const;

export const CACHE_HEADERS = {
  news: "public, max-age=30, s-maxage=120, stale-while-revalidate=300",
  events: "public, max-age=30, s-maxage=120, stale-while-revalidate=300",
  committees: "public, max-age=30, s-maxage=120, stale-while-revalidate=300",
  instructors: "public, max-age=60, s-maxage=180, stale-while-revalidate=300",
  courses: "public, max-age=15, s-maxage=30, stale-while-revalidate=60",
  home: "public, max-age=30, s-maxage=60, stale-while-revalidate=180",
  media: "private, max-age=120",
  noStore: "no-store",
} as const;

export interface PublicCacheOptions {
  now?: () => number;
  maxEntries?: number;
}

export function createPublicCache(options: PublicCacheOptions = {}) {
  const now = options.now ?? (() => Date.now());
  const maxEntries = options.maxEntries ?? 200;
  const entries = new Map<string, { value: unknown; expiresAt: number }>();
  const inflight = new Map<string, Promise<unknown>>();

  function evictIfNeeded(): void {
    if (entries.size <= maxEntries) return;
    const oldestKey = entries.keys().next().value;
    if (oldestKey !== undefined) entries.delete(oldestKey);
  }

  return {
    async getOrLoad<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
      const current = now();
      const cached = entries.get(key);
      if (cached && current < cached.expiresAt) {
        return cached.value as T;
      }
      if (cached) entries.delete(key);

      const pending = inflight.get(key);
      if (pending) return pending as Promise<T>;

      const promise = loader()
        .then((value) => {
          entries.set(key, { value, expiresAt: now() + ttlMs });
          evictIfNeeded();
          return value;
        })
        .finally(() => {
          inflight.delete(key);
        });

      inflight.set(key, promise);
      return promise;
    },
    clear(): void {
      entries.clear();
      inflight.clear();
    },
  };
}

export const defaultPublicCache = createPublicCache();
