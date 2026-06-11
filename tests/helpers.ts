import { vi } from 'vitest';
import type { Rng } from '../src/core/rng';
import type { InputState } from '../src/core/game';
import type { Bullet, Enemy } from '../src/core/entities';
import type { Ctx2D } from '../src/render/renderer';

/** 指定した値を順に返す決定的 RNG。使い切ったら fallback を返す。 */
export function seq(values: number[], fallback = 0.5): Rng {
  let i = 0;
  return () => (i < values.length ? values[i++] : fallback);
}

export function makeInput(over: Partial<InputState> = {}): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    touchX: null,
    touchY: null,
    ...over,
  };
}

export function makeEnemy(over: Partial<Enemy> = {}): Enemy {
  return {
    x: 240,
    y: 100,
    vx: 0,
    vy: 50,
    r: 13,
    hp: 1,
    maxHp: 1,
    kind: 'drone',
    fireTimer: 99,
    t: 0,
    ...over,
  };
}

export function makeBullet(over: Partial<Bullet> = {}): Bullet {
  return { x: 240, y: 100, vx: 0, vy: 0, r: 3, friendly: true, ...over };
}

export function makeCtx(): Ctx2D {
  const gradient = { addColorStop: vi.fn() };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    globalAlpha: 1,
    shadowBlur: 0,
    shadowColor: '',
    font: '',
    textAlign: '',
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
  };
}
