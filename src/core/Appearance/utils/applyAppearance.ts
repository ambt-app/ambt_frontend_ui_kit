import type { AppearancePreference } from '../model/types';
import { resolveAppearanceMode } from './resolveAppearanceMode';

/**
 * Ставит три атрибута оформления на корень документа.
 *
 * Единственный способ, которым оформление попадает в документ: оси едут
 * каскадом, а не пропами и не `style.setProperty` (ADR-006, решение 3, пункт 1;
 * ADR-026, решение 1). Вызывать это вправе только владелец документа — хост, а
 * в standalone собственный bootstrap ремоута.
 *
 * Атрибуты ставятся все три разом: «половина атрибутов» — не состояние, к
 * которому кто-то верстает. Без `document` (SSR) — no-op.
 */
export const applyAppearance = (preference: AppearancePreference): void => {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;

  root.setAttribute('data-style', preference.style);
  root.setAttribute('data-scheme', String(preference.scheme));
  root.setAttribute('data-mode', resolveAppearanceMode(preference.mode));
};
