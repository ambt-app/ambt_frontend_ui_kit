import { tableClassNames } from './classNames';
import type {
  TableEmptyView,
  TableEmptyViewInput,
  TableHeadView,
  TableHeadViewInput,
  TableRowView,
  TableRowViewInput,
  TableSortDirection,
  TableView,
  TableViewInput,
} from './model/types';

/** Дефолтный заголовок empty-состояния (кит без i18n, как `emptyText` у Select). */
const TABLE_EMPTY_TITLE = 'No data';

/** Дефолтная подпись empty-состояния. */
const TABLE_EMPTY_DESCRIPTION = 'Data will appear here when records are added';

export const resolveTableView = ({ className }: TableViewInput): TableView => ({
  className: [tableClassNames.root, className].filter(Boolean).join(' '),
  scrollClassName: tableClassNames.scroll,
  tableClassName: tableClassNames.table,
});

export const resolveTableRowView = ({
  interactive = false,
  className,
}: TableRowViewInput): TableRowView => ({
  className: [tableClassNames.row, interactive ? tableClassNames.rowInteractive : null, className]
    .filter(Boolean)
    .join(' '),
});

export const resolveTableEmptyView = ({
  hasIcon = false,
  title,
  description,
  className,
}: TableEmptyViewInput): TableEmptyView => ({
  className: [tableClassNames.empty, className].filter(Boolean).join(' '),
  iconClassName: tableClassNames.emptyIcon,
  titleClassName: tableClassNames.emptyTitle,
  descriptionClassName: tableClassNames.emptyDescription,
  showIcon: hasIcon,
  title: title ?? TABLE_EMPTY_TITLE,
  description: description ?? TABLE_EMPTY_DESCRIPTION,
});

/** Дефолтные хвосты доступного имени активного столбца (кит без i18n, как `TABLE_EMPTY_TITLE`). */
const TABLE_SORT_ASCENDING_LABEL = 'sorted ascending';
const TABLE_SORT_DESCENDING_LABEL = 'sorted descending';

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

const opposite = (direction: TableSortDirection): TableSortDirection =>
  direction === 'asc' ? 'desc' : 'asc';

/**
 * Следующий порядок по щелчку на заголовке (ADR-075, р. 10): неактивный столбец
 * получает порядок поля по умолчанию, активный — обратный, а щелчок по обратному
 * снимает сортировку (`null`: список возвращается к порядку по умолчанию).
 */
export const nextTableSortDirection = (
  current: TableSortDirection | null | undefined,
  defaultDirection: TableSortDirection = 'asc',
): TableSortDirection | null => {
  if (!current) return defaultDirection;
  return current === defaultDirection ? opposite(defaultDirection) : null;
};

export const resolveTableHeadView = ({
  sortable = false,
  sortDirection = null,
  defaultSortDirection = 'asc',
  ascendingLabel,
  descendingLabel,
  className,
}: TableHeadViewInput): TableHeadView => {
  const active = sortable && sortDirection !== null;

  return {
    className: [tableClassNames.head, className].filter(Boolean).join(' '),
    sortable,
    ariaSort: sortable ? (sortDirection ? ARIA_SORT[sortDirection] : 'none') : undefined,
    buttonClassName: [tableClassNames.sort, active ? tableClassNames.sortActive : null]
      .filter(Boolean)
      .join(' '),
    labelClassName: tableClassNames.sortLabel,
    iconClassName: tableClassNames.sortIcon,
    hintClassName: tableClassNames.sortHint,
    iconDirection: sortDirection ?? defaultSortDirection,
    hint: active
      ? sortDirection === 'asc'
        ? (ascendingLabel ?? TABLE_SORT_ASCENDING_LABEL)
        : (descendingLabel ?? TABLE_SORT_DESCENDING_LABEL)
      : null,
  };
};
