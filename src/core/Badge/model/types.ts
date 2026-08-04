export type BadgeStatus = 'brand' | 'success' | 'error' | 'warning' | 'info' | 'neutral';

/** Всё, что нужно ядру для расчёта вида бейджа, без типов конкретного фреймворка. */
export interface BadgeViewInput {
  status?: BadgeStatus;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface BadgeView {
  className: string;
}
