import { describe, expect, it, vi } from 'vitest';
import { boot, GAME_W, GAME_H, type BootWindow, type NavigatorLike } from '../src/main';
import { makeCtx } from './helpers';

function makeWin(over: { canvasMissing?: boolean; ctxNull?: boolean; navigator?: NavigatorLike } = {}) {
  const ctx = makeCtx();
  const canvas = {
    width: 0,
    height: 0,
    style: { width: '', height: '' },
    getContext: vi.fn(() => (over.ctxNull ? null : ctx)),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 720 }),
  };
  const rafCallbacks: Array<(ts: number) => void> = [];
  const listeners: Record<string, (e: Event) => void> = {};
  const win: BootWindow = {
    document: { getElementById: vi.fn(() => (over.canvasMissing ? null : canvas)) },
    innerWidth: 960,
    innerHeight: 720,
    navigator: over.navigator ?? {},
    addEventListener: (type, fn) => {
      listeners[type] = fn;
    },
    requestAnimationFrame: (cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    },
  };
  return { win, canvas, ctx, rafCallbacks, listeners };
}

describe('boot', () => {
  it('canvas が見つからなければ例外を投げる', () => {
    const { win } = makeWin({ canvasMissing: true });
    expect(() => boot(win)).toThrow('canvas #game not found');
  });

  it('2D コンテキストが取れなければ例外を投げる', () => {
    const { win } = makeWin({ ctxNull: true });
    expect(() => boot(win)).toThrow('2D context is not available');
  });

  it('キャンバスを初期化しアスペクト比を保ってフィットさせる', () => {
    const { win, canvas, listeners } = makeWin();
    boot(win);
    expect(canvas.width).toBe(GAME_W);
    expect(canvas.height).toBe(GAME_H);
    expect(canvas.style.width).toBe('480px'); // scale = min(2, 1) = 1
    expect(canvas.style.height).toBe('720px');

    win.innerWidth = 240;
    win.innerHeight = 720;
    listeners.resize(new Event('resize'));
    expect(canvas.style.width).toBe('240px'); // scale = 0.5
    expect(canvas.style.height).toBe('360px');
  });

  it('メインループが dt をクランプしながらゲームを進める', () => {
    const { win, ctx, rafCallbacks } = makeWin();
    const game = boot(win);
    expect(rafCallbacks).toHaveLength(1);
    rafCallbacks[0](0); // dt = 0
    expect(game.time).toBe(0);
    rafCallbacks[1](16); // dt = 0.016
    expect(game.time).toBeCloseTo(0.016);
    rafCallbacks[2](5016); // 大きな経過時間 → 0.05 にクランプ
    expect(game.time).toBeCloseTo(0.066);
    expect(ctx.save).toHaveBeenCalledTimes(3); // 毎フレーム描画
    expect(rafCallbacks).toHaveLength(4); // ループ継続
  });

  it('Service Worker があれば登録する', () => {
    const register = vi.fn().mockResolvedValue(undefined);
    const { win } = makeWin({ navigator: { serviceWorker: { register } } });
    boot(win);
    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('Service Worker の登録失敗は握りつぶす', async () => {
    const register = vi.fn().mockRejectedValue(new Error('offline'));
    const { win } = makeWin({ navigator: { serviceWorker: { register } } });
    expect(() => boot(win)).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(register).toHaveBeenCalled();
  });

  it('Service Worker 非対応環境では登録しない', () => {
    const { win } = makeWin({ navigator: {} });
    expect(() => boot(win)).not.toThrow();
  });
});
