import { LICENSE_EVENT } from '../model/events';

/**
 * Сообщает host, что запрос с cookie получил `402`.
 * Без window (SSR) — no-op, как и у остальных отправителей событий.
 */
export const notifyLicense = (): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(LICENSE_EVENT));
};
