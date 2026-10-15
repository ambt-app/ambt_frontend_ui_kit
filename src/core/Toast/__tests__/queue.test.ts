import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ToastItem } from '../model/types';
import { ToastQueue } from '../queue';

describe('ToastQueue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const createQueue = (overrides?: { duration?: number; maxVisible?: number }) => {
    const snapshots: ToastItem[][] = [];
    const queue = new ToastQueue({
      onChange: (items) => {
        snapshots.push(items);
      },
      duration: overrides?.duration,
      maxVisible: overrides?.maxVisible,
    });
    return { queue, snapshots, latest: () => snapshots[snapshots.length - 1] ?? [] };
  };

  // Действие тоста (AMBT-112) едет в элемент очереди и обновляется при дедупе.
  it('keeps the action of a toast and replaces it on a dedupe', () => {
    const { queue, latest } = createQueue();
    const first = { label: 'Отменить', onClick: vi.fn() };
    const second = { label: 'Вернуть', onClick: vi.fn() };

    queue.push({ title: 'Страница в корзине', key: 'trash', action: first });
    expect(latest()[0]?.action).toBe(first);

    queue.push({ title: 'Страница в корзине', key: 'trash', action: second });
    expect(latest()).toHaveLength(1);
    expect(latest()[0]?.action).toBe(second);

    queue.push({ title: 'Страница в корзине', key: 'trash' });
    expect(latest()[0]?.action).toBeUndefined();
  });

  // Ревью #112: действие закрывает тост, но не тот, что показал сам `onClick`
  // с тем же `key` (дедуп переписывает элемент и держит его id).
  it('runs the action and closes the toast unless the action replaced it', () => {
    const { queue, latest } = createQueue();
    const undo = vi.fn();
    queue.push({
      title: 'Страница в корзине',
      key: 'trash',
      action: { label: 'Отменить', onClick: undo },
    });
    const id = latest()[0]?.id as string;

    queue.runAction(id);
    expect(undo).toHaveBeenCalledTimes(1);
    expect(latest()).toHaveLength(0);

    queue.push({
      title: 'Страница в корзине',
      key: 'trash',
      action: {
        label: 'Отменить',
        onClick: () => queue.push({ title: 'Страница восстановлена', key: 'trash' }),
      },
    });
    queue.runAction(latest()[0]?.id as string);
    expect(latest()).toHaveLength(1);
    expect(latest()[0]?.title).toBe('Страница восстановлена');

    // Элемента без действия или уже ушедшего — не трогаем.
    queue.runAction('missing');
    expect(latest()).toHaveLength(1);
  });

  it('pushes items with defaults and auto-dismisses after duration', () => {
    const { queue, latest } = createQueue({ duration: 1000 });

    queue.push({ title: 'Hello' });

    expect(latest()).toHaveLength(1);
    expect(latest()[0]).toMatchObject({
      type: 'info',
      title: 'Hello',
      duration: 1000,
      expanded: false,
    });

    vi.advanceTimersByTime(999);
    expect(latest()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(latest()).toHaveLength(0);
  });

  it('auto-dismisses after 5s by default, including errors', () => {
    const { queue, latest } = createQueue();

    queue.push({ type: 'error', title: 'Boom' });

    expect(latest()[0]?.duration).toBe(5000);
    vi.advanceTimersByTime(4999);
    expect(latest()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(latest()).toHaveLength(0);
  });

  it('dedupes by key and resets the timer', () => {
    const { queue, latest } = createQueue({ duration: 5000 });

    queue.push({ key: 'save', title: 'One', description: 'a' });
    vi.advanceTimersByTime(4000);
    queue.push({ key: 'save', title: 'Two', description: 'b' });

    expect(latest()).toHaveLength(1);
    expect(latest()[0]).toMatchObject({ title: 'Two', description: 'b', key: 'save' });

    vi.advanceTimersByTime(4999);
    expect(latest()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(latest()).toHaveLength(0);
  });

  it('evicts the oldest when maxVisible is exceeded', () => {
    const { queue, latest } = createQueue({ maxVisible: 3, duration: 0 });

    queue.push({ title: '1' });
    queue.push({ title: '2' });
    queue.push({ title: '3' });
    queue.push({ title: '4' });

    expect(latest().map((item) => item.title)).toEqual(['2', '3', '4']);
  });

  it('pauses and resumes with remaining time via Date.now', () => {
    const { queue, latest } = createQueue({ duration: 5000 });

    queue.push({ title: 'Timed' });
    const id = latest()[0]?.id;
    expect(id).toBeDefined();
    if (!id) {
      throw new Error('expected toast id');
    }

    vi.advanceTimersByTime(2000);
    queue.pause(id);

    vi.advanceTimersByTime(10_000);
    expect(latest()).toHaveLength(1);

    queue.resume(id);
    vi.advanceTimersByTime(2999);
    expect(latest()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(latest()).toHaveLength(0);
  });

  it('pauses while expanded and resumes on collapse', () => {
    const { queue, latest } = createQueue({ duration: 3000 });

    queue.push({ title: 'Expandable', description: 'long' });
    const id = latest()[0]?.id;
    expect(id).toBeDefined();
    if (!id) {
      throw new Error('expected toast id');
    }

    vi.advanceTimersByTime(1000);
    queue.setExpanded(id, true);
    expect(latest()[0]?.expanded).toBe(true);

    vi.advanceTimersByTime(10_000);
    expect(latest()).toHaveLength(1);

    queue.setExpanded(id, false);
    expect(latest()[0]?.expanded).toBe(false);
    vi.advanceTimersByTime(2000);
    expect(latest()).toHaveLength(0);
  });

  it('dismisses by key and clears all', () => {
    const { queue, latest } = createQueue({ duration: 0 });

    queue.push({ key: 'a', title: 'A' });
    queue.push({ key: 'b', title: 'B' });
    queue.dismiss('a');
    expect(latest().map((item) => item.key)).toEqual(['b']);

    queue.clear();
    expect(latest()).toHaveLength(0);
  });

  it('dismisses by id and ignores unknown keys', () => {
    const { queue, latest } = createQueue({ duration: 0 });

    queue.push({ title: 'Keep' });
    queue.push({ title: 'Drop' });
    const dropId = latest()[1]?.id;
    expect(dropId).toBeDefined();
    if (!dropId) {
      throw new Error('expected toast id');
    }

    queue.dismissById(dropId);
    expect(latest().map((item) => item.title)).toEqual(['Keep']);

    queue.dismiss('missing');
    queue.dismissById('missing');
    expect(latest()).toHaveLength(1);
  });

  it('ignores pause/resume without an active timer', () => {
    const { queue, latest } = createQueue({ duration: 0 });

    queue.push({ type: 'error', title: 'Sticky', duration: 0 });
    const id = latest()[0]?.id;
    expect(id).toBeDefined();
    if (!id) {
      throw new Error('expected toast id');
    }

    queue.pause(id);
    queue.resume(id);
    expect(latest()).toHaveLength(1);
  });

  it('removes immediately on resume when remaining hit zero while paused', () => {
    const { queue, latest } = createQueue({ duration: 1000 });

    queue.push({ title: 'Almost' });
    const id = latest()[0]?.id;
    expect(id).toBeDefined();
    if (!id) {
      throw new Error('expected toast id');
    }

    vi.advanceTimersByTime(1000);
    // Таймер ещё не сработал — пауза в тот же тик после истечения remaining.
    queue.pause(id);
    // После pause remaining уже 0 → resume сразу удаляет.
    queue.resume(id);
    expect(latest()).toHaveLength(0);
  });

  it('ignores setExpanded no-ops and operations after destroy', () => {
    const { queue, snapshots, latest } = createQueue({ duration: 0 });

    queue.push({ title: 'One' });
    const id = latest()[0]?.id;
    expect(id).toBeDefined();
    if (!id) {
      throw new Error('expected toast id');
    }

    queue.setExpanded(id, false);
    const before = snapshots.length;
    queue.destroy();
    queue.push({ title: 'Nope' });
    queue.clear();
    queue.dismiss('x');
    queue.dismissById(id);
    queue.pause(id);
    queue.resume(id);
    queue.setExpanded(id, true);
    queue.destroy();

    expect(snapshots.length).toBe(before);
  });

  it('honours explicit duration for error toasts', () => {
    const { queue, latest } = createQueue();

    queue.push({ type: 'error', title: 'Timed error', duration: 2000 });
    expect(latest()[0]?.duration).toBe(2000);
    vi.advanceTimersByTime(2000);
    expect(latest()).toHaveLength(0);
  });
});
