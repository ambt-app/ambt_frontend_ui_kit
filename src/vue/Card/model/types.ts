import type { CardTitleTag } from '../../../core';

export type { CardTitleTag };

export interface CardProps {
  /** Заголовок карточки. Слот `#title` перекрывает prop. */
  title?: string;
  /**
   * Тег заголовка. `div` — когда в слоте разметка, а не строка:
   * `<p>` не может содержать блочные элементы. По умолчанию `p`.
   */
  titleAs?: CardTitleTag;
}
