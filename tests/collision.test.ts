import { describe, expect, it } from 'vitest';
import { hit } from '../src/core/collision';

describe('hit (円同士の当たり判定)', () => {
  it('重なっていれば true', () => {
    expect(hit(0, 0, 5, 3, 4, 5)).toBe(true);
  });

  it('ちょうど接していれば true', () => {
    expect(hit(0, 0, 5, 10, 0, 5)).toBe(true);
  });

  it('離れていれば false', () => {
    expect(hit(0, 0, 5, 100, 100, 5)).toBe(false);
  });
});
