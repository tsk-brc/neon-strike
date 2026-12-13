import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/game';
import { makeBullet, makeEnemy, makeInput, seq } from './helpers';

const W = 480;
const H = 720;

function newGame(): Game {
  return new Game(W, H, seq([], 0.5));
}

function playingGame(): Game {
  const g = newGame();
  g.start();
  g.invincible = 0;
  return g;
}

describe('Game: 状態遷移', () => {
  it('初期状態は title で星空が生成されている', () => {
    const g = newGame();
    expect(g.state).toBe('title');
    expect(g.stars).toHaveLength(110);
  });

  it('title で fire 入力すると playing になる', () => {
    const g = newGame();
    g.update(0.016, makeInput({ fire: true }));
    expect(g.state).toBe('playing');
    expect(g.lives).toBe(3);
    expect(g.invincible).toBeGreaterThan(0);
  });

  it('title でタッチしても playing になる', () => {
    const g = newGame();
    g.update(0.016, makeInput({ touchX: 100, touchY: 100 }));
    expect(g.state).toBe('playing');
  });

  it('title で入力がなければ title のまま星だけ動く', () => {
    const g = newGame();
    const y0 = g.stars[0].y;
    g.update(0.1, makeInput());
    expect(g.state).toBe('title');
    expect(g.stars[0].y).not.toBe(y0);
  });

  it('画面下に到達した星は上に戻り x が再抽選される', () => {
    const g = newGame();
    g.stars[0].y = H;
    g.stars[0].speed = 100;
    g.update(0.1, makeInput());
    expect(g.stars[0].y).toBeLessThan(H / 2);
  });

  it('gameover 直後は restartLock により再開できない', () => {
    const g = newGame();
    g.state = 'gameover';
    g.restartLock = 0.5;
    g.update(0.016, makeInput({ fire: true }));
    expect(g.state).toBe('gameover');
  });

  it('restartLock が切れたら fire で再開できる', () => {
    const g = newGame();
    g.state = 'gameover';
    g.restartLock = 0.5;
    g.score = 999;
    g.update(0.6, makeInput({ fire: true }));
    expect(g.state).toBe('playing');
    expect(g.score).toBe(0);
  });
});

describe('Game: プレイヤー移動', () => {
  it('キーボードで上下左右に移動する', () => {
    const g = playingGame();
    const { px, py } = g;
    g.update(0.1, makeInput({ left: true, up: true }));
    expect(g.px).toBeLessThan(px);
    expect(g.py).toBeLessThan(py);
    const { px: px2, py: py2 } = g;
    g.update(0.1, makeInput({ right: true, down: true }));
    expect(g.px).toBeGreaterThan(px2);
    expect(g.py).toBeGreaterThan(py2);
  });

  it('画面端でクランプされる', () => {
    const g = playingGame();
    for (let i = 0; i < 60; i++) g.update(0.1, makeInput({ left: true, up: true }));
    expect(g.px).toBe(g.pr);
    expect(g.py).toBe(g.pr);
    for (let i = 0; i < 60; i++) g.update(0.1, makeInput({ right: true, down: true }));
    expect(g.px).toBe(W - g.pr);
    expect(g.py).toBe(H - g.pr);
  });

  it('タッチ座標に向かって移動する(指の少し上を狙う)', () => {
    const g = playingGame();
    g.update(1, makeInput({ touchX: 100, touchY: 300 }));
    expect(g.px).toBeCloseTo(100);
    expect(g.py).toBeCloseTo(240);
  });

  it('touchY が無い場合はタッチ移動しない', () => {
    const g = playingGame();
    const { px, py } = g;
    g.update(0.1, makeInput({ touchX: 100, touchY: null }));
    expect(g.px).toBe(px);
    expect(g.py).toBe(py);
  });
});

describe('Game: 射撃', () => {
  it('fire でツイン弾を発射しクールダウンが効く', () => {
    const g = playingGame();
    g.update(0.016, makeInput({ fire: true }));
    expect(g.bullets).toHaveLength(2);
    expect(g.bullets.every((b) => b.friendly && b.vy < 0)).toBe(true);
    g.update(0.016, makeInput({ fire: true }));
    expect(g.bullets).toHaveLength(2); // クールダウン中
    g.update(0.2, makeInput({ fire: true }));
    expect(g.bullets).toHaveLength(4);
  });

  it('タッチ中はオートファイアする', () => {
    const g = playingGame();
    g.update(0.016, makeInput({ touchX: g.px, touchY: g.py + 60 }));
    expect(g.bullets).toHaveLength(2);
  });

  it('入力がなければ撃たない', () => {
    const g = playingGame();
    g.update(0.016, makeInput());
    expect(g.bullets).toHaveLength(0);
  });
});

describe('Game: 敵のスポーンと挙動', () => {
  it('時間経過で敵がスポーンする', () => {
    const g = playingGame();
    g.update(1, makeInput());
    expect(g.enemies).toHaveLength(1);
  });

  it('スポーン間隔は時間経過で短くなり下限 0.28 を持つ', () => {
    const g = playingGame();
    g.time = 100;
    g.spawnTimer = 0.001;
    g.update(0.01, makeInput());
    expect(g.spawnTimer).toBe(0.28);
  });

  it('wave は 15 秒ごとに上がる', () => {
    const g = playingGame();
    g.time = 31;
    g.update(0.001, makeInput());
    expect(g.wave).toBe(3);
  });

  it('weaver は左端で反射する', () => {
    const g = playingGame();
    const e = makeEnemy({ kind: 'weaver', r: 15, hp: 2, maxHp: 2, x: 16, vx: -100 });
    g.enemies.push(e);
    g.update(0.05, makeInput());
    expect(e.vx).toBe(100);
    expect(e.x).toBeGreaterThanOrEqual(e.r);
  });

  it('weaver は右端で反射する', () => {
    const g = playingGame();
    const e = makeEnemy({ kind: 'weaver', r: 15, hp: 2, maxHp: 2, x: W - 16, vx: 100 });
    g.enemies.push(e);
    g.update(0.05, makeInput());
    expect(e.vx).toBe(-100);
    expect(e.x).toBeLessThanOrEqual(W - e.r);
  });

  it('weaver が画面中央にいる間は反射しない', () => {
    const g = playingGame();
    const e = makeEnemy({ kind: 'weaver', r: 15, hp: 2, maxHp: 2, x: 240, vx: 100 });
    g.enemies.push(e);
    g.update(0.016, makeInput());
    expect(e.vx).toBe(100);
  });

  it('tank はプレイヤーに向けて弾を撃つ', () => {
    const g = playingGame();
    g.px = 240;
    g.py = 600;
    g.enemies.push(
      makeEnemy({ kind: 'tank', r: 26, hp: 5, maxHp: 5, x: 240, y: 100, vy: 0, fireTimer: 0.001 }),
    );
    g.update(0.01, makeInput());
    const shot = g.bullets.find((b) => !b.friendly);
    expect(shot).toBeDefined();
    expect(shot!.vy).toBeGreaterThan(0);
    expect(g.enemies[0].fireTimer).toBeCloseTo(1.6);
  });

  it('tank と同座標でも距離 0 除算にならない', () => {
    const g = playingGame();
    g.invincible = 5; // 接触ダメージ回避
    g.enemies.push(
      makeEnemy({ kind: 'tank', r: 26, hp: 5, maxHp: 5, x: g.px, y: g.py, vy: 0, fireTimer: 0.001 }),
    );
    g.update(0.001, makeInput());
    const shot = g.bullets.find((b) => !b.friendly)!;
    expect(Number.isFinite(shot.vx)).toBe(true);
    expect(Number.isFinite(shot.vy)).toBe(true);
  });

  it('tank の fireTimer が残っていれば撃たない', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ kind: 'tank', r: 26, hp: 5, maxHp: 5, fireTimer: 10 }));
    g.update(0.016, makeInput());
    expect(g.bullets).toHaveLength(0);
  });

  it('画面外へ抜けた敵は除去される', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ y: H + 100 }));
    g.update(0.016, makeInput());
    expect(g.enemies).toHaveLength(0);
  });
});

describe('Game: 弾の移動と除去', () => {
  it('画面外に出た弾は方向を問わず除去される', () => {
    const g = playingGame();
    g.bullets.push(
      makeBullet({ x: 240, y: -100 }), // 上
      makeBullet({ x: 240, y: H + 100 }), // 下
      makeBullet({ x: -100, y: 300 }), // 左
      makeBullet({ x: W + 100, y: 300 }), // 右
      makeBullet({ x: 240, y: 300 }), // 画面内
    );
    g.update(0.0001, makeInput());
    expect(g.bullets).toHaveLength(1);
    expect(g.bullets[0].y).toBeCloseTo(300, 0);
  });
});

describe('Game: 戦闘と被弾', () => {
  it('自弾が敵を撃破するとスコア・シェイク・爆発が発生する', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ x: 100, y: 100, vy: 0, hp: 1, maxHp: 1 }));
    g.bullets.push(makeBullet({ x: 100, y: 100 }));
    g.update(0.0001, makeInput());
    expect(g.enemies).toHaveLength(0);
    expect(g.bullets).toHaveLength(0);
    expect(g.score).toBe(100);
    expect(g.shake).toBeGreaterThan(0);
    expect(g.particles.length).toBeGreaterThan(0);
  });

  it('HP が残る敵はダメージのみ受ける', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ kind: 'weaver', x: 100, y: 100, vy: 0, hp: 2, maxHp: 2, r: 15 }));
    g.bullets.push(makeBullet({ x: 100, y: 100 }));
    g.update(0.0001, makeInput());
    expect(g.enemies).toHaveLength(1);
    expect(g.enemies[0].hp).toBe(1);
    expect(g.score).toBe(0);
  });

  it('weaver 撃破時は緑系の爆発になる(分岐確認)', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ kind: 'weaver', x: 100, y: 100, vy: 0, hp: 1, maxHp: 1, r: 15 }));
    g.bullets.push(makeBullet({ x: 100, y: 100 }));
    g.update(0.0001, makeInput());
    expect(g.score).toBe(250);
    expect(g.particles.some((p) => p.hue >= 130)).toBe(true);
  });

  it('消費済みの弾は同一フレームで他の敵に当たらない', () => {
    const g = playingGame();
    g.enemies.push(
      makeEnemy({ x: 100, y: 100, vy: 0, hp: 1, maxHp: 1 }),
      makeEnemy({ x: 102, y: 100, vy: 0, hp: 1, maxHp: 1 }),
    );
    g.bullets.push(makeBullet({ x: 100, y: 100 }));
    g.update(0.0001, makeInput());
    expect(g.enemies).toHaveLength(1); // 1 体だけ撃破
  });

  it('同一フレームで撃破済みの敵に 2 発目は当たらない', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ x: 100, y: 100, vy: 0, hp: 1, maxHp: 1 }));
    g.bullets.push(makeBullet({ x: 100, y: 100 }), makeBullet({ x: 101, y: 100 }));
    g.update(0.0001, makeInput());
    expect(g.score).toBe(100); // スコアは 1 体分のみ
    expect(g.bullets).toHaveLength(1); // 2 発目は残る
  });

  it('敵弾は敵に当たらない', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ x: 100, y: 100, vy: 0 }));
    g.bullets.push(makeBullet({ x: 100, y: 100, friendly: false }));
    g.update(0.0001, makeInput());
    expect(g.enemies).toHaveLength(1);
  });

  it('離れた弾は当たらない', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ x: 100, y: 100, vy: 0 }));
    g.bullets.push(makeBullet({ x: 400, y: 600 }));
    g.update(0.0001, makeInput());
    expect(g.enemies).toHaveLength(1);
    expect(g.bullets).toHaveLength(1);
  });

  it('敵弾を受けるとライフが減り無敵時間が付く', () => {
    const g = playingGame();
    g.bullets.push(makeBullet({ x: g.px, y: g.py, friendly: false }));
    g.update(0.0001, makeInput());
    expect(g.lives).toBe(2);
    expect(g.invincible).toBe(2);
    expect(g.bullets).toHaveLength(0);
  });

  it('同一フレームの 2 発目は無敵で防がれる', () => {
    const g = playingGame();
    g.bullets.push(
      makeBullet({ x: g.px, y: g.py, friendly: false }),
      makeBullet({ x: g.px, y: g.py, friendly: false }),
    );
    g.update(0.0001, makeInput());
    expect(g.lives).toBe(2); // 1 回しか減らない
  });

  it('敵と接触すると敵は消滅しライフが減る', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ x: g.px, y: g.py, vy: 0 }));
    g.update(0.0001, makeInput());
    expect(g.enemies).toHaveLength(0);
    expect(g.lives).toBe(2);
  });

  it('無敵中は敵と接触してもダメージを受けない', () => {
    const g = playingGame();
    g.invincible = 5;
    g.enemies.push(makeEnemy({ x: g.px, y: g.py, vy: 0 }));
    g.update(0.0001, makeInput());
    expect(g.lives).toBe(3);
    expect(g.enemies).toHaveLength(1);
  });

  it('同一フレームで撃破済みの敵とは接触ダメージにならない', () => {
    const g = playingGame();
    g.enemies.push(makeEnemy({ x: g.px, y: g.py, vy: 0, hp: 1, maxHp: 1 }));
    g.bullets.push(makeBullet({ x: g.px, y: g.py })); // 自弾が先に撃破する
    g.update(0.0001, makeInput());
    expect(g.lives).toBe(3);
    expect(g.enemies).toHaveLength(0);
  });

  it('ライフが尽きると gameover になる', () => {
    const g = playingGame();
    g.lives = 1;
    g.bullets.push(makeBullet({ x: g.px, y: g.py, friendly: false }));
    g.update(0.0001, makeInput());
    expect(g.state).toBe('gameover');
    expect(g.restartLock).toBe(1);
  });
});

describe('Game: パーティクル', () => {
  it('パーティクルは減衰し寿命が尽きると除去される', () => {
    const g = newGame();
    g.particles.push({ x: 0, y: 0, vx: 10, vy: -10, life: 0.5, maxLife: 0.5, size: 2, hue: 20 });
    g.update(0.1, makeInput());
    expect(g.particles).toHaveLength(1);
    expect(g.particles[0].life).toBeCloseTo(0.4);
    g.update(1, makeInput());
    expect(g.particles).toHaveLength(0);
  });
});
