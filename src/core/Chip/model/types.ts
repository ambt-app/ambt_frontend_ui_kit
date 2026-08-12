/** Всё, что нужно ядру для расчёта вида Chip, без типов конкретного фреймворка. */
export interface ChipViewInput {
  /** Показывать кнопку закрытия. */
  dismissible?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface ChipView {
  rootClassName: string;
  labelClassName: string;
  dismissClassName: string;
  showDismiss: boolean;
  isDisabled: boolean;
}
