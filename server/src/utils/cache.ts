interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  cachedAt: string;
}

/**
 * Simple in-memory TTL cache to reduce redundant Google Air Quality API calls.
 * Air-quality data updates hourly, so caching 15–30 minutes keeps data fresh while protecting quota.
 */
export class TtlCache {
  private store = new Map<string, CacheEntry<unknown>>();

  get<T>(key: string): { value: T; cachedAt: string } | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return { value: entry.value as T, cachedAt: entry.cachedAt };
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
      cachedAt: new Date().toISOString(),
    });
  }

  clear(): void {
    this.store.clear();
  }
}

export const apiCache = new TtlCache();
