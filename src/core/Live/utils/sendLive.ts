import { LIVE_SEND_EVENT, type LiveClientFrame } from '../model/events';

/**
 * Просит host отправить кадр клиента по живому соединению. Зовёт ремоут; слушает host —
 * владелец сокета (ADR-062, решение 10). Ответа нет: кадр без открытого соединения теряется.
 * Без window (SSR) — no-op, как и у остальных отправителей событий.
 */
export const sendLive = (frame: LiveClientFrame): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(LIVE_SEND_EVENT, { detail: frame }));
};
