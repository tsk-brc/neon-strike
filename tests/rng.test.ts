import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/core/rng';

describe('mulberry32', () => {
  it('[0, 1) の範囲の値を返す', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('同じシードなら同じ系列を返す(決定性)', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('異なるシードなら異なる値を返す', () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });
});
