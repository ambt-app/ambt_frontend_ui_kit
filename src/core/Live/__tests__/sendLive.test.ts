import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { LIVE_EVENT, LIVE_SEND_EVENT, type LiveClientFrame } from '../model/events';
import { sendLive } from '../utils/sendLive';

// ADR-099, решение 8: ремоут просит host отправить кадр клиента — сокетом владеет host.
describe('sendLive', () => {
  const listener = vi.fn();

  afterEach(() => {
    window.removeEventListener(LIVE_SEND_EVENT, listener);
    window.removeEventListener(LIVE_EVENT, listener);
    listener.mockReset();
  });

  const detailOf = (call: number): LiveClientFrame => {
    const event = listener.mock.calls[call]?.[0] as CustomEvent<LiveClientFrame>;
    return event.detail;
  };

  it('dispatches the typing frame on its own event, not on the live one', () => {
    const liveListener = vi.fn();
    window.addEventListener(LIVE_SEND_EVENT, listener);
    window.addEventListener(LIVE_EVENT, liveListener);

    sendLive({ type: 'chat.typing', channelId: 'c-7' });
    window.removeEventListener(LIVE_EVENT, liveListener);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(liveListener).not.toHaveBeenCalled();
    expect(detailOf(0)).toEqual({ type: 'chat.typing', channelId: 'c-7' });
  });

  it('carries the parent conversation of a thread', () => {
    window.addEventListener(LIVE_SEND_EVENT, listener);

    sendLive({ type: 'chat.typing', channelId: 'c-9', parentChannelId: 'c-7' });

    expect(detailOf(0)).toEqual({
      type: 'chat.typing',
      channelId: 'c-9',
      parentChannelId: 'c-7',
    });
  });

  it('types the event detail on window', () => {
    window.addEventListener(LIVE_SEND_EVENT, (event) => {
      expectTypeOf(event.detail).toEqualTypeOf<LiveClientFrame>();
    });
    expect(LIVE_SEND_EVENT).toBe('ambt:live:send:v1');
  });
});
