import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import {
  isLiveTrackerAccessChanged,
  LIVE_EVENT,
  LIVE_TRACKER_ACCESS_CHANGED,
  LIVE_WIKI_ACCESS_CHANGED,
  type LiveSignal,
  type LiveTrackerAccessChangedSignal,
  type LiveTrackerEventSignal,
  type LiveTrackerSignal,
} from '../model/events';
import { notifyLive } from '../utils/notifyLive';

// ADR-091, решение 10: хаб шлёт tracker access.changed без id, boardId и occurredAt, а урезанный
// кадр события — без boardId. Тип обязан принять оба, не ослабив событие.
const accessChanged: LiveTrackerSignal = { type: 'tracker', kind: LIVE_TRACKER_ACCESS_CHANGED };
const trimmed: LiveTrackerSignal = {
  type: 'tracker',
  id: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c13',
  kind: 'task.updated',
  related: [{ boardId: 'b-1', taskId: 't-3' }],
  occurredAt: '2026-12-10T09:15:00Z',
};

describe('tracker access.changed', () => {
  it('has the same value as the wiki kind, told apart by type', () => {
    expect(LIVE_TRACKER_ACCESS_CHANGED).toBe('access.changed');
    expect(LIVE_TRACKER_ACCESS_CHANGED).toBe(LIVE_WIKI_ACCESS_CHANGED);
  });

  it('passes the hub frame and a trimmed event through the live event', () => {
    const listener = vi.fn();
    window.addEventListener(LIVE_EVENT, listener);
    notifyLive(accessChanged);
    notifyLive(trimmed);
    window.removeEventListener(LIVE_EVENT, listener);

    const details = listener.mock.calls.map(([event]) => (event as CustomEvent<LiveSignal>).detail);
    expect(details).toEqual([{ type: 'tracker', kind: 'access.changed' }, trimmed]);
  });

  it('isLiveTrackerAccessChanged tells the hub frame from events', () => {
    expect(isLiveTrackerAccessChanged(accessChanged)).toBe(true);
    expect(isLiveTrackerAccessChanged(trimmed)).toBe(false);
    // Принимает любой кадр события: вики с тем же видом — не трекер.
    expect(isLiveTrackerAccessChanged({ type: 'wiki', kind: LIVE_WIKI_ACCESS_CHANGED })).toBe(
      false,
    );
    expect(isLiveTrackerAccessChanged({ type: 'resync' })).toBe(false);
    // Событие с тем же видом — не кадр хаба: у него есть id.
    expect(
      isLiveTrackerAccessChanged({
        type: 'tracker',
        id: 'e-1',
        kind: 'access.changed',
        occurredAt: '2026-12-10T09:15:00Z',
      }),
    ).toBe(false);
  });

  it('keeps event keys strict after narrowing', () => {
    const signal = trimmed as LiveTrackerSignal;
    // Без сужения ключи читаются, но могут отсутствовать.
    expectTypeOf(signal.boardId).toEqualTypeOf<string | undefined>();
    expectTypeOf(signal.id).toEqualTypeOf<string | undefined>();
    if (isLiveTrackerAccessChanged(signal)) {
      expectTypeOf(signal).toEqualTypeOf<LiveTrackerAccessChangedSignal>();
      return;
    }
    expectTypeOf(signal).toEqualTypeOf<LiveTrackerEventSignal>();
    expectTypeOf(signal.id).toEqualTypeOf<string>();
    expectTypeOf(signal.occurredAt).toEqualTypeOf<string>();
    expectTypeOf(signal.boardId).toEqualTypeOf<string | undefined>();
  });

  it('refuses a hub frame with event keys and an event without id', () => {
    // @ts-expect-error у кадра хаба нет ключей события
    const withBoard: LiveTrackerSignal = {
      type: 'tracker',
      kind: 'access.changed',
      boardId: 'b-1',
    };
    // @ts-expect-error у события id и occurredAt обязательны
    const withoutId: LiveTrackerSignal = { type: 'tracker', kind: 'task.updated', boardId: 'b-1' };
    expect([withBoard, withoutId]).toHaveLength(2);
  });
});
