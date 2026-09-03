/** Всё, что нужно ядру для расчёта вида Chip, без типов конкретного фреймворка. */
export interface ChipViewInput {
  /** Показывать кнопку закрытия. */
  dismissible?: boolean;
  /** Точка состояния перед подписью — так чип участника нарисован в прототипе. */
  dot?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface ChipView {
  rootClassName: string;
  dotClassName: string;
  labelClassName: string;
  dismissClassName: string;
  showDot: boolean;
  showDismiss: boolean;
  isDisabled: boolean;
}
