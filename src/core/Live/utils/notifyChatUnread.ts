import { CHAT_UNREAD_EVENT, type ChatUnreadSnapshot } from '../model/chatUnread';

/**
 * Отдаёт ремоуту чата карту непрочитанного. Зовёт только host — владелец карты: на каждое
 * изменение и в ответ на `CHAT_UNREAD_REQUEST_EVENT` (ADR-105, решение 7).
 * Без window (SSR) — no-op, как и у остальных отправителей событий.
 */
export const notifyChatUnread = (snapshot: ChatUnreadSnapshot): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(CHAT_UNREAD_EVENT, { detail: snapshot }));
};
