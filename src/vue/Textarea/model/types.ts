export interface TextareaProps {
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
  /** Значение поля (`v-model`). */
  modelValue?: string;
  placeholder?: string;
  disabled?: boolean;
  rows?: number;
  id?: string;
}
