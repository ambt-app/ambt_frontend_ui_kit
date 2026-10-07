import { LIVE_EVENT, type LiveSignal } from '../model/events';

/**
 * Раздаёт живой сигнал всем микрофронтендам. Зовёт только host — владелец соединения
 * `ambt.live.v1`; ремоуты слушают `ambt:live:v1` (ADR-062, решение 10).
 * Без window (SSR) — no-op, как и у остальных отправителей событий.
 */
export const notifyLive = (signal: LiveSignal): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(LIVE_EVENT, { detail: signal }));
};
