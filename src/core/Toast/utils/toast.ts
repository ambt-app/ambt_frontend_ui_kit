import { TOAST_DISMISS_EVENT, TOAST_SHOW_EVENT } from '../model/events';
import type { ToastOptions } from '../model/types';

/**
 * Императивный диспетчер: шлёт типизированные CustomEvent на window.
 * Без window (SSR) — no-op. Состояние очереди живёт в единственном viewport.
 */
export const toast = {
  show(options: ToastOptions = {}): void {
    if (typeof window === 'undefined') {
      return;
    }
    window.dispatchEvent(new CustomEvent(TOAST_SHOW_EVENT, { detail: options }));
  },

  dismiss(key: string): void {
    if (typeof window === 'undefined') {
      return;
    }
    window.dispatchEvent(new CustomEvent(TOAST_DISMISS_EVENT, { detail: { key } }));
  },

  clear(): void {
    if (typeof window === 'undefined') {
      return;
    }
    window.dispatchEvent(new CustomEvent(TOAST_DISMISS_EVENT, { detail: {} }));
  },
};
