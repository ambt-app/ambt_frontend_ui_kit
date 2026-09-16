import type { InputType, InputVariant } from '../../../core';

export type { InputType, InputVariant };

export interface InputProps {
  /** Подпись над полем. */
  label?: string;
  /** Текст ошибки; непустая строка включает error-состояние. */
  error?: string;
  /**
   * Подсказка под полем, 12px --sub: правило ввода или следствие («Ключ станет
   * префиксом задач: PLAT-1, PLAT-2…»). Описывает поле через `aria-describedby`
   * вместе с ошибкой и описанием потребителя; при ошибке остаётся и стоит под ней.
   * Слот `#hint` перекрывает проп. Имя как в React-адаптере.
   */
  hint?: string;
  /** Нативный type: text или password. По умолчанию `text`. */
  type?: InputType;
  /** Визуальный вариант: boxed (`default`) или линия снизу (`underline`). */
  variant?: InputVariant;
  /**
   * Поле кода — ключ доски: значение моноширинным капсом, рамка поля 120px
   * (подпись, ошибка и подсказка — во всю строку). Капс только виден: регистр
   * значения переводит потребитель при вводе. Контролу ставятся умолчания набора
   * кода — `spellcheck` выключен, экранная клавиатура в заглавных; свои значения
   * этих атрибутов потребитель передаёт как обычно.
   */
  code?: boolean;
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
