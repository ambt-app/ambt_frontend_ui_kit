import { GRANTS_CHANGED_EVENT } from '../model/events';

/**
 * Сообщает всем микрофронтендам, что гранты изменились.
 * Без window (SSR) — no-op, как и у диспетчера тостов.
 */
export const notifyGrantsChanged = (): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(GRANTS_CHANGED_EVENT));
};
