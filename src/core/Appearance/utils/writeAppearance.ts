import { APPEARANCE_STORAGE_KEY } from '../model/storage';
import type { AppearancePreference } from '../model/types';

/**
 * Записывает снапшот оформления.
 *
 * Возвращает `false`, если запись не удалась: заблокированные данные сайта,
 * исчерпанная квота, приватный режим. Экран оформления по этому признаку
 * откатывает выбор и поднимает тост — выбор, который не переживёт перезагрузку,
 * нельзя показывать сохранённым (ADR-015; ADR-026, решение 4).
 */
export const writeAppearance = (preference: AppearancePreference): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(preference));

    return true;
  } catch {
    return false;
  }
};
