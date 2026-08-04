import type { InputHTMLAttributes } from 'react';
import type { InputType } from '../../../core';

export type { InputType };

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Подпись над полем. */
  label?: string;
  /** Текст ошибки; непустая строка включает error-состояние. */
  error?: string;
  /** Нативный type: text или password. По умолчанию `text`. */
  type?: InputType;
  /**
   * Controlled видимость пароля. Без пропа — uncontrolled (`useState(false)`).
   */
  passwordVisible?: boolean;
  /** Колбэк при переключении видимости пароля (controlled и uncontrolled). */
  onPasswordVisibilityChange?: (visible: boolean) => void;
}
