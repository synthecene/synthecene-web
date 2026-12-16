/** In-memory sliding window: a courtesy limit that resets with each function instance. */
export function createRateLimiter(max = 5, windowMs = 10 * 60 * 1000, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return {
    /** Records a request and returns true when it is allowed. */
    allow(key: string): boolean {
      const t = now();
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
