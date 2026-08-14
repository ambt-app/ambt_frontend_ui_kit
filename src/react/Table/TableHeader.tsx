import type { FC, PropsWithChildren } from 'react';
import { tableClassNames } from '../../core';
import type { TableHeaderProps } from './model/types';

export const TableHeader: FC<PropsWithChildren<TableHeaderProps>> = ({
  children,
  className,
  ...rest
}) => (
  <thead {...rest} className={[tableClassNames.header, className].filter(Boolean).join(' ')}>
    {children}
  </thead>
);
