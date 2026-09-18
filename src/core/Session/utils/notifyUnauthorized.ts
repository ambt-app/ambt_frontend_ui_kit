import { UNAUTHORIZED_EVENT } from '../model/events';

/**
 * Сообщает владельцу сессии, что запрос с cookie получил `401`.
 * Без window (SSR) — no-op, как и у диспетчера тостов.
 */
export const notifyUnauthorized = (): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
};
