import { tableClassNames } from './classNames';
import type {
  TableEmptyView,
  TableEmptyViewInput,
  TableRowView,
  TableRowViewInput,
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
