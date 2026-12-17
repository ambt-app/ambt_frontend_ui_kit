import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import {
  LIVE_CHAT_ACCESS_CHANGED,
  LIVE_EVENT,
  LIVE_WIKI_ACCESS_CHANGED,
  type LiveChatSignal,
  type LiveSignal,
} from '../model/events';
import { notifyLive } from '../utils/notifyLive';

// ADR-097, решение 10; ADR-111, решение 13: кадр чата идёт тем же событием, что трекера и вики.
describe('chat live signal', () => {
  const listener = vi.fn();

  afterEach(() => {
    window.removeEventListener(LIVE_EVENT, listener);
    listener.mockReset();
  });

  const detailOf = (call: number): LiveSignal => {
    const event = listener.mock.calls[call]?.[0] as CustomEvent<LiveSignal>;
    return event.detail;
  };

  it('dispatches a channel frame with every key of the envelope', () => {
    window.addEventListener(LIVE_EVENT, listener);
    const signal: LiveSignal = {
      type: 'chat',
      kind: 'channel.moved',
      channelId: 'c-7',
      spaceId: 's-2',
      occurredAt: '2026-12-17T09:15:00Z',
      actorUserId: 'u-1',
      requestId: 'req-42',
    };

    notifyLive(signal);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(detailOf(0)).toEqual(signal);
  });

  it('carries the parent conversation of a thread frame', () => {
    window.addEventListener(LIVE_EVENT, listener);

    notifyLive({ type: 'chat', kind: 'thread.created', channelId: 'c-9', parentChannelId: 'c-7' });

    const detail = detailOf(0);
    expect(detail.type).toBe('chat');
    expect(detail.type === 'chat' && detail.parentChannelId).toBe('c-7');
  });

  it('dispatches a space frame without a channel and the access change of the hub', () => {
    window.addEventListener(LIVE_EVENT, listener);

    notifyLive({ type: 'chat', kind: 'space.updated', spaceId: 's-2' });
    notifyLive({ type: 'chat', kind: LIVE_CHAT_ACCESS_CHANGED });

    expect(detailOf(0)).toEqual({ type: 'chat', kind: 'space.updated', spaceId: 's-2' });
    expect(detailOf(1)).toEqual({ type: 'chat', kind: 'access.changed' });
  });

  it('has the same access.changed value as the wiki, told apart by type', () => {
    expect(LIVE_CHAT_ACCESS_CHANGED).toBe('access.changed');
    expect(LIVE_CHAT_ACCESS_CHANGED).toBe(LIVE_WIKI_ACCESS_CHANGED);
  });

  it('narrows LiveSignal to the chat frame by type', () => {
    const signal = { type: 'chat', kind: 'channel.created', channelId: 'c-1' } as LiveSignal;

    if (signal.type === 'chat') {
      expectTypeOf(signal).toEqualTypeOf<LiveChatSignal>();
      expectTypeOf(signal.channelId).toEqualTypeOf<string | undefined>();
      expectTypeOf(signal.parentChannelId).toEqualTypeOf<string | undefined>();
    }

    expect(signal.type).toBe('chat');
  });
});
