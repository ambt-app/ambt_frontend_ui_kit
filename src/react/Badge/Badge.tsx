import type { FC, PropsWithChildren } from 'react';
import { resolveBadgeView } from '../../core';
import type { BadgeProps } from './model/types';

export const Badge: FC<PropsWithChildren<BadgeProps>> = ({
  status = 'brand',
  className,
  children,
  ...rest
}) => {
  const view = resolveBadgeView({ status, className });

  return (
    <span {...rest} className={view.className}>
      {children}
    </span>
  );
};
