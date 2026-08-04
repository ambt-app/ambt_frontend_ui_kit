import type { InputType } from '../../../core';

export type { InputType };

export interface InputProps {
  /** Подпись над полем. */
  label?: string;
  /** Текст ошибки; непустая строка включает error-состояние. */
  error?: string;
  /** Нативный type: text или password. По умолчанию `text`. */
  type?: InputType;
  disabled?: boolean;
  id?: string;
  name?: string;
  placeholder?: string;
  autocomplete?: string;
  /**
   * Controlled видимость пароля (`v-model:passwordVisible`).
   * Без пропа — uncontrolled.
   */
  passwordVisible?: boolean;
}
