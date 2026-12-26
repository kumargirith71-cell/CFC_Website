const CACHE_PREFIX = 'gk_portfolio_cache_v1:';
const memoryCache = new Map<string, { value: unknown; expiresAt: number }>();
const listeners = new Set<() => void>();

export const PORTFOLIO_CACHE_KEY = 'aggregate';
const DEFAULT_TTL_MS = 60_000;

export function getCachedValue<T>(key: string): T | null {
  const now = Date.now();
  const memEntry = memoryCache.get(key);
  if (memEntry && memEntry.expiresAt > now) {
    return memEntry.value as T;
  }

  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { value: T; expiresAt: number };
    if (parsed.expiresAt > now) {
      memoryCache.set(key, parsed);
      return parsed.value;
    }
    sessionStorage.removeItem(CACHE_PREFIX + key);
  } catch {
    // Ignore storage errors (private mode, quota, JSON issues).
  }
  return null;
}

export function setCachedValue<T>(key: string, value: T, ttlMs = DEFAULT_TTL_MS): void {
  const entry = { value, expiresAt: Date.now() + ttlMs };
  memoryCache.set(key, entry);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore quota errors.
  }
}

export function invalidatePortfolioCache(): void {
  memoryCache.clear();
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Ignore storage errors.
  }
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore subscriber errors.
    }
  });
}

export function subscribePortfolioCache(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
