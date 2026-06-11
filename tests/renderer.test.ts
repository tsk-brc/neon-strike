import { describe, expect, it, vi, type Mock } from 'vitest';
import { Game } from '../src/core/game';
import { Renderer } from '../src/render/renderer';
import { makeBullet, makeCtx, makeEnemy, seq } from './helpers';

const W = 480;
const H = 720;

function setup(): { game: Game; renderer: Renderer; ctx: ReturnType<typeof makeCtx> } {
  const ctx = makeCtx();
  const game = new Game(W, H, seq([], 0.5));
  const renderer = new Renderer(ctx, W, H);
  return { game, renderer, ctx };
}

describe('Renderer', () => {
  it('title 画面を描画する', () => {
    const { game, renderer, ctx } = setup();
    renderer.draw(game);
    const texts = (ctx.fillText as Mock).mock.calls.map((c) => c[0]);
    expect(texts).toContain('NEON STRIKE');
    expect(texts).toContain('PRESS SPACE / TAP TO START');
    expect(ctx.save).toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalled();
  });

  it('playing 画面で全種の敵・弾・パーティクル・自機を描画する', () => {
    const { game, renderer, ctx } = setup();
    game.start();
    game.invincible = 0;
    game.enemies.push(
      makeEnemy({ kind: 'drone' }),
      makeEnemy({ kind: 'weaver', r: 15, hp: 2, maxHp: 2, x: 120 }),
      makeEnemy({ kind: 'tank', r: 26, hp: 5, maxHp: 5, x: 360 }), // 無傷 → HPバーなし
      makeEnemy({ kind: 'tank', r: 26, hp: 2, maxHp: 5, x: 300, y: 200 }), // 損傷 → HPバーあり
    );
    game.bullets.push(makeBullet({ friendly: true }), makeBullet({ friendly: false, x: 200 }));
    game.particles.push({ x: 50, y: 50, vx: 0, vy: 0, life: 0.3, maxLife: 0.6, size: 2, hue: 20 });
    game.shake = 5;
    renderer.draw(game);
    expect(ctx.rotate).toHaveBeenCalled(); // weaver
    expect(ctx.createRadialGradient).toHaveBeenCalled(); // 星雲
    expect(ctx.createLinearGradient).toHaveBeenCalled(); // 背景・自機・tank
    const texts = (ctx.fillText as Mock).mock.calls.map((c) => c[0]);
    expect(texts).toContain('SCORE 0');
    expect(texts).toContain('WAVE 1');
    expect(texts).not.toContain('NEON STRIKE');
  });

  it('無敵中は自機が点滅する(非表示フレーム)', () => {
    const { game, renderer, ctx } = setup();
    game.start();
    game.invincible = 1;
    game.time = 1 / 12 + 1e-6; // floor(time*12) === 1 → 奇数 → 非表示
    renderer.draw(game);
    const visibleCalls = (ctx.translate as Mock).mock.calls.length;

    const second = setup();
    second.game.start();
    second.game.invincible = 1;
    second.game.time = 2 / 12 + 1e-6; // floor === 2 → 偶数 → 表示
    second.renderer.draw(second.game);
    const blinkOnCalls = (second.ctx.translate as Mock).mock.calls.length;
    expect(blinkOnCalls).toBeGreaterThan(visibleCalls);
  });

  it('gameover 画面を描画する(残機 0 で自機なし)', () => {
    const { game, renderer, ctx } = setup();
    game.state = 'gameover';
    game.lives = 0;
    game.score = 1234;
    renderer.draw(game);
    const texts = (ctx.fillText as Mock).mock.calls.map((c) => c[0]);
    expect(texts).toContain('GAME OVER');
    expect(texts).toContain('SCORE 1234');
    expect(texts).toContain('PRESS FIRE TO RETRY');
  });

  it('残機の数だけライフアイコンを描く', () => {
    const first = setup();
    first.game.start();
    first.game.invincible = 0;
    first.renderer.draw(first.game);
    const with3 = (first.ctx.closePath as Mock).mock.calls.length;

    const second = setup();
    second.game.start();
    second.game.invincible = 0;
    second.game.lives = 1;
    second.renderer.draw(second.game);
    const with1 = (second.ctx.closePath as Mock).mock.calls.length;
    expect(with3 - with1).toBe(2);
  });

  it('シェイク中は描画原点がオフセットされる', () => {
    const { game, renderer, ctx } = setup();
    game.state = 'gameover';
    game.shake = 10;
    game.time = 0.1;
    renderer.draw(game);
    const [ox, oy] = (ctx.translate as Mock).mock.calls[0];
    expect(Math.abs(ox) + Math.abs(oy)).toBeGreaterThan(0);
    vi.restoreAllMocks();
  });
});
