/** Всё, что нужно ядру для расчёта вида корня Table, без типов конкретного фреймворка. */
export interface TableViewInput {
  className?: string;
}

/** Готовая модель для рендера корня: обёртка, скролл и нативный `<table>`. */
export interface TableView {
  className: string;
  scrollClassName: string;
  tableClassName: string;
}

/** Всё, что нужно ядру для расчёта вида строки. */
export interface TableRowViewInput {
  /** Курсор pointer — клик по строке остаётся на потребителе. */
  interactive?: boolean;
  className?: string;
}

/** Готовая модель для рендера строки. */
export interface TableRowView {
  className: string;
}

/** Всё, что нужно ядру для расчёта вида empty-панели. */
export interface TableEmptyViewInput {
  hasIcon?: boolean;
  title?: string;
  description?: string;
  className?: string;
}

/** Готовая модель для рендера empty-панели. */
export interface TableEmptyView {
  className: string;
  iconClassName: string;
  titleClassName: string;
  descriptionClassName: string;
  showIcon: boolean;
  title: string;
  description: string;
}
