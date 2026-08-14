import type { FC, PropsWithChildren } from 'react';
import { tableClassNames } from '../../core';
import type { TableBodyProps } from './model/types';

export const TableBody: FC<PropsWithChildren<TableBodyProps>> = ({
  children,
  className,
  ...rest
}) => (
  <tbody {...rest} className={[tableClassNames.body, className].filter(Boolean).join(' ')}>
    {children}
  </tbody>
);
