import { describe, expect, it, vi } from 'vitest';
import { LICENSE_EVENT } from '../model/events';
import { notifyLicense } from '../utils/notifyLicense';

describe('license dispatcher', () => {
  it('dispatches a snapshot-free event on window', () => {
    const listener = vi.fn();
    window.addEventListener(LICENSE_EVENT, listener);

    notifyLicense();

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0]?.[0];
    expect(event).toBeInstanceOf(CustomEvent);
    expect((event as CustomEvent).type).toBe('ambt:license:v1');
    expect((event as CustomEvent).detail).toBeNull();

    window.removeEventListener(LICENSE_EVENT, listener);
  });
});
