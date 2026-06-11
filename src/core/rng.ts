/** 乱数生成器の型。`Math.random` 互換で [0, 1) を返す。 */
export type Rng = () => number;

/**
 * mulberry32 — シード指定可能な軽量 PRNG。
 * ゲームロジックを決定的にテストできるよう、乱数は必ず注入する。
 */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
