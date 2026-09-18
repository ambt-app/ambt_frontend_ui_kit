/** Всё, что нужно ядру для расчёта вида группы, без типов конкретного фреймворка. */
export interface ButtonGroupViewInput {
  /**
   * Группа держит применённое состояние вместо кнопок внутри: подложка общая,
   * и рисовать её каждой кнопке значило бы красить плашку по частям.
   */
  active?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface ButtonGroupView {
  className: string;
  /** В разметку уходит как `data-active`; `undefined` атрибута не рисует. */
  dataActive: 'true' | undefined;
}
