import { CHAT_UNREAD_REQUEST_EVENT } from '../model/chatUnread';

/**
 * Просит host прислать карту непрочитанного. Зовёт ремоут чата при монтировании: он стартует
 * позже хоста, и событие `CHAT_UNREAD_EVENT`, отправленное до этого, ему не досталось
 * (ADR-105, решение 7). Ответ — `CHAT_UNREAD_EVENT`; без гранта чата хост не отвечает.
 *
 * Порядок важен: `dispatchEvent` синхронный, и хост отвечает прямо внутри вызова. Подпишитесь на
 * `CHAT_UNREAD_EVENT` до `requestChatUnread()`, иначе ответ пролетит мимо.
 * Без window (SSR) — no-op, как и у остальных отправителей событий.
 */
export const requestChatUnread = (): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(CHAT_UNREAD_REQUEST_EVENT));
};
