import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import {
  LIVE_CHAT_ACCESS_CHANGED,
  LIVE_CHAT_DM_CREATED,
  LIVE_CHAT_DM_DELETED,
  LIVE_CHAT_DM_MEMBERS_CHANGED,
  LIVE_CHAT_DM_UPDATED,
  LIVE_CHAT_MESSAGE_CREATED,
  LIVE_CHAT_MESSAGE_DELETED,
  LIVE_CHAT_MESSAGE_UPDATED,
  LIVE_CHAT_TYPING,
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

  // ADR-099, решение 4: кадр сообщения — сигнал без текста, ленту доливают по `changedSince`.
  it('dispatches message frames with messageId, version and requestId', () => {
    window.addEventListener(LIVE_EVENT, listener);
    const signal: LiveSignal = {
      type: 'chat',
      kind: LIVE_CHAT_MESSAGE_UPDATED,
      channelId: 'c-7',
      messageId: 'm-31',
      version: 12,
      actorUserId: 'u-1',
      occurredAt: '2026-12-17T09:15:00Z',
      requestId: 'req-42',
    };

    notifyLive(signal);

    expect(detailOf(0)).toEqual(signal);
  });

  // ADR-099, решение 8: «печатает…» несёт только беседу и печатающего.
  it('dispatches a typing frame with the typing user', () => {
    window.addEventListener(LIVE_EVENT, listener);

    notifyLive({ type: 'chat', kind: LIVE_CHAT_TYPING, channelId: 'c-7', userId: 'u-5' });

    expect(detailOf(0)).toEqual({ type: 'chat', kind: 'typing', channelId: 'c-7', userId: 'u-5' });
  });

  // ADR-098, решение 11: ЛС и группы — свои виды, кадр несёт только беседу.
  it('dispatches a dm frame as is', () => {
    window.addEventListener(LIVE_EVENT, listener);
    const signal: LiveChatSignal = {
      type: 'chat',
      kind: LIVE_CHAT_DM_MEMBERS_CHANGED,
      channelId: 'd-3',
      occurredAt: '2026-12-18T10:00:00Z',
      actorUserId: 'u-5',
    };

    notifyLive(signal);

    expect(detailOf(0)).toEqual(signal);
  });

  // Потребитель выбирает подпуть /react или /vue: виды должны быть в обоих и в ядре.
  // Три динамических импорта целых входов пакета: на нагруженной машине холодная трансформация
  // не укладывается в 5 с (хук коммита падал при load average ~20), поэтому таймаут задан явно.
  it('exports the dm kinds from the core, react and vue entries', async () => {
    const entries = [
      await import('../../index'),
      await import('../../../react'),
      await import('../../../vue'),
    ];

    for (const entry of entries) {
      expect([
        entry.LIVE_CHAT_DM_CREATED,
        entry.LIVE_CHAT_DM_UPDATED,
        entry.LIVE_CHAT_DM_MEMBERS_CHANGED,
        entry.LIVE_CHAT_DM_DELETED,
      ]).toEqual(['dm.created', 'dm.updated', 'dm.members_changed', 'dm.deleted']);
    }
  }, 60_000);

  it('keeps the kind tokens of the dm frames', () => {
    expect(LIVE_CHAT_DM_CREATED).toBe('dm.created');
    expect(LIVE_CHAT_DM_UPDATED).toBe('dm.updated');
    expect(LIVE_CHAT_DM_MEMBERS_CHANGED).toBe('dm.members_changed');
    expect(LIVE_CHAT_DM_DELETED).toBe('dm.deleted');
  });

  it('keeps the kind tokens of the message and typing frames', () => {
    expect(LIVE_CHAT_MESSAGE_CREATED).toBe('message.created');
    expect(LIVE_CHAT_MESSAGE_UPDATED).toBe('message.updated');
    expect(LIVE_CHAT_MESSAGE_DELETED).toBe('message.deleted');
    expect(LIVE_CHAT_TYPING).toBe('typing');
  });

  it('types the message keys of the chat frame', () => {
    expectTypeOf<LiveChatSignal['messageId']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<LiveChatSignal['version']>().toEqualTypeOf<number | undefined>();
    expectTypeOf<LiveChatSignal['userId']>().toEqualTypeOf<string | undefined>();
  });
});
