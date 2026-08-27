/** Всё, что нужно ядру для расчёта вида Radio, без типов конкретного фреймворка. */
export interface RadioViewInput {
  checked?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface RadioView {
  rootClassName: string;
  inputClassName: string;
  controlClassName: string;
  dotClassName: string;
  labelClassName: string;
  isChecked: boolean;
  isDisabled: boolean;
}
