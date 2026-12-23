import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import {
  CHAT_UNREAD_APPLY_EVENT,
  CHAT_UNREAD_EVENT,
  CHAT_UNREAD_REQUEST_EVENT,
  type ChatUnreadApply,
  type ChatUnreadSnapshot,
  LIVE_CHAT_UNREAD,
  type LiveChatUnreadChange,
  type LiveChatUnreadSignal,
} from '../model/chatUnread';
import { LIVE_EVENT } from '../model/events';
import { notifyChatUnread } from '../utils/notifyChatUnread';
import { reportChatUnread } from '../utils/reportChatUnread';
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
    window.removeEventListener(CHAT_UNREAD_APPLY_EVENT, listener);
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
          atVersion: 14,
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
          atVersion: 12,
        },
      ],
    };

    expect(frame.conversations[0]?.parentChannelId).toBe('c-0');
  });

  // ADR-105, р. 7 (23.12): удаление в ЛС не двигает atSeq, свежесть различает atVersion.
  it('carries atVersion next to atSeq: a delete keeps atSeq and raises only the version', () => {
    const before = {
      id: 'd-1',
      kind: 'dm',
      lastReadSeq: 3,
      unread: true,
      mentions: 0,
      dmUnread: 2,
    } as const;
    const frame: LiveChatUnreadSignal = {
      type: 'chat',
      kind: LIVE_CHAT_UNREAD,
      change: 'dm_message_deleted',
      conversations: [
        { ...before, atSeq: 8, atVersion: 9 },
        { ...before, id: 'd-2', dmUnread: 1, atSeq: 8, atVersion: 10 },
      ],
    };

    const [first, second] = frame.conversations;
    expect(first?.atSeq).toBe(second?.atSeq);
    expect((second?.atVersion ?? 0) > (first?.atVersion ?? 0)).toBe(true);
  });

  // AMBT-499 (proto v0.63.0): удалено сообщение с упоминанием выше отметки — повод `mention_deleted`
  // назван в союзе литералом, а не только растворён в `string`: подсказки редактора его знают.
  it('names mention_deleted in the union of reasons', () => {
    expectTypeOf<
      Extract<LiveChatUnreadChange, 'mention_deleted'>
    >().toEqualTypeOf<'mention_deleted'>();
    const frame: LiveChatUnreadSignal = {
      type: 'chat',
      kind: LIVE_CHAT_UNREAD,
      change: 'mention_deleted',
      conversations: [],
    };
    expect(frame.change).toBe('mention_deleted');
  });

  // Старый svc-chat: шлюз отдаёт atVersion 0, а не пустоту — для потребителя это «неизвестно».
  it('lets the gateway of an old svc-chat send atVersion 0 or no field at all', () => {
    const base = {
      id: 'd-1',
      kind: 'dm',
      lastReadSeq: 3,
      unread: true,
      mentions: 0,
      dmUnread: 2,
    } as const;
    const snapshot: ChatUnreadSnapshot = {
      conversations: [
        { ...base, atVersion: 0 },
        { ...base, id: 'd-2' },
      ],
      total: 4,
    };

    expect(snapshot.conversations.map(({ atVersion }) => atVersion ?? 0)).toEqual([0, 0]);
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

  // svc-chat (AMBT-681): ответ в треде — сигнал подписчикам треда; запись — тред, как у read.
  it('carries a thread_message frame with the state of the thread', () => {
    const frame: LiveChatUnreadSignal = {
      type: 'chat',
      kind: LIVE_CHAT_UNREAD,
      change: 'thread_message',
      conversations: [
        {
          id: 't-1',
          kind: 'thread',
          parentChannelId: 'c-1',
          lastReadSeq: 3,
          unread: true,
          mentions: 0,
          dmUnread: 0,
          atSeq: 9,
          atVersion: 11,
        },
      ],
    };

    expect(frame.change).toBe('thread_message');
    expect(frame.conversations[0]?.kind).toBe('thread');
  });

  // AMBT-680: ремоут сообщает хосту ответ своей отметки; хост применяет и публикует карту.
  it('reports the answer of a read to the host with the apply event', () => {
    expect(CHAT_UNREAD_APPLY_EVENT).toBe('ambt:chat-unread:apply:v1');
    const conversation = {
      id: 'c-1',
      kind: 'topic',
      lastReadSeq: 9,
      unread: false,
      mentions: 0,
      dmUnread: 0,
      atSeq: 9,
      atVersion: 12,
    } as const;
    window.addEventListener(CHAT_UNREAD_APPLY_EVENT, listener);
    const liveListener = vi.fn();
    window.addEventListener(LIVE_EVENT, liveListener);

    reportChatUnread([conversation]);
    window.removeEventListener(LIVE_EVENT, liveListener);

    expect(listener).toHaveBeenCalledTimes(1);
    const apply = detailOf(0) as ChatUnreadApply;
    expect(apply.conversations).toStrictEqual([conversation]);
    expect(liveListener).not.toHaveBeenCalled();
  });

  it('does not report an empty list and copies the one it got', () => {
    window.addEventListener(CHAT_UNREAD_APPLY_EVENT, listener);
    reportChatUnread([]);
    expect(listener).not.toHaveBeenCalled();

    const list = [
      { id: 'c-1', kind: 'topic', lastReadSeq: 1, unread: false, mentions: 0, dmUnread: 0 },
    ] as const;
    const source = [...list];
    reportChatUnread(source);
    source.length = 0;
    expect((detailOf(0) as ChatUnreadApply).conversations).toHaveLength(1);
  });

  // AMBT-683: признак свежего снимка — только у снимка полной загрузки.
  it('carries loadStartedAt only on the snapshot of a full load', () => {
    const fresh: ChatUnreadSnapshot = { conversations: [], total: 0, loadStartedAt: 1234.5 };
    const plain: ChatUnreadSnapshot = { conversations: [], total: 0 };
    window.addEventListener(CHAT_UNREAD_EVENT, listener);

    notifyChatUnread(fresh);
    notifyChatUnread(plain);

    expect((detailOf(0) as ChatUnreadSnapshot).loadStartedAt).toBe(1234.5);
    expect((detailOf(1) as ChatUnreadSnapshot).loadStartedAt).toBeUndefined();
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
