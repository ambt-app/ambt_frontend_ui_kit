import { APPEARANCE_STORAGE_KEY } from '../model/storage';
import type { AppearancePreference } from '../model/types';
import { isAppearancePreference } from './isAppearancePreference';

/**
 * Читает снапшот оформления.
 *
 * `null` означает «снапшота нет» — и для пустого хранилища, и для негодного
 * значения (чужая версия, правка руками, битый JSON): звонящий подставляет
 * `DEFAULT_APPEARANCE` (ADR-026, решение 6).
 *
 * Обращение к `localStorage` обязано быть в `try`/`catch`: в приватном режиме
 * части браузеров сам доступ к свойству бросает `SecurityError`.
 */
export const readAppearance = (): AppearancePreference | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);

    if (raw === null) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    return isAppearancePreference(parsed) ? parsed : null;
  } catch {
    return null;
  }
};
