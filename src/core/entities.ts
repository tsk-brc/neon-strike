import type { Rng } from './rng';

export type EnemyKind = 'drone' | 'weaver' | 'tank';

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  friendly: boolean;
  dead?: boolean;
}

export interface Enemy {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  kind: EnemyKind;
  fireTimer: number;
  t: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
}

export interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
}

/** パララックス用の星空を生成する。depth により速度とサイズが変わる。 */
export function createStars(rng: Rng, w: number, h: number, count: number): Star[] {
  return Array.from({ length: count }, () => {
    const depth = rng();
    return {
      x: rng() * w,
      y: rng() * h,
      speed: 20 + depth * 90,
      size: 1 + Math.floor(depth * 2.2),
    };
  });
}

/** 出現ロールに応じて 3 種の敵のいずれかを生成する。 */
export function createEnemy(rng: Rng, w: number, wave: number): Enemy {
  const roll = rng();
  const kind: EnemyKind = roll < 0.55 ? 'drone' : roll < 0.85 ? 'weaver' : 'tank';
  const r = kind === 'tank' ? 26 : kind === 'weaver' ? 15 : 13;
  const hp = kind === 'tank' ? 4 + wave : kind === 'weaver' ? 2 : 1;
  const vy = kind === 'tank' ? 42 : 80 + rng() * 60 + wave * 6;
  const vx = kind === 'weaver' ? (rng() < 0.5 ? -1 : 1) * (70 + rng() * 50) : 0;
  return {
    x: r + rng() * (w - r * 2),
    y: -r,
    vx,
    vy,
    r,
    hp,
    maxHp: hp,
    kind,
    fireTimer: 0.6 + rng(),
    t: 0,
  };
}

/** 爆発・火花用のパーティクル群を生成する。 */
export function explosion(rng: Rng, x: number, y: number, hue: number, count: number): Particle[] {
  return Array.from({ length: count }, () => {
    const angle = rng() * Math.PI * 2;
    const speed = 30 + rng() * 240;
    const life = 0.35 + rng() * 0.6;
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      size: 1.5 + rng() * 3,
      hue: hue + rng() * 30,
    };
  });
}
