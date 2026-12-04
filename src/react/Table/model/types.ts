import type { HTMLAttributes, ReactNode } from 'react';
import type { TableSortDirection } from '../../../core';
import type { GroupMoreButtonProps } from '../../GroupToggle/GroupMoreButton';
import type { GroupToggleProps } from '../../GroupToggle/model/types';

export type { TableSortDirection };

export interface TableProps extends HTMLAttributes<HTMLDivElement> {}

export interface TableHeaderProps extends HTMLAttributes<HTMLTableSectionElement> {}

export interface TableBodyProps extends HTMLAttributes<HTMLTableSectionElement> {}

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  /** Курсор pointer — клик по строке остаётся на потребителе. */
  interactive?: boolean;
}

export interface TableHeadProps extends HTMLAttributes<HTMLTableCellElement> {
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
  /**
   * Щелчок, Enter или Space по заголовку. Аргумент — следующий порядок по циклу
   * ADR-075 р. 10: неактивный → `defaultSortDirection`, он → обратный, обратный →
   * `null` (снять сортировку).
   */
  onSort?: (direction: TableSortDirection | null) => void;
  /** Хвост доступного имени активного столбца по возрастанию. По умолчанию «sorted ascending». */
  ascendingLabel?: string;
  /** Хвост доступного имени активного столбца по убыванию. По умолчанию «sorted descending». */
  descendingLabel?: string;
}

export interface TableCellProps extends HTMLAttributes<HTMLTableCellElement> {}

export interface TableEmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * Иконка empty-панели. По умолчанию — `DocumentIcon` (макет Table Empty).
   * `null` / `false` скрывают иконку; иначе — кастомный узел.
   */
  icon?: ReactNode;
  /** Заголовок empty-панели. Без значения — дефолт ядра «No data». */
  title?: string;
  /** Подпись empty-панели. Без значения — дефолт ядра. */
  description?: string;
}

/**
 * Строка-шапка группы (ADR-086, р. 9; NF-25). Пропсы кнопки свёртки — как у
 * `GroupToggle` (кроме `variant` и `className`); `className` — на `tr`.
 */
export interface TableGroupRowProps extends Omit<GroupToggleProps, 'variant' | 'className'> {
  /** Сколько столбцов занимает ячейка шапки — все столбцы таблицы. */
  colSpan: number;
  /** Не первая группа: зазор 12 над шапкой. */
  spaced?: boolean;
  className?: string;
}

/** Строка «Показать ещё в группе (N)» (ADR-086, р. 9; NF-25). */
export interface TableGroupMoreRowProps
  extends Omit<GroupMoreButtonProps, 'variant' | 'className'> {
  /** Сколько столбцов занимает ячейка — все столбцы таблицы. */
  colSpan: number;
  className?: string;
}
