import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Заголовок карточки. Без значения блок title не рендерится. */
  title?: ReactNode;
}
