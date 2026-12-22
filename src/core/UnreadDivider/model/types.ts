/** Всё, что нужно ядру для расчёта вида разделителя «Новые сообщения», без типов фреймворка. */
export interface UnreadDividerViewInput {
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface UnreadDividerView {
  className: string;
  lineClassName: string;
  labelClassName: string;
  /** Роль задаёт ядро: разметка у разделителя одна на оба адаптера. */
  role: 'separator';
}
