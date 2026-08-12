/** Всё, что нужно ядру для расчёта вида Checkbox, без типов конкретного фреймворка. */
export interface CheckboxViewInput {
  checked?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface CheckboxView {
  rootClassName: string;
  controlClassName: string;
  iconClassName: string;
  labelClassName: string;
  isChecked: boolean;
  isDisabled: boolean;
}
