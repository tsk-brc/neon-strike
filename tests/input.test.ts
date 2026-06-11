import { describe, expect, it, vi } from 'vitest';
import { Input } from '../src/input';

function makeTarget() {
  const listeners: Record<string, (e: Event) => void> = {};
  return {
    listeners,
    addEventListener: (type: string, fn: (e: Event) => void) => {
      listeners[type] = fn;
    },
  };
}

const canvas = {
  getBoundingClientRect: () => ({ left: 10, top: 20, width: 240, height: 360 }),
};

function setup() {
  const target = makeTarget();
  const input = new Input(target, canvas, 480, 720);
  input.attach();
  return { target, input };
}

function keyEvent(code: string): KeyboardEvent {
  return { code, preventDefault: vi.fn() } as unknown as KeyboardEvent;
}

function touchEvent(touches: Array<{ clientX: number; clientY: number }>): Event {
  return { touches, preventDefault: vi.fn() } as unknown as Event;
}

describe('Input', () => {
  it('attach で必要なリスナーを全て登録する', () => {
    const { target } = setup();
    expect(Object.keys(target.listeners).sort()).toEqual([
      'keydown',
      'keyup',
      'touchcancel',
      'touchend',
      'touchmove',
      'touchstart',
    ]);
  });

  it('対応キーの押下/解放で state が変わり preventDefault される', () => {
    const { target, input } = setup();
    const down = keyEvent('Space');
    target.listeners.keydown(down);
    expect(input.state.fire).toBe(true);
    expect(down.preventDefault).toHaveBeenCalled();

    target.listeners.keyup(keyEvent('Space'));
    expect(input.state.fire).toBe(false);

    target.listeners.keydown(keyEvent('KeyA'));
    target.listeners.keydown(keyEvent('ArrowRight'));
    target.listeners.keydown(keyEvent('KeyW'));
    target.listeners.keydown(keyEvent('ArrowDown'));
    expect(input.state).toMatchObject({ left: true, right: true, up: true, down: true });
  });

  it('未対応キーは無視され preventDefault されない', () => {
    const { target, input } = setup();
    const e = keyEvent('KeyQ');
    target.listeners.keydown(e);
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(input.state.fire).toBe(false);
  });

  it('タッチ座標を CSS ピクセルからゲーム座標へ変換する', () => {
    const { target, input } = setup();
    const e = touchEvent([{ clientX: 130, clientY: 200 }]);
    target.listeners.touchstart(e);
    expect(input.state.touchX).toBeCloseTo(240); // (130-10)/240*480
    expect(input.state.touchY).toBeCloseTo(360); // (200-20)/360*720
    expect((e as unknown as { preventDefault: () => void }).preventDefault).toBeDefined();

    target.listeners.touchmove(touchEvent([{ clientX: 10, clientY: 20 }]));
    expect(input.state.touchX).toBeCloseTo(0);
    expect(input.state.touchY).toBeCloseTo(0);
  });

  it('指が離れたらタッチ座標が null に戻る', () => {
    const { target, input } = setup();
    target.listeners.touchstart(touchEvent([{ clientX: 130, clientY: 200 }]));
    expect(input.state.touchX).not.toBeNull();
    target.listeners.touchend(touchEvent([]));
    expect(input.state.touchX).toBeNull();
    expect(input.state.touchY).toBeNull();

    target.listeners.touchstart(touchEvent([{ clientX: 130, clientY: 200 }]));
    target.listeners.touchcancel(touchEvent([]));
    expect(input.state.touchX).toBeNull();
  });
});
