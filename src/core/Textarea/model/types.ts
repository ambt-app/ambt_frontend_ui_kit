/** Всё, что нужно ядру для расчёта вида textarea, без типов конкретного фреймворка. */
export interface TextareaViewInput {
  disabled?: boolean;
  hasError?: boolean;
  /** Под полем есть подсказка (`hint`). */
  hasHint?: boolean;
  /** Поле растёт по тексту — поле комментария и его правка (NF-07). */
  autoGrow?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface TextareaView {
  rootClassName: string;
  labelClassName: string;
  fieldClassName: string;
  controlClassName: string;
  errorClassName: string;
  hintClassName: string;
  /** Рисовать подсказку под полем — ниже ошибки, если та есть. */
  showHint: boolean;
  isDisabled: boolean;
}
