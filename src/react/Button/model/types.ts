import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import type {
  ButtonIconPosition,
  ButtonIconSize,
  ButtonSize,
  ButtonTone,
  ButtonVariant,
} from '../../../core';

export type { ButtonIconPosition, ButtonIconSize, ButtonSize, ButtonTone, ButtonVariant };

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children?: ReactNode;
  /**
   * Узел `<button>` (React 19: `ref` — обычный проп). У кнопки-ссылки (`to`) не
   * действует: там рисуется `Link`.
   */
  ref?: Ref<HTMLButtonElement>;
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
   * («+ Колонка» в окне колонок доски). У `variant: 'link'` — «Показать ещё» в
   * пунктирной рамке (NF-11.13): высота 32, на ≤ 767 — 44. У заливных не действует.
   */
  dashed?: boolean;
  /** Размер: `small` / `normal` / `large`. По умолчанию `normal`. */
  size?: ButtonSize;
  icon?: ReactNode;
  iconPosition?: ButtonIconPosition;
  /** Квадратная кнопка только с иконкой. Без подписи; задайте `aria-label`. */
  iconOnly?: boolean;
  /**
   * Размер значка, px, — когда кадр задаёт его отдельно от размера кнопки:
   * «Открыть на доске» 15, карандаш «Изменить эпик/родителя» 13 (K-49, X-TW.2,
   * X-TW.3). Без него значок — по размеру кнопки: 14 / 16 / 20.
   */
  iconSize?: ButtonIconSize;
  /**
   * Если задан — рендерит react-router `Link` со стилями кнопки.
   * Для навигации: средняя кнопка мыши / копирование ссылки / строка статуса работают.
   */
  to?: string;
}
