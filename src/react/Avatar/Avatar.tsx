import type { FC, PropsWithChildren } from 'react';
import { resolveAvatarView } from '../../core';
import type { AvatarProps } from './model/types';

export const Avatar: FC<PropsWithChildren<AvatarProps>> = ({
  size = 24,
  tone = 'secondary',
  className,
  children,
  ...rest
}) => {
  const view = resolveAvatarView({ size, tone, className });

  return (
    <span {...rest} className={view.className}>
      {children}
    </span>
  );
};
