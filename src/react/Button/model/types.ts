import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { ButtonIconPosition, ButtonSize, ButtonTone, ButtonVariant } from '../../../core';

export type { ButtonIconPosition, ButtonSize, ButtonTone, ButtonVariant };

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children?: ReactNode;
  loading?: boolean;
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
  /**
   * Пунктирная рамка вторичной кнопки — кнопка добавляет то, чего ещё нет
   * («+ Колонка» в окне колонок доски). Действует только у
   * `variant: 'secondary'`: у ссылки рамки нет, у заливных пунктира в макете нет.
   */
  dashed?: boolean;
  /** Размер: `small` / `normal` / `large`. По умолчанию `normal`. */
  size?: ButtonSize;
  icon?: ReactNode;
  iconPosition?: ButtonIconPosition;
  /** Квадратная кнопка только с иконкой. Без подписи; задайте `aria-label`. */
  iconOnly?: boolean;
  /**
   * Если задан — рендерит react-router `Link` со стилями кнопки.
   * Для навигации: средняя кнопка мыши / копирование ссылки / строка статуса работают.
   */
  to?: string;
}
