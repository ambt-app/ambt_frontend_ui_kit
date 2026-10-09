import type { ReactNode, Ref, TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Подпись над полем. */
  label?: string;
  /** Текст ошибки; непустая строка включает error-состояние. */
  error?: string;
  /**
   * Подсказка под полем, 12px --sub: правило ввода или следствие («Ключ станет
   * префиксом задач: PLAT-1, PLAT-2…»). Описывает поле через `aria-describedby`
   * вместе с ошибкой и описанием потребителя; при ошибке остаётся и стоит под ней.
   */
  hint?: ReactNode;
  /**
   * Ссылка на сам `<textarea>` (React 19 — проп, а не `forwardRef`): поле нужно
   * подсказке упоминаний как якорь (`MentionSuggest anchor`) и потребителю —
   * поставить фокус и каретку.
   */
  ref?: Ref<HTMLTextAreaElement>;
}
