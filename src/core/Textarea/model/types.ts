/** Всё, что нужно ядру для расчёта вида textarea, без типов конкретного фреймворка. */
export interface TextareaViewInput {
  disabled?: boolean;
  hasError?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface TextareaView {
  rootClassName: string;
  labelClassName: string;
  fieldClassName: string;
  controlClassName: string;
  errorClassName: string;
  isDisabled: boolean;
}
