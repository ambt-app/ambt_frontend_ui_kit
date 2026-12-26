import type { InputHTMLAttributes, Ref } from 'react';
import type { SearchFieldSize } from '../../../core/SearchField';

export type { SearchFieldSize };

export interface SearchFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'className'> {
  /** Узел `<input>` (React 19: `ref` — обычный проп). */
  ref?: Ref<HTMLInputElement>;
  /**
   * `md` — шапка панели поиска (36, на 375 — 44); `sm` — строка быстрого поиска (32, на 375 — 40).
   * По умолчанию `md`.
   */
  size?: SearchFieldSize;
  /**
   * Очистить: справа кнопка ✕, пока в поле есть текст. Поле управляемое: колбэк сбрасывает
   * `value`, фокус возвращается в поле сам. Без колбэка кнопки нет.
   */
  onClear?: () => void;
  /** `aria-label` кнопки очистки. По умолчанию `Clear`. */
  clearLabel?: string;
  /** Класс корня-рамки (на `<input>` классов потребителя нет). */
  className?: string;
}
