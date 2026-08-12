import type { HTMLAttributes } from 'react';
import type { SelectOption, SelectVariant } from '../../../core';

export type { SelectOption, SelectVariant };

export interface SelectProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Вариант: обычный, multi с чипами, search-combobox, multi-search (чипы ↔ search). */
  variant?: SelectVariant;
  /** Список опций. */
  options: SelectOption[];
  /** Controlled value (`string` или `string[]` для multi). */
  value?: string | string[];
  /** Uncontrolled начальное значение. */
  defaultValue?: string | string[];
  /** Колбэк при изменении выбора. */
  onChange?: (value: string | string[]) => void;
  /** Подпись над полем. */
  label?: string;
  /** Текст ошибки; непустая строка включает error-состояние. */
  error?: string;
  /** Placeholder пустого поля / search. */
  placeholder?: string;
  /**
   * Текст пустого listbox (локальный фильтр / пустой `options` от родителя).
   * По умолчанию: `No options`.
   */
  emptyText?: string;
  /** Disabled. */
  disabled?: boolean;
  /** Controlled open. */
  open?: boolean;
  /** Uncontrolled начальный open. */
  defaultOpen?: boolean;
  /** Колбэк при открытии/закрытии. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Controlled строка поиска (search / multi-search).
   * Вместе с `onSearchChange` — паттерн как у `value` / `onChange`.
   */
  searchValue?: string;
  /** Uncontrolled начальная строка поиска. */
  defaultSearchValue?: string;
  /**
   * Колбэк при изменении строки поиска (ввод и сброс при закрытии → `''`).
   * Debounce — на стороне потребителя.
   */
  onSearchChange?: (query: string) => void;
  /**
   * Локально фильтровать `options` по query.
   * По умолчанию: `true` в uncontrolled-поиске; `false`, если передан
   * `searchValue` и/или `onSearchChange` (async / server-side фильтрация).
   * Явное значение всегда побеждает.
   * Пока идёт загрузка, передайте пустой `options` — покажется `emptyText`.
   */
  filterOptions?: boolean;
}
