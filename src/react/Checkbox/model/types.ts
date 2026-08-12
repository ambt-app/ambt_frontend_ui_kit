import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

export interface CheckboxProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'type'> {
  /** Подпись справа от коробки. */
  label?: ReactNode;
  /** Controlled checked. */
  checked?: boolean;
  /** Uncontrolled начальное значение. */
  defaultChecked?: boolean;
  /** Колбэк при переключении (controlled и uncontrolled). */
  onCheckedChange?: (checked: boolean) => void;
  /**
   * Только визуал (для вложения в listbox option): `span` без роли checkbox.
   */
  presentation?: boolean;
  /** Пропы скрытого native input (form name/value). */
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
}
