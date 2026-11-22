import type { HTMLAttributes, MouseEventHandler } from 'react';
import type { AvatarStackPerson, AvatarStackRing, AvatarStackSize } from '../../../core';

export type { AvatarStackPerson, AvatarStackRing, AvatarStackSize };

/**
 * С `onClick` стопка — кнопка (открывает список наблюдателей, NF-08.5): фокус,
 * цель 44 на узком экране; остальные атрибуты (`aria-expanded`,
 * `aria-haspopup`) ложатся на неё же. Без `onClick` — картинка с доступным
 * именем (`role="img"`).
 */
export interface AvatarStackProps extends Omit<HTMLAttributes<HTMLElement>, 'onClick'> {
  /** Люди по порядку: первые `max` — плашками, остальные — «+N». */
  people: readonly AvatarStackPerson[];
  /** Сколько плашек до «+N». По умолчанию 3 (K-13). */
  max?: number;
  /** Сторона плашек. По умолчанию 26 (NF-08). */
  size?: AvatarStackSize;
  /** Подложка под стопкой — цвет кольца. По умолчанию `panel` (`--sfM`, шторка). */
  ring?: AvatarStackRing;
  /** Подпись доступного имени: «Наблюдатели» → «Наблюдатели: К. Кузнецова, …». */
  label?: string;
  /** Текст пустой стопки: «Никто не следит» (NF-08.3). Без него пустая стопка ничего не рисует. */
  emptyText?: string;
  /** Хвост доступного имени за именами: `(n) => \`и ещё ${n}\``. По умолчанию `and N more`. */
  formatOverflow?: (count: number) => string;
  /** Щелчок по стопке — она становится кнопкой. */
  onClick?: MouseEventHandler<HTMLButtonElement>;
}
