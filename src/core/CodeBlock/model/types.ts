import type { CopyState } from '../../shared';

/** Всё, что нужно ядру для расчёта вида блока кода с копированием. */
export interface CodeBlockViewInput {
  state: CopyState;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface CodeBlockView {
  rootClassName: string;
  headerClassName: string;
  captionClassName: string;
  buttonClassName: string;
  codeClassName: string;
  statusClassName: string;
}
