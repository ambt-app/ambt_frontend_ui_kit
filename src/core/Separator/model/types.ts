/** Всё, что нужно ядру для расчёта вида разделителя, без типов конкретного фреймворка. */
export interface SeparatorViewInput {
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SeparatorView {
  className: string;
  lineClassName: string;
  /** Роль и ориентацию задаёт ядро: разметка у разделителя одна на оба адаптера. */
  role: 'separator';
  ariaOrientation: 'horizontal';
}
