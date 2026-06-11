import { Game } from './core/game';
import { mulberry32 } from './core/rng';
import { Input } from './input';
import { Renderer, type Ctx2D } from './render/renderer';

export const GAME_W = 480;
export const GAME_H = 720;

export interface CanvasLike {
  width: number;
  height: number;
  style: { width: string; height: string };
  getContext(type: '2d'): Ctx2D | null;
  getBoundingClientRect(): { left: number; top: number; width: number; height: number };
}

export interface DocumentLike {
  getElementById(id: string): unknown;
}

export interface NavigatorLike {
  serviceWorker?: { register(url: string): Promise<unknown> };
}

export interface BootWindow {
  document: DocumentLike;
  innerWidth: number;
  innerHeight: number;
  navigator: NavigatorLike;
  addEventListener(type: string, listener: (ev: Event) => void): void;
  requestAnimationFrame(cb: (ts: number) => void): number;
}

/** ゲームを起動してメインループを開始する。テスト用に Game を返す。 */
export function boot(win: BootWindow): Game {
  const canvas = win.document.getElementById('game') as CanvasLike | null;
  if (!canvas) throw new Error('canvas #game not found');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context is not available');
  canvas.width = GAME_W;
  canvas.height = GAME_H;

  const fit = (): void => {
    const scale = Math.min(win.innerWidth / GAME_W, win.innerHeight / GAME_H);
    canvas.style.width = `${Math.floor(GAME_W * scale)}px`;
    canvas.style.height = `${Math.floor(GAME_H * scale)}px`;
  };
  fit();
  win.addEventListener('resize', fit);

  const game = new Game(GAME_W, GAME_H, mulberry32(Date.now() >>> 0));
  const input = new Input(win, canvas, GAME_W, GAME_H);
  input.attach();
  const renderer = new Renderer(ctx, GAME_W, GAME_H);

  let last = 0;
  const frame = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
    last = ts;
    game.update(dt, input.state);
    renderer.draw(game);
    win.requestAnimationFrame(frame);
  };
  win.requestAnimationFrame(frame);

  if (win.navigator.serviceWorker) {
    win.navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }
  return game;
}
