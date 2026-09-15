import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import type { PopupItemTone } from '../../../core/Popup';

export type { PopupItemTone };

export interface PopupProps extends HTMLAttributes<HTMLDivElement> {}

export interface PopupItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /**
   * Тон подписи. `disabled` из оси Tone в Figma живёт отдельным пропом —
   * как у Button, где состояния макета тоже разложены на variant + disabled.
   */
  tone?: PopupItemTone;
  disabled?: boolean;
  /**
   * Выключенный пункт остаётся в фокусе: вместо нативного `disabled` на кнопке
   * `aria-disabled="true"`, а щелчок и Enter/пробел гасятся — `onClick` не
   * зовётся. Нужен меню с клавиатурой (WAI-ARIA APG): стрелки встают и на
   * погашенный пункт, скринридер читает «недоступно». `MenuItem` ставит его сам.
   */
  focusableWhenDisabled?: boolean;
  /** Иконка 16 слева. Берётся у потребителя: внутрь пункта глифы не зашиты. */
  icon?: ReactNode;
  /** Точка категории колонки слева от подписи. */
  dot?: boolean;
  /** Счётчик задач справа. */
  counter?: number | string;
  /** Ключ доски моноширинным. Не `key`: в React это служебный проп. */
  keyLabel?: string;
  /** Стрелка подменю справа. */
  trailing?: ReactNode;
  /**
   * Подсказка второй строкой под подписью, одной строкой с многоточием: почему
   * пункт погашен («В доске нет колонок — задачу принять некуда»). Читается
   * описанием пункта (`aria-describedby`), в том числе у погашенного, и не
   * гаснет вместе с ним — мелкий текст держит 4.5:1 (ADR-034).
   */
  hint?: ReactNode;
  /** Подпись пункта. */
  children?: ReactNode;
}
