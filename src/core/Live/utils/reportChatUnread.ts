import { CHAT_UNREAD_APPLY_EVENT, type ChatUnreadConversation } from '../model/chatUnread';

/**
 * Сообщает хосту состояние бесед из ответов `PUT …/read` и `POST /read-all` (ADR-105, решение 7;
 * AMBT-680). Зовёт ремоут чата сразу после ответа: хост применяет записи тем же правилом
 * свежести, что кадр `unread`, и публикует карту (`CHAT_UNREAD_EVENT`) — счётчик рейла и значок PWA
 * гаснут сразу, а следующая карта хоста не вернёт жирность погашенной беседе. Это для загруженной
 * карты: до первой загрузки записи копятся, как кадры, и уходят вместе с ней. Применение ответа
 * в собственной копии ремоута остаётся оптимистичным и запасным: хост без слушателя (кит ниже этой
 * версии) событие молча пропускает. Пустой список — no-op. Без window (SSR) — no-op.
 */
export const reportChatUnread = (conversations: readonly ChatUnreadConversation[]): void => {
  if (typeof window === 'undefined' || conversations.length === 0) {
    return;
  }
  window.dispatchEvent(
    new CustomEvent(CHAT_UNREAD_APPLY_EVENT, { detail: { conversations: [...conversations] } }),
  );
};
