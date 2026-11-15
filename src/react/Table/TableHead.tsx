import { ArrowDownIcon, ArrowUpIcon } from '@ambt-app/icons/react';
import type { FC, PropsWithChildren } from 'react';
import { nextTableSortDirection, resolveTableHeadView } from '../../core';
import type { TableHeadProps } from './model/types';

/**
 * Заголовок столбца. С `sortable` — кнопка сортировки внутри `th` (K-51,
 * ADR-075 р. 10): `aria-sort` на ячейке, направление — в доступном имени
 * кнопки, стрелка ↑ / ↓. Порядок держит потребитель: `onSort` получает
 * следующий порядок по циклу «по умолчанию → обратный → снять».
 */
export const TableHead: FC<PropsWithChildren<TableHeadProps>> = ({
  children,
  className,
  sortable,
  sortDirection,
  defaultSortDirection = 'asc',
  ascendingLabel,
  descendingLabel,
  onSort,
  ...rest
}) => {
  const view = resolveTableHeadView({
    sortable,
    sortDirection,
    defaultSortDirection,
    ascendingLabel,
    descendingLabel,
    className,
  });

  if (!view.sortable) {
    return (
      <th {...rest} className={view.className}>
        {children}
      </th>
    );
  }

  const Icon = view.iconDirection === 'asc' ? ArrowUpIcon : ArrowDownIcon;

  return (
    <th {...rest} className={view.className} aria-sort={view.ariaSort}>
      <button
        type="button"
        className={view.buttonClassName}
        onClick={() => onSort?.(nextTableSortDirection(sortDirection, defaultSortDirection))}
      >
        <span className={view.labelClassName}>{children}</span>
        {view.hint ? <span className={view.hintClassName}>, {view.hint}</span> : null}
        <Icon className={view.iconClassName} aria-hidden="true" focusable="false" />
      </button>
    </th>
  );
};
