import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ClickableCardProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Иконка в центре плитки; слот 36×36. */
  icon?: ReactNode;
  /** Подпись под иконкой. */
  children?: ReactNode;
}
