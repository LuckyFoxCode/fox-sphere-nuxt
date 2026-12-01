import { describe, expect, it } from 'vitest';
import { createRateLimiter } from '../../shared/rateLimit';

describe('createRateLimiter', () => {
  it('пропускает запросы до лимита и отказывает после', () => {
    const limiter = createRateLimiter(3, 60_000);
    expect([1, 2, 3].map(() => limiter.hit('a', 0).ok)).toEqual([true, true, true]);
    const denied = limiter.hit('a', 10_000);
    expect(denied.ok).toBe(false);
    expect(denied.retryAfterSec).toBe(50);
  });

  it('считает ключи отдельно', () => {
    const limiter = createRateLimiter(1, 60_000);
    expect(limiter.hit('a', 0).ok).toBe(true);
    expect(limiter.hit('b', 0).ok).toBe(true);
    expect(limiter.hit('a', 1).ok).toBe(false);
  });

  it('открывает новое окно, когда старое кончилось', () => {
    const limiter = createRateLimiter(1, 1000);
    limiter.hit('a', 0);
    expect(limiter.hit('a', 500).ok).toBe(false);
    expect(limiter.hit('a', 1000).ok).toBe(true);
  });

  it('чистит просроченные ключи, когда таблица полна', () => {
    const limiter = createRateLimiter(1, 1000, 2);
    limiter.hit('a', 0);
    limiter.hit('b', 0);
    // таблица полна, оба окна кончились: третий ключ проходит, старые удалены
    expect(limiter.hit('c', 5000).ok).toBe(true);
    expect(limiter.hit('a', 5000).ok).toBe(true);
  });
});
