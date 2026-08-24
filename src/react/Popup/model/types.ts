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
  /** Подпись пункта. */
  children?: ReactNode;
}
