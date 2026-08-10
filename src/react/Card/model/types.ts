import type { HTMLAttributes, ReactNode } from 'react';
import type { CardTitleTag } from '../../../core';

export type { CardTitleTag };

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Заголовок карточки. Без значения блок title не рендерится. */
  title?: ReactNode;
  /**
   * Тег заголовка. `div` — когда в слоте разметка, а не строка:
   * `<p>` не может содержать блочные элементы. По умолчанию `p`.
   */
  titleAs?: CardTitleTag;
  /** Экшены шапки справа от заголовка. Без значения блок actions не рендерится. */
  actions?: ReactNode;
}
