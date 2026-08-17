import { describe, expect, it, vi } from 'vitest';
import { GRANTS_CHANGED_EVENT } from '../model/events';
import { notifyGrantsChanged } from '../utils/notifyGrantsChanged';

describe('grants dispatcher', () => {
  it('dispatches a snapshot-free event on window', () => {
    const listener = vi.fn();
    window.addEventListener(GRANTS_CHANGED_EVENT, listener);

    notifyGrantsChanged();

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0]?.[0];
    expect(event).toBeInstanceOf(CustomEvent);
    expect((event as CustomEvent).detail).toBeNull();

    window.removeEventListener(GRANTS_CHANGED_EVENT, listener);
  });
});
