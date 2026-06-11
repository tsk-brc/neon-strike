import { describe, expect, it } from 'vitest';
import { createEnemy, createStars, explosion } from '../src/core/entities';
import { seq } from './helpers';

describe('createStars', () => {
  it('指定数の星を画面内に生成する', () => {
    const stars = createStars(seq([], 0.5), 480, 720, 50);
    expect(stars).toHaveLength(50);
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(480);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(720);
    }
  });

  it('depth に応じてサイズと速度が変わる', () => {
    const near = createStars(seq([0.99]), 480, 720, 1)[0];
    const far = createStars(seq([0]), 480, 720, 1)[0];
    expect(near.size).toBe(3);
    expect(far.size).toBe(1);
    expect(near.speed).toBeGreaterThan(far.speed);
  });
});

describe('createEnemy', () => {
  it('roll < 0.55 で drone を生成する', () => {
    // 消費順: roll, vy, x, fireTimer
    const e = createEnemy(seq([0.1, 0.5, 0.5, 0.5]), 480, 1);
    expect(e.kind).toBe('drone');
    expect(e.r).toBe(13);
    expect(e.hp).toBe(1);
    expect(e.vx).toBe(0);
    expect(e.y).toBe(-13);
  });

  it('0.55 <= roll < 0.85 で weaver(左向き初速)を生成する', () => {
    // 消費順: roll, vy, vx符号, vx大きさ, x, fireTimer
    const e = createEnemy(seq([0.6, 0.5, 0.4, 0.5, 0.5, 0.5]), 480, 1);
    expect(e.kind).toBe('weaver');
    expect(e.r).toBe(15);
    expect(e.hp).toBe(2);
    expect(e.vx).toBeLessThan(0);
  });

  it('weaver は符号ロール >= 0.5 で右向き初速になる', () => {
    const e = createEnemy(seq([0.6, 0.5, 0.5, 0.5, 0.5, 0.5]), 480, 1);
    expect(e.kind).toBe('weaver');
    expect(e.vx).toBeGreaterThan(0);
  });

  it('roll >= 0.85 で tank を生成し wave で HP が増える', () => {
    // 消費順: roll, x, fireTimer (tank は vy/vx で rng を消費しない)
    const e = createEnemy(seq([0.9, 0.5, 0.5]), 480, 3);
    expect(e.kind).toBe('tank');
    expect(e.r).toBe(26);
    expect(e.hp).toBe(7);
    expect(e.maxHp).toBe(7);
    expect(e.vy).toBe(42);
    expect(e.vx).toBe(0);
  });

  it('x 座標は画面の内側に収まる', () => {
    const left = createEnemy(seq([0.1, 0.5, 0]), 480, 1);
    const right = createEnemy(seq([0.1, 0.5, 0.9999]), 480, 1);
    expect(left.x).toBeGreaterThanOrEqual(left.r);
    expect(right.x).toBeLessThanOrEqual(480 - right.r);
  });
});

describe('explosion', () => {
  it('指定数のパーティクルを生成する', () => {
    const ps = explosion(seq([], 0.5), 100, 200, 20, 12);
    expect(ps).toHaveLength(12);
    for (const p of ps) {
      expect(p.x).toBe(100);
      expect(p.y).toBe(200);
      expect(p.life).toBe(p.maxLife);
      expect(p.life).toBeGreaterThan(0);
      expect(p.hue).toBeGreaterThanOrEqual(20);
      expect(p.hue).toBeLessThanOrEqual(50);
    }
  });
});
