import type { InputHTMLAttributes } from 'react';
import type { InputType, InputVariant } from '../../../core';

export type { InputType, InputVariant };

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Подпись над полем. */
  label?: string;
  /** Текст ошибки; непустая строка включает error-состояние. */
  error?: string;
  /** Нативный type: text или password. По умолчанию `text`. */
  type?: InputType;
  /** Визуальный вариант: boxed (`default`) или линия снизу (`underline`). */
  variant?: InputVariant;
  /**
   * Controlled видимость пароля. Без пропа — uncontrolled (`useState(false)`).
   */
  passwordVisible?: boolean;
  /** Колбэк при переключении видимости пароля (controlled и uncontrolled). */
  onPasswordVisibilityChange?: (visible: boolean) => void;
}
