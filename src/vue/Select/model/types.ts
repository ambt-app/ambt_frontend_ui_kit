import type { SelectOption, SelectVariant } from '../../../core';

export type { SelectOption, SelectVariant };

export interface SelectProps {
  /** Вариант: обычный, multi с чипами, search-combobox, multi-search (чипы ↔ search). */
  variant?: SelectVariant;
  /** Список опций. */
  options: SelectOption[];
  /** Controlled value (`string` или `string[]` для multi). Без пропа — uncontrolled через v-model. */
  modelValue?: string | string[];
  /** Uncontrolled начальное значение (как `defaultValue` в React). */
  defaultValue?: string | string[];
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
  /**
   * Controlled строка поиска (search / multi-search).
   * Без пропа — uncontrolled; обновления через `update:searchValue`.
   */
  searchValue?: string;
  /** Uncontrolled начальная строка поиска. */
  defaultSearchValue?: string;
  /**
   * Локально фильтровать `options` по query.
   * По умолчанию: `true` в uncontrolled-поиске; `false`, если передан
   * `searchValue` (controlled) и/или слушатель `update:searchValue` —
   * async / server-side. Явное значение всегда побеждает.
   * Пока идёт загрузка, передайте пустой `options` — покажется `emptyText`.
   */
  filterOptions?: boolean;
  /** `id` триггера / search input. */
  id?: string;
}
