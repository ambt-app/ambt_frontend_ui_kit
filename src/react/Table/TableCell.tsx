import type { FC, PropsWithChildren } from 'react';
import { tableClassNames } from '../../core';
import type { TableCellProps } from './model/types';

export const TableCell: FC<PropsWithChildren<TableCellProps>> = ({
  children,
  className,
  ...rest
}) => (
  <td {...rest} className={[tableClassNames.cell, className].filter(Boolean).join(' ')}>
    {children}
  </td>
);
