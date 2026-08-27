/** Всё, что нужно ядру для расчёта вида Switch, без типов конкретного фреймворка. */
export interface SwitchViewInput {
  checked?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SwitchView {
  rootClassName: string;
  inputClassName: string;
  trackClassName: string;
  thumbClassName: string;
  labelClassName: string;
  isChecked: boolean;
  isDisabled: boolean;
}
