import { afterEach, describe, expect, it, vi } from 'vitest';
import { LIVE_EVENT, type LiveSignal } from '../model/events';
import { notifyLive } from '../utils/notifyLive';

describe('live dispatcher', () => {
  const listener = vi.fn();

  afterEach(() => {
    window.removeEventListener(LIVE_EVENT, listener);
    listener.mockReset();
  });

  it('dispatches a tracker signal on window with the frame as detail', () => {
    window.addEventListener(LIVE_EVENT, listener);
    const signal: LiveSignal = {
      type: 'tracker',
      id: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11',
      kind: 'task.moved',
      boardId: 'b-2',
      taskId: 't-7',
      fromBoardId: 'b-1',
      related: [{ boardId: 'b-1', taskId: 't-3' }],
      actorUserId: 'u-1',
      occurredAt: '2026-10-07T09:15:00Z',
      requestId: 'req-42',
    };

    notifyLive(signal);

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0]?.[0];
    expect(event).toBeInstanceOf(CustomEvent);
    expect((event as CustomEvent).type).toBe('ambt:live:v1');
    expect((event as CustomEvent<LiveSignal>).detail).toEqual(signal);
  });

  it('dispatches resync without payload fields', () => {
    window.addEventListener(LIVE_EVENT, listener);

    notifyLive({ type: 'resync' });

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0]?.[0] as CustomEvent<LiveSignal>;
    expect(event.detail).toEqual({ type: 'resync' });
  });
});
