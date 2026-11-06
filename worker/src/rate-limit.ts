export interface RateLimitStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
}

/** Fixed-window, best-effort limit. Demo-grade by design. */
export async function checkRateLimit(
  store: RateLimitStore,
  identity: string,
  now: number = Date.now(),
  limit = 20,
  windowMs = 60_000,
): Promise<RateLimitResult> {
  const window = Math.floor(now / windowMs);
  const key = `rl:${identity}:${window}`;
  const raw = await store.get(key);
  const count = Number(raw ?? '0');

  if (count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil(((window + 1) * windowMs - now) / 1000)),
    };
  }

  await store.put(key, String(count + 1), { expirationTtl: Math.ceil((windowMs * 2) / 1000) });
  return { allowed: true, remaining: limit - count - 1, retryAfter: 0 };
}
