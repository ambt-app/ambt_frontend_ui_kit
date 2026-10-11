import type { CopyState } from '../../shared';

/** Всё, что нужно ядру для расчёта вида поля с копированием. */
export interface CopyFieldViewInput {
  state: CopyState;
  /** Строка над полем при недоступном буфере задана потребителем. */
  hasClipboardErrorText?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface CopyFieldView {
  rootClassName: string;
  labelClassName: string;
  noticeClassName: string;
  rowClassName: string;
  valueClassName: string;
  buttonClassName: string;
  statusClassName: string;
  /** Строка «Буфер обмена недоступен…» над полем — только после отказа и с текстом. */
  showNotice: boolean;
}
