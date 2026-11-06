import { describe, expect, it } from 'vitest';

describe('test harness', () => {
  it('runs vitest in a node environment with no DOM', () => {
    expect(typeof document).toBe('undefined');
    expect(1 + 1).toBe(2);
  });
});
