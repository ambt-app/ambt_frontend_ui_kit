/** Всё, что нужно ядру для расчёта вида Chip, без типов конкретного фреймворка. */
export interface ChipViewInput {
  /** Показывать кнопку закрытия. */
  dismissible?: boolean;
  /** Точка состояния перед подписью — так чип участника нарисован в прототипе. */
  dot?: boolean;
  disabled?: boolean;
  /** Ушедший человек: пунктир и серый цвет, чип остаётся читаемым (кадр CH-3.8.3). */
  gone?: boolean;
  /** Гасится только кнопка закрытия, сам чип остаётся как есть. */
  dismissDisabled?: boolean;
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
  /** Чип погашен целиком (`disabled`). */
  isDisabled: boolean;
  /** Кнопка закрытия погашена: чип целиком (`disabled`) или только она (`dismissDisabled`). */
  isDismissDisabled: boolean;
}
