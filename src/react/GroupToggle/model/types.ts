import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { GroupToggleDot, GroupToggleVariant } from '../../../core';

export type { GroupToggleDot, GroupToggleVariant };

/**
 * Кнопка свёртки группы (ADR-086, р. 9 и 10; NF-25). Остальные атрибуты ложатся
 * на `<button>`. Доступное имя — видимый текст: подпись, пометка и число.
 */
export interface GroupToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children' | 'aria-expanded'> {
  /** Раскрыта ли группа. Только controlled: свёртку ведёт потребитель. */
  expanded: boolean;
  /** Нажатие: новое значение (`!expanded`). */
  onExpandedChange?: (expanded: boolean) => void;
  /** Подпись группы: «В работе», «К. Кузнецова», «Без приоритета». */
  label: ReactNode;
  /** Число задач группы, уже отформатированное: «1 204». */
  count: ReactNode;
  /** Ведущий знак: `Avatar size={22}` у исполнителя, `PriorityIcon size={16}` у приоритета. */
  leading?: ReactNode;
  /** Точка категории колонки — вместо `leading` у «Статуса» по категориям. */
  dot?: GroupToggleDot;
  /** Пометка после подписи: «вы» у своей группы исполнителя. */
  tag?: ReactNode;
  /** `table` — в `TableGroupRow` (по умолчанию), `card` — над карточками узкого экрана. */
  variant?: GroupToggleVariant;
}
