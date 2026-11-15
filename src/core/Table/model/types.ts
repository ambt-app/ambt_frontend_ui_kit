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

/** Направление сортировки столбца (ADR-075, р. 10): ↑ — по возрастанию, ↓ — по убыванию. */
export type TableSortDirection = 'asc' | 'desc';

/** Значение `aria-sort` у сортируемого `columnheader`. */
export type TableAriaSort = 'ascending' | 'descending' | 'none';

/** Всё, что нужно ядру для расчёта вида заголовка столбца (K-51). */
export interface TableHeadViewInput {
  /** Заголовок — кнопка сортировки внутри `th`; без флага — просто текст без `aria-sort`. */
  sortable?: boolean;
  /** Текущий порядок по этому столбцу; `null` / не задан — столбец не активен. */
  sortDirection?: TableSortDirection | null;
  /** Порядок поля по умолчанию: его стрелку показывает наведение и его даёт первый клик. */
  defaultSortDirection?: TableSortDirection;
  /** Хвост доступного имени активного столбца «по возрастанию». */
  ascendingLabel?: string;
  /** Хвост доступного имени активного столбца «по убыванию». */
  descendingLabel?: string;
  className?: string;
}

/** Готовая модель для рендера заголовка столбца. */
export interface TableHeadView {
  className: string;
  sortable: boolean;
  /** `undefined` у несортируемого: `aria-sort` на нём не ставится вовсе. */
  ariaSort: TableAriaSort | undefined;
  buttonClassName: string;
  labelClassName: string;
  iconClassName: string;
  hintClassName: string;
  /** Какую стрелку рисовать: текущий порядок, а у неактивного — порядок по умолчанию. */
  iconDirection: TableSortDirection;
  /** Хвост доступного имени («, sorted ascending»); `null` — столбец не активен. */
  hint: string | null;
}
