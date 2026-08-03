import type { ButtonIconPosition, ButtonVariant } from '../../../core';

export type { ButtonIconPosition, ButtonVariant };

export interface ButtonProps {
  type?: 'button' | 'submit' | 'reset';
  loading?: boolean;
  disabled?: boolean;
  /** Выбранное / «нажатое» состояние из макета (не CSS `:active`). */
  active?: boolean;
  variant?: ButtonVariant;
  iconPosition?: ButtonIconPosition;
  /** Квадратная кнопка только с иконкой (48×48). Без подписи; задайте `aria-label`. */
  iconOnly?: boolean;
  /**
   * Если задан — рендерит vue-router `RouterLink` со стилями кнопки.
   * Для навигации: средняя кнопка мыши / копирование ссылки / строка статуса работают.
   */
  to?: string;
}
