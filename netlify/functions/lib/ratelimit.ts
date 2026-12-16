/** In-memory sliding window: a courtesy limit that resets with each function instance. */
export function createRateLimiter(max = 5, windowMs = 10 * 60 * 1000, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return {
    /** Number of addresses currently remembered (for tests). */
    size: () => hits.size,
    /** Records a request and returns true when it is allowed. */
    allow(key: string): boolean {
      const t = now();
      if (hits.size > 1000) {
        // Drop addresses that have been quiet for a whole window, so the map cannot grow without bound.
        for (const [k, v] of hits) if (v.length === 0 || t - v[v.length - 1] >= windowMs) hits.delete(k);
      }
      const recent = (hits.get(key) ?? []).filter((h) => t - h < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return false;
      }
      recent.push(t);
      hits.set(key, recent);
      return true;
    },
  };
}
