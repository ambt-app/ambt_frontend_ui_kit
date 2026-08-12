export interface CheckboxProps {
  /** Подпись справа от коробки. */
  label?: string;
  /** Controlled checked; без пропа — uncontrolled через `v-model`. */
  checked?: boolean;
  /** Отключает переключение. */
  disabled?: boolean;
  /** `id` корневой кнопки. */
  id?: string;
  /** `name` скрытого native input для форм. */
  name?: string;
  /** `value` скрытого native input для форм. */
  value?: string;
  /**
   * Только визуал (для вложения в listbox option): `span` без роли checkbox.
   */
  presentation?: boolean;
}
