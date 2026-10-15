import type { ToastItem, ToastOptions, ToastType } from './model/types';

export interface ToastQueueConfig {
  onChange: (items: ToastItem[]) => void;
  /** Дефолтная длительность автозакрытия в мс. */
  duration?: number;
  /** Максимум одновременно видимых тостов. */
  maxVisible?: number;
}

interface TimerState {
  remaining: number;
  startedAt: number | null;
  handle: ReturnType<typeof setTimeout> | null;
  paused: boolean;
}

const DEFAULT_DURATION = 5000;
const DEFAULT_MAX_VISIBLE = 3;

const resolveDuration = (duration: number | undefined, fallback: number): number =>
  duration ?? fallback;

/**
 * Очередь тостов: таймеры, пауза, дедуп по key, вытеснение старых.
 * Состояние живёт здесь; адаптер только кладёт snapshot в useState / ref.
 */
export class ToastQueue {
  private readonly onChange: (items: ToastItem[]) => void;
  private readonly defaultDuration: number;
  private readonly maxVisible: number;
  private items: ToastItem[] = [];
  private timers = new Map<string, TimerState>();
  private nextId = 1;
  private destroyed = false;

  constructor(config: ToastQueueConfig) {
    this.onChange = config.onChange;
    this.defaultDuration = config.duration ?? DEFAULT_DURATION;
    this.maxVisible = config.maxVisible ?? DEFAULT_MAX_VISIBLE;
  }

  push(options: ToastOptions): void {
    if (this.destroyed) {
      return;
    }

    const type: ToastType = options.type ?? 'info';
    const duration = resolveDuration(options.duration, this.defaultDuration);
    const title = options.title ?? '';
    const description = options.description;
    const key = options.key;
    const action = options.action;

    if (key) {
      const existing = this.items.find((item) => item.key === key);
      if (existing) {
        this.clearTimer(existing.id);
        existing.type = type;
        existing.title = title;
        existing.description = description;
        existing.duration = duration;
        existing.action = action;
        existing.expanded = false;
        this.emit();
        this.armTimer(existing);
        return;
      }
    }

    const item: ToastItem = {
      id: String(this.nextId++),
      type,
      title,
      description,
      duration,
      key,
      action,
      expanded: false,
    };

    this.items = [...this.items, item];

    while (this.items.length > this.maxVisible) {
      const oldest = this.items[0];
      if (!oldest) {
        break;
      }
      this.removeById(oldest.id, false);
    }

    this.emit();
    this.armTimer(item);
  }

  dismiss(key: string): void {
    if (this.destroyed || !key) {
      return;
    }
    const item = this.items.find((entry) => entry.key === key);
    if (!item) {
      return;
    }
    this.removeById(item.id);
  }

  /**
   * Нажато действие тоста (`ToastOptions.action`): зовёт `onClick` и закрывает
   * тост. Закрывает, только если элемент очереди всё ещё держит то же действие:
   * `onClick` вправе сам показать тост с тем же `key` («Страница восстановлена»
   * после «Отменить»), дедуп перепишет этот же элемент — и закрытие по id
   * убрало бы новый тост, не дав его увидеть. Элемента уже нет (уходит) — ничего.
   */
  runAction(id: string): void {
    if (this.destroyed) {
      return;
    }
    const action = this.items.find((entry) => entry.id === id)?.action;
    if (!action) {
      return;
    }
    action.onClick();
    if (this.items.find((entry) => entry.id === id)?.action === action) {
      this.removeById(id);
    }
  }

  dismissById(id: string): void {
    if (this.destroyed) {
      return;
    }
    this.removeById(id);
  }

  clear(): void {
    if (this.destroyed) {
      return;
    }
    for (const id of [...this.timers.keys()]) {
      this.clearTimer(id);
    }
    this.items = [];
    this.emit();
  }

  pause(id: string): void {
    if (this.destroyed) {
      return;
    }
    const timer = this.timers.get(id);
    if (!timer || timer.paused || timer.remaining <= 0) {
      return;
    }
    if (timer.handle !== null && timer.startedAt !== null) {
      const elapsed = Date.now() - timer.startedAt;
      timer.remaining = Math.max(0, timer.remaining - elapsed);
      clearTimeout(timer.handle);
      timer.handle = null;
      timer.startedAt = null;
    }
    timer.paused = true;
  }

  resume(id: string): void {
    if (this.destroyed) {
      return;
    }
    const item = this.items.find((entry) => entry.id === id);
    const timer = this.timers.get(id);
    if (!(item && timer?.paused)) {
      return;
    }
    timer.paused = false;
    if (timer.remaining <= 0) {
      this.removeById(id);
      return;
    }
    this.schedule(id, timer.remaining);
  }

  setExpanded(id: string, expanded: boolean): void {
    if (this.destroyed) {
      return;
    }
    const item = this.items.find((entry) => entry.id === id);
    if (!item || item.expanded === expanded) {
      return;
    }
    item.expanded = expanded;
    this.emit();
    if (expanded) {
      this.pause(id);
    } else {
      this.resume(id);
    }
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    for (const id of [...this.timers.keys()]) {
      this.clearTimer(id);
    }
    this.items = [];
    this.timers.clear();
  }

  private removeById(id: string, notify = true): void {
    const index = this.items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      return;
    }
    this.clearTimer(id);
    this.items = this.items.filter((entry) => entry.id !== id);
    if (notify) {
      this.emit();
    }
  }

  private armTimer(item: ToastItem): void {
    if (item.duration <= 0) {
      this.timers.delete(item.id);
      return;
    }
    this.timers.set(item.id, {
      remaining: item.duration,
      startedAt: null,
      handle: null,
      paused: false,
    });
    this.schedule(item.id, item.duration);
  }

  private schedule(id: string, delay: number): void {
    const timer = this.timers.get(id);
    if (!timer || this.destroyed) {
      return;
    }
    if (timer.handle !== null) {
      clearTimeout(timer.handle);
    }
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => {
      this.removeById(id);
    }, delay);
  }

  private clearTimer(id: string): void {
    const timer = this.timers.get(id);
    if (!timer) {
      return;
    }
    if (timer.handle !== null) {
      clearTimeout(timer.handle);
    }
    this.timers.delete(id);
  }

  private emit(): void {
    // Новый массив — адаптер может сравнивать по ссылке.
    this.onChange(this.items.map((item) => ({ ...item })));
  }
}
