import { expect, it, vi } from 'vitest';
import { makeCtx } from './helpers';

it('エントリーポイントの読み込みで実ウィンドウからゲームが起動する', async () => {
  const ctx = makeCtx();
  const canvas = document.createElement('canvas');
  canvas.id = 'game';
  Object.assign(canvas, { getContext: () => ctx });
  document.body.appendChild(canvas);
  vi.stubGlobal('requestAnimationFrame', vi.fn());
  try {
    Object.defineProperty(window.navigator, 'serviceWorker', {
      value: { register: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  } catch {
    // 環境が defineProperty を許可しない場合は素通し
  }

  await import('../src/entry');

  expect(canvas.width).toBe(480);
  expect(canvas.height).toBe(720);
  vi.unstubAllGlobals();
});
