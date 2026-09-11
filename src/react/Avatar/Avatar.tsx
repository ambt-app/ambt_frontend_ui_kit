import type { FC, PropsWithChildren } from 'react';
import { resolveAvatarView } from '../../core';
import type { AvatarProps } from './model/types';

export const Avatar: FC<PropsWithChildren<AvatarProps>> = ({
  size = 24,
  tone = 'primary',
  initialsSize = 'default',
  className,
  children,
  ...rest
}) => {
  const view = resolveAvatarView({ size, tone, initialsSize, className });

  return (
    <span {...rest} className={view.className}>
      {children}
    </span>
  );
};
