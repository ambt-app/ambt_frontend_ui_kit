/** Размеры повторяют Figma Spinner → Size (12 / 14 px). */
export type SpinnerSize = 12 | 14;

/** Тон: `on-color` — для подложек бренда и ошибки, где обычный серый не читается. */
export type SpinnerTone = 'default' | 'on-color';

/** Всё, что нужно ядру для расчёта вида спиннера, без типов конкретного фреймворка. */
export interface SpinnerViewInput {
  size?: SpinnerSize;
  tone?: SpinnerTone;
  label?: string;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SpinnerView {
  className: string;
  labelClassName: string;
  role: 'status';
  /** Рисуется визуально скрытым текстом: `aria-label` на live-region не годится. */
  label: string;
}
