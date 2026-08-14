import type { FC, PropsWithChildren } from 'react';
import { tableClassNames } from '../../core';
import type { TableHeadProps } from './model/types';

export const TableHead: FC<PropsWithChildren<TableHeadProps>> = ({
  children,
  className,
  ...rest
}) => (
  <th {...rest} className={[tableClassNames.head, className].filter(Boolean).join(' ')}>
    {children}
  </th>
);
