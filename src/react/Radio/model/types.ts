import type { InputHTMLAttributes, ReactNode } from 'react';

export interface RadioProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'checked' | 'defaultChecked' | 'onChange' | 'children' | 'className'
  > {
  /** Подпись справа от кольца — чилдрены, как текст у native label. */
  children?: ReactNode;
  /** Controlled checked. */
  checked?: boolean;
  /** Uncontrolled начальное значение. */
  defaultChecked?: boolean;
  /** Колбэк при выборе (controlled и uncontrolled); радио назад не выключается. */
  onCheckedChange?: (checked: boolean) => void;
  /** Класс корневого label; остальные атрибуты уходят на скрытый input. */
  className?: string;
}
