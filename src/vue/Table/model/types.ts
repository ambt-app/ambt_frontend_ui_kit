import type { TableSortDirection } from '../../../core';

export type { TableSortDirection };

export interface TableRowProps {
  /** Курсор pointer — клик по строке остаётся на потребителе. */
  interactive?: boolean;
}

export interface TableEmptyProps {
  /** Заголовок empty. Слот `#title` перекрывает prop. */
  title?: string;
  /** Подпись empty. Слот `#description` перекрывает prop. */
  description?: string;
}

export interface TableHeadProps {
  /**
   * Заголовок — кнопка сортировки (K-51): `aria-sort` на ячейке, стрелка ↑ / ↓.
   * Без флага — просто текст без кнопки и без `aria-sort` (несортируемый столбец,
   * «Архив»).
   */
  sortable?: boolean;
  /** Текущий порядок по столбцу; `null` / не задан — столбец не активен (`aria-sort="none"`). */
  sortDirection?: TableSortDirection | null;
  /**
   * Порядок поля по умолчанию: его стрелку показывает наведение на неактивный
   * столбец и его даёт первый щелчок. По умолчанию `asc`.
   */
  defaultSortDirection?: TableSortDirection;
  /** Хвост доступного имени активного столбца по возрастанию. По умолчанию «sorted ascending». */
  ascendingLabel?: string;
  /** Хвост доступного имени активного столбца по убыванию. По умолчанию «sorted descending». */
  descendingLabel?: string;
}

export interface TableHeadEmits {
  /**
   * Щелчок, Enter или Space по заголовку. Аргумент — следующий порядок по циклу
   * ADR-075 р. 10: неактивный → `defaultSortDirection`, он → обратный, обратный →
   * `null` (снять сортировку).
   */
  sort: [direction: TableSortDirection | null];
}
