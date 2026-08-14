import type { FC, PropsWithChildren } from 'react';
import { resolveTableRowView } from '../../core';
import type { TableRowProps } from './model/types';

export const TableRow: FC<PropsWithChildren<TableRowProps>> = ({
  interactive = false,
  children,
  className,
  ...rest
}) => {
  const view = resolveTableRowView({ interactive, className });

  return (
    <tr {...rest} className={view.className}>
      {children}
    </tr>
  );
};
