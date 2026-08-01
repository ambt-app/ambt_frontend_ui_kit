import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { ButtonIconPosition, ButtonVariant } from '../../../core';

export type { ButtonIconPosition, ButtonVariant };

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children?: ReactNode;
  loading?: boolean;
  /** Выбранное / «нажатое» состояние из макета (не CSS `:active`). */
  active?: boolean;
  variant?: ButtonVariant;
  icon?: ReactNode;
  iconPosition?: ButtonIconPosition;
  /** Квадратная кнопка только с иконкой (48×48). Без подписи; задайте `aria-label`. */
  iconOnly?: boolean;
  /**
   * Если задан — рендерит react-router `Link` со стилями кнопки.
   * Для навигации: средняя кнопка мыши / копирование ссылки / строка статуса работают.
   */
  to?: string;
}
