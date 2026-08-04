/** Всё, что нужно ядру для расчёта вида карточки, без типов конкретного фреймворка. */
export interface CardViewInput {
  hasTitle?: boolean;
  hasContent?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface CardView {
  className: string;
  showTitle: boolean;
  showContent: boolean;
}
