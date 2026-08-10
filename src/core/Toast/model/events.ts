import type { ToastOptions } from './types';

export const TOAST_SHOW_EVENT = 'ambt:toast:v1';
export const TOAST_DISMISS_EVENT = 'ambt:toast-dismiss:v1';

declare global {
  interface WindowEventMap {
    'ambt:toast:v1': CustomEvent<ToastOptions>;
    /** Без `key` — закрыть все (`toast.clear()`). */
    'ambt:toast-dismiss:v1': CustomEvent<{ key?: string }>;
  }
}
