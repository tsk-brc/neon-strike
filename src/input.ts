import type { InputState } from './core/game';

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CanvasRectSource {
  getBoundingClientRect(): RectLike;
}

export interface ListenerTarget {
  addEventListener(type: string, listener: (ev: Event) => void, options?: { passive?: boolean }): void;
}

interface TouchLike {
  clientX: number;
  clientY: number;
}

interface TouchEventLike extends Event {
  touches: ArrayLike<TouchLike>;
}

type Action = 'left' | 'right' | 'up' | 'down' | 'fire';

const KEY_MAP: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'fire',
  KeyZ: 'fire',
  Enter: 'fire',
};

/** キーボードとタッチの両方に対応した入力ハンドラ。 */
export class Input {
  readonly state: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    touchX: null,
    touchY: null,
  };

  constructor(
    private readonly target: ListenerTarget,
    private readonly canvas: CanvasRectSource,
    private readonly gameW: number,
    private readonly gameH: number,
  ) {}

  attach(): void {
    this.target.addEventListener('keydown', (e) => this.onKey(e as KeyboardEvent, true));
    this.target.addEventListener('keyup', (e) => this.onKey(e as KeyboardEvent, false));
    const onTouch = (e: Event): void => this.onTouch(e as TouchEventLike);
    this.target.addEventListener('touchstart', onTouch, { passive: false });
    this.target.addEventListener('touchmove', onTouch, { passive: false });
    this.target.addEventListener('touchend', onTouch, { passive: false });
    this.target.addEventListener('touchcancel', onTouch, { passive: false });
  }

  onKey(e: KeyboardEvent, down: boolean): void {
    const action = KEY_MAP[e.code];
    if (!action) return;
    e.preventDefault();
    this.state[action] = down;
  }

  onTouch(e: TouchEventLike): void {
    e.preventDefault();
    const t = e.touches[0];
    if (!t) {
      this.state.touchX = null;
      this.state.touchY = null;
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    this.state.touchX = ((t.clientX - rect.left) / rect.width) * this.gameW;
    this.state.touchY = ((t.clientY - rect.top) / rect.height) * this.gameH;
  }
}
