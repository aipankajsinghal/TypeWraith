import { describe, expect, it } from 'vitest';
import { checkRateLimit, type RateLimitStore } from '../../../worker/src/rate-limit';

function memoryStore(): RateLimitStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    async get(key) {
      return data.get(key) ?? null;
    },
    async put(key, value) {
      data.set(key, value);
    },
  };
}

describe('checkRateLimit', () => {
  it('allows up to the limit and then denies with a retry window', async () => {
    const store = memoryStore();
    const now = 1_000_000;

    for (let index = 0; index < 20; index += 1) {
      await expect(checkRateLimit(store, 'ip', now)).resolves.toMatchObject({ allowed: true });
    }

    const denied = await checkRateLimit(store, 'ip', now);
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfter).toBeGreaterThan(0);
  });

  it('uses a fresh window after the interval', async () => {
    const store = memoryStore();
    const now = 1_000_000;
    for (let index = 0; index < 20; index += 1) await checkRateLimit(store, 'ip', now);
    await expect(checkRateLimit(store, 'ip', now + 60_000)).resolves.toMatchObject({
      allowed: true,
    });
  });

  it('keeps identities separate', async () => {
    const store = memoryStore();
    for (let index = 0; index < 20; index += 1) await checkRateLimit(store, 'a', 0);
    await expect(checkRateLimit(store, 'b', 0)).resolves.toMatchObject({ allowed: true });
  });
});
