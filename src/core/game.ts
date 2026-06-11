import type { Rng } from './rng';
import {
  type Bullet,
  type Enemy,
  type Particle,
  type Star,
  createEnemy,
  createStars,
  explosion,
} from './entities';
import { hit } from './collision';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  touchX: number | null;
  touchY: number | null;
}

export type GameState = 'title' | 'playing' | 'gameover';

const PLAYER_SPEED = 340;
const FIRE_INTERVAL = 0.16;
const BULLET_SPEED = 560;
const SCORE_BY_KIND = { drone: 100, weaver: 250, tank: 600 } as const;

/**
 * ゲーム本体。描画と完全に分離された純粋ロジックで、
 * 乱数を注入することで全挙動を決定的にテストできる。
 */
export class Game {
  state: GameState = 'title';
  score = 0;
  lives = 3;
  time = 0;
  wave = 1;
  px: number;
  py: number;
  readonly pr = 13;
  cooldown = 0;
  invincible = 0;
  shake = 0;
  spawnTimer = 0.8;
  restartLock = 0;
  bullets: Bullet[] = [];
  enemies: Enemy[] = [];
  particles: Particle[] = [];
  stars: Star[];

  constructor(
    readonly w: number,
    readonly h: number,
    readonly rng: Rng,
  ) {
    this.px = w / 2;
    this.py = h * 0.82;
    this.stars = createStars(rng, w, h, 110);
  }

  /** プレイ状態へ初期化する。 */
  start(): void {
    this.state = 'playing';
    this.score = 0;
    this.lives = 3;
    this.time = 0;
    this.wave = 1;
    this.px = this.w / 2;
    this.py = this.h * 0.82;
    this.cooldown = 0;
    this.invincible = 1.5;
    this.shake = 0;
    this.spawnTimer = 0.8;
    this.bullets = [];
    this.enemies = [];
    this.particles = [];
  }

  /** 1 フレーム分の更新。dt は秒。 */
  update(dt: number, input: InputState): void {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 25);
    this.invincible = Math.max(0, this.invincible - dt);
    this.updateStars(dt);
    this.updateParticles(dt);
    if (this.state !== 'playing') {
      this.restartLock = Math.max(0, this.restartLock - dt);
      if ((input.fire || input.touchX !== null) && this.restartLock <= 0) this.start();
      return;
    }
    this.wave = 1 + Math.floor(this.time / 15);
    this.movePlayer(dt, input);
    this.handleFire(dt, input);
    this.spawn(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.resolveCollisions();
  }

  private updateStars(dt: number): void {
    for (const s of this.stars) {
      s.y += s.speed * dt;
      if (s.y > this.h) {
        s.y -= this.h + 2;
        s.x = this.rng() * this.w;
      }
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 40 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private movePlayer(dt: number, input: InputState): void {
    if (input.touchX !== null && input.touchY !== null) {
      const k = Math.min(1, dt * 12);
      this.px += (input.touchX - this.px) * k;
      this.py += (input.touchY - 60 - this.py) * k;
    } else {
      if (input.left) this.px -= PLAYER_SPEED * dt;
      if (input.right) this.px += PLAYER_SPEED * dt;
      if (input.up) this.py -= PLAYER_SPEED * dt;
      if (input.down) this.py += PLAYER_SPEED * dt;
    }
    this.px = Math.min(this.w - this.pr, Math.max(this.pr, this.px));
    this.py = Math.min(this.h - this.pr, Math.max(this.pr, this.py));
  }

  private handleFire(dt: number, input: InputState): void {
    this.cooldown -= dt;
    const firing = input.fire || input.touchX !== null;
    if (firing && this.cooldown <= 0) {
      this.cooldown = FIRE_INTERVAL;
      this.bullets.push(
        { x: this.px - 8, y: this.py - 10, vx: 0, vy: -BULLET_SPEED, r: 3, friendly: true },
        { x: this.px + 8, y: this.py - 10, vx: 0, vy: -BULLET_SPEED, r: 3, friendly: true },
      );
    }
  }

  private spawn(dt: number): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.enemies.push(createEnemy(this.rng, this.w, this.wave));
      this.spawnTimer = Math.max(0.28, 1.1 - this.time * 0.012);
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      e.t += dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.kind === 'weaver' && (e.x < e.r || e.x > this.w - e.r)) {
        e.vx = -e.vx;
        e.x = Math.min(this.w - e.r, Math.max(e.r, e.x));
      }
      if (e.kind === 'tank') {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = 1.6;
          const dx = this.px - e.x;
          const dy = this.py - e.y;
          const d = Math.hypot(dx, dy) || 1;
          this.bullets.push({
            x: e.x,
            y: e.y + e.r * 0.5,
            vx: (dx / d) * 170,
            vy: (dy / d) * 170,
            r: 5,
            friendly: false,
          });
        }
      }
    }
    this.enemies = this.enemies.filter((e) => e.y < this.h + e.r * 2);
  }

  private updateBullets(dt: number): void {
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.bullets = this.bullets.filter(
      (b) => b.y > -30 && b.y < this.h + 30 && b.x > -30 && b.x < this.w + 30,
    );
  }

  private resolveCollisions(): void {
    for (const e of this.enemies) {
      for (const b of this.bullets) {
        if (b.friendly && !b.dead && e.hp > 0 && hit(b.x, b.y, b.r, e.x, e.y, e.r)) {
          b.dead = true;
          e.hp -= 1;
          this.particles.push(...explosion(this.rng, b.x, b.y, 190, 4));
          if (e.hp <= 0) {
            this.score += SCORE_BY_KIND[e.kind] * this.wave;
            this.shake = Math.max(this.shake, 7);
            this.particles.push(...explosion(this.rng, e.x, e.y, e.kind === 'weaver' ? 130 : 20, 26));
          }
        }
      }
      if (e.hp > 0 && this.invincible <= 0 && hit(e.x, e.y, e.r, this.px, this.py, this.pr)) {
        e.hp = 0;
        this.particles.push(...explosion(this.rng, e.x, e.y, 20, 22));
        this.damagePlayer();
      }
    }
    for (const b of this.bullets) {
      if (!b.friendly && this.invincible <= 0 && hit(b.x, b.y, b.r, this.px, this.py, this.pr)) {
        b.dead = true;
        this.damagePlayer();
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  private damagePlayer(): void {
    this.lives -= 1;
    this.invincible = 2;
    this.shake = 12;
    this.particles.push(...explosion(this.rng, this.px, this.py, 195, 30));
    if (this.lives <= 0) {
      this.state = 'gameover';
      this.restartLock = 1;
    }
  }
}
