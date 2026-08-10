import { afterEach, describe, expect, it, vi } from 'vitest';
import { TOAST_DISMISS_EVENT, TOAST_SHOW_EVENT } from '../model/events';
import { toast } from '../utils/toast';

describe('toast dispatcher', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('dispatches show/dismiss/clear events on window', () => {
    const show = vi.fn();
    const dismiss = vi.fn();
    window.addEventListener(TOAST_SHOW_EVENT, show);
    window.addEventListener(TOAST_DISMISS_EVENT, dismiss);

    toast.show({ type: 'success', title: 'Ok', key: 'k1' });
    toast.dismiss('k1');
    toast.clear();

    expect(show).toHaveBeenCalledTimes(1);
    const showEvent = show.mock.calls[0]?.[0];
    expect(showEvent).toBeInstanceOf(CustomEvent);
    expect((showEvent as CustomEvent).detail).toEqual({
      type: 'success',
      title: 'Ok',
      key: 'k1',
    });

    expect(dismiss).toHaveBeenCalledTimes(2);
    const dismissKeyEvent = dismiss.mock.calls[0]?.[0];
    const dismissClearEvent = dismiss.mock.calls[1]?.[0];
    expect(dismissKeyEvent).toBeInstanceOf(CustomEvent);
    expect(dismissClearEvent).toBeInstanceOf(CustomEvent);
    expect((dismissKeyEvent as CustomEvent).detail).toEqual({ key: 'k1' });
    expect((dismissClearEvent as CustomEvent).detail).toEqual({});

    window.removeEventListener(TOAST_SHOW_EVENT, show);
    window.removeEventListener(TOAST_DISMISS_EVENT, dismiss);
  });

  it('is a no-op when window is undefined', () => {
    const original = globalThis.window;
    // @ts-expect-error — симулируем SSR.
    delete globalThis.window;

    expect(() => {
      toast.show({ title: 'x' });
      toast.dismiss('x');
      toast.clear();
    }).not.toThrow();

    globalThis.window = original;
  });
});
