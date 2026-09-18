import { describe, expect, it, vi } from 'vitest';
import { UNAUTHORIZED_EVENT } from '../model/events';
import { notifyUnauthorized } from '../utils/notifyUnauthorized';

describe('unauthorized dispatcher', () => {
  it('dispatches a snapshot-free event on window', () => {
    const listener = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, listener);

    notifyUnauthorized();

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0]?.[0];
    expect(event).toBeInstanceOf(CustomEvent);
    expect((event as CustomEvent).detail).toBeNull();

    window.removeEventListener(UNAUTHORIZED_EVENT, listener);
  });
});
