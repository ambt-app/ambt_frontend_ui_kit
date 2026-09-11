import type { ButtonIconPosition, ButtonSize, ButtonTone, ButtonVariant } from '../../../core';

export type { ButtonIconPosition, ButtonSize, ButtonTone, ButtonVariant };

export interface ButtonProps {
  type?: 'button' | 'submit' | 'reset';
  loading?: boolean;
  disabled?: boolean;
  /** Выбранное / «нажатое» состояние из макета (не CSS `:active`). */
  active?: boolean;
  variant?: ButtonVariant;
  /**
   * Краска текстовой кнопки (`variant: 'link'`): `accent` — действие строки
   * («Восстановить»), `muted` — второстепенное («Показать ещё»), `danger` —
   * разрушительное («Отозвать»). У остальных вариантов не действует.
   * По умолчанию `accent`.
   */
  tone?: ButtonTone;
  /** Размер: `small` / `normal` / `large`. По умолчанию `normal`. */
  size?: ButtonSize;
  iconPosition?: ButtonIconPosition;
  /** Квадратная кнопка только с иконкой. Без подписи; задайте `aria-label`. */
  iconOnly?: boolean;
  /**
   * Если задан — рендерит vue-router `RouterLink` со стилями кнопки.
   * Для навигации: средняя кнопка мыши / копирование ссылки / строка статуса работают.
   */
  to?: string;
}
