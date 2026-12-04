import type { ButtonHTMLAttributes } from 'react';
import type { FavoriteToggleVariant } from '../../../core';

export type { FavoriteToggleVariant };

/**
 * Звезда избранного (ADR-084, р. 6 и 8; NF-23). Остальные атрибуты ложатся на
 * `<button>`; `aria-label` берётся из `addLabel` / `removeLabel`, `aria-pressed`
 * не ставится: состояние уже сказано именем.
 */
export interface FavoriteToggleProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'type' | 'children' | 'aria-pressed' | 'aria-label' | 'onChange'
  > {
  /** Отмечено ли. Только controlled: оптимистичную смену и откат ведёт потребитель. */
  pressed: boolean;
  /** Нажатие: новое значение (`!pressed`). */
  onPressedChange?: (pressed: boolean) => void;
  /** Имя неотмеченной: «В избранное». */
  addLabel?: string;
  /** Имя отмеченной: «Убрать из избранного». */
  removeLabel?: string;
  /** Вид по месту: `ghost-compact` (по умолчанию) · `ghost-list` · `ghost` · `outline`. */
  variant?: FavoriteToggleVariant;
  /**
   * Неотмеченная видна только при наведении на хозяина и в фокусе (карточка
   * доски, NF-23.4). Хозяину — класс `favoriteToggleClassNames.revealHost`.
   * На касании и уже 768 видна всегда. У `outline` не действует.
   */
  reveal?: boolean;
}
