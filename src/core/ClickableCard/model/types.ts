/** Всё, что нужно ядру для расчёта вида плитки, без типов конкретного фреймворка. */
export interface ClickableCardViewInput {
  hasIcon?: boolean;
  hasLabel?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface ClickableCardView {
  className: string;
  showIcon: boolean;
  showLabel: boolean;
}
