import { APPEARANCE_SCHEME_COUNT, APPEARANCE_STYLE_ORDER } from '../model/data';
import type {
  AppearanceModePreference,
  AppearancePreference,
  AppearanceStyle,
} from '../model/types';

const MODES: AppearanceModePreference[] = ['light', 'dark', 'system'];

/**
 * Проверяет форму предпочтения: им пользуются и чтение снапшота, и слушатель
 * события. Данные приходят снаружи типизации — из `localStorage` (правка
 * руками, снапшот из будущей версии) и из `detail` чужого микрофронтенда.
 *
 * Диапазон схемы проверяется, но сохранением выбора при смене стилистики
 * считать его нельзя: у всех четырёх стилистик схем поровну, подрезка индекса
 * не сработает никогда, и Верстак · Охра стал бы Бетоном · Волной. Сброс схемы
 * в `0` при смене стилистики — дело экрана оформления (ADR-026, решение 2).
 */
export const isAppearancePreference = (value: unknown): value is AppearancePreference => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const { style, scheme, mode } = value as Record<keyof AppearancePreference, unknown>;

  return (
    APPEARANCE_STYLE_ORDER.includes(style as AppearanceStyle) &&
    typeof scheme === 'number' &&
    Number.isInteger(scheme) &&
    scheme >= 0 &&
    scheme < APPEARANCE_SCHEME_COUNT &&
    MODES.includes(mode as AppearanceModePreference)
  );
};
