import type { HTMLAttributes, ReactNode } from 'react';

export interface TableProps extends HTMLAttributes<HTMLDivElement> {}

export interface TableHeaderProps extends HTMLAttributes<HTMLTableSectionElement> {}

export interface TableBodyProps extends HTMLAttributes<HTMLTableSectionElement> {}

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  /** Курсор pointer — клик по строке остаётся на потребителе. */
  interactive?: boolean;
}

export interface TableHeadProps extends HTMLAttributes<HTMLTableCellElement> {}

export interface TableCellProps extends HTMLAttributes<HTMLTableCellElement> {}

export interface TableEmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * Иконка empty-панели. По умолчанию — `DocumentIcon` (Figma Table Empty).
   * `null` / `false` скрывают иконку; иначе — кастомный узел.
   */
  icon?: ReactNode;
  /** Заголовок empty-панели. Без значения — дефолт ядра «No data». */
  title?: string;
  /** Подпись empty-панели. Без значения — дефолт ядра. */
  description?: string;
}
