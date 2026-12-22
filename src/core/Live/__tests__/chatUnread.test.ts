import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CHAT_UNREAD_EVENT,
  CHAT_UNREAD_REQUEST_EVENT,
  type ChatUnreadSnapshot,
  LIVE_CHAT_UNREAD,
  type LiveChatUnreadSignal,
} from '../model/chatUnread';
import { LIVE_EVENT } from '../model/events';
import { notifyChatUnread } from '../utils/notifyChatUnread';
import { requestChatUnread } from '../utils/requestChatUnread';

// ADR-105, решение 7: хост — владелец карты, ремоут монтируется позже и просит снимок.
describe('chat unread contract', () => {
  const listener = vi.fn();

  const detailOf = (call: number): unknown => {
    const event = listener.mock.calls[call]?.[0] as CustomEvent<unknown>;
    return event.detail;
  };

  afterEach(() => {
    window.removeEventListener(CHAT_UNREAD_EVENT, listener);
    window.removeEventListener(CHAT_UNREAD_REQUEST_EVENT, listener);
    window.removeEventListener(LIVE_EVENT, listener);
    listener.mockReset();
  });

  it('keeps the contract event names stable', () => {
    expect(CHAT_UNREAD_EVENT).toBe('ambt:chat-unread:v1');
    expect(CHAT_UNREAD_REQUEST_EVENT).toBe('ambt:chat-unread:request:v1');
    expect(LIVE_CHAT_UNREAD).toBe('unread');
  });

  it('hands the whole map to the remote on its own event, not on the live one', () => {
    const snapshot: ChatUnreadSnapshot = {
      conversations: [
        {
          id: 'c-1',
          kind: 'topic',
          lastReadSeq: 40,
          unread: true,
          mentions: 2,
          dmUnread: 0,
        },
        {
          id: 'd-1',
          kind: 'dm',
          lastReadSeq: 7,
          unread: false,
          mentions: 0,
          dmUnread: 3,
          atSeq: 10,
        },
      ],
      total: 5,
    };
    const liveListener = vi.fn();
    window.addEventListener(CHAT_UNREAD_EVENT, listener);
    window.addEventListener(LIVE_EVENT, liveListener);

    notifyChatUnread(snapshot);
    window.removeEventListener(LIVE_EVENT, liveListener);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(liveListener).not.toHaveBeenCalled();
    expect(detailOf(0)).toBe(snapshot);
  });

  it('asks the host for the snapshot without a payload', () => {
    window.addEventListener(CHAT_UNREAD_REQUEST_EVENT, listener);
    const mapListener = vi.fn();
    window.addEventListener(CHAT_UNREAD_EVENT, mapListener);

    requestChatUnread();
    window.removeEventListener(CHAT_UNREAD_EVENT, mapListener);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(mapListener).not.toHaveBeenCalled();
    expect(detailOf(0)).toBeNull();
  });

  it('types the hub frame: state of the touched conversations after a change', () => {
    const frame: LiveChatUnreadSignal = {
      type: 'chat',
      kind: LIVE_CHAT_UNREAD,
      change: 'read_all',
      conversations: [
        {
          id: 'c-1',
          kind: 'thread',
          parentChannelId: 'c-0',
          lastReadSeq: 9,
          unread: false,
          mentions: 0,
          dmUnread: 0,
          atSeq: 9,
        },
      ],
    };

    expect(frame.conversations[0]?.parentChannelId).toBe('c-0');
  });

  it('accepts a change the kit does not know yet (proto: apply it as plain state)', () => {
    // `notify` придёт с ADR-106: тип не должен требовать выката кита раньше сервера.
    const frame: LiveChatUnreadSignal = {
      type: 'chat',
      kind: LIVE_CHAT_UNREAD,
      change: 'notify',
      conversations: [],
    };

    expect(frame.change).toBe('notify');
  });

  it('answers the request synchronously: the remote must subscribe before asking', () => {
    const snapshot: ChatUnreadSnapshot = { conversations: [], total: 0 };
    const answer = () => notifyChatUnread(snapshot);
    window.addEventListener(CHAT_UNREAD_REQUEST_EVENT, answer);
    const early = vi.fn();
    window.addEventListener(CHAT_UNREAD_EVENT, early);

    requestChatUnread();
    const late = vi.fn();
    window.addEventListener(CHAT_UNREAD_EVENT, late);
    window.removeEventListener(CHAT_UNREAD_REQUEST_EVENT, answer);
    window.removeEventListener(CHAT_UNREAD_EVENT, early);
    window.removeEventListener(CHAT_UNREAD_EVENT, late);

    expect(early).toHaveBeenCalledTimes(1);
    expect(late).not.toHaveBeenCalled();
  });
});
