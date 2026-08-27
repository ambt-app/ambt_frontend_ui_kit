import type { InputHTMLAttributes, ReactNode } from 'react';

export interface SwitchProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'role' | 'checked' | 'defaultChecked' | 'onChange' | 'children' | 'className'
  > {
  /** Подпись справа от трека — чилдрены, как текст у native label. */
  children?: ReactNode;
  /** Controlled checked. */
  checked?: boolean;
  /** Uncontrolled начальное значение. */
  defaultChecked?: boolean;
  /** Колбэк при переключении (controlled и uncontrolled). */
  onCheckedChange?: (checked: boolean) => void;
  /** Класс корневого label; остальные атрибуты уходят на скрытый input. */
  className?: string;
}
