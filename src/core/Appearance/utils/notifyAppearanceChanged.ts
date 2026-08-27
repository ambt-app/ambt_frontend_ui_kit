import { APPEARANCE_CHANGED_EVENT } from '../model/events';
import type { AppearancePreference } from '../model/types';

/**
 * Сообщает владельцу документа, что человек выбрал другое оформление.
 *
 * Этим пользуется экран оформления в профиле: сам он `documentElement` не
 * трогает — писатель атрибутов один (ADR-026, решение 4). Без window (SSR) —
 * no-op, как и у диспетчера тостов.
 */
export const notifyAppearanceChanged = (preference: AppearancePreference): void => {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new CustomEvent(APPEARANCE_CHANGED_EVENT, { detail: preference }));
};
