import type { FC, PropsWithChildren } from 'react';
import { resolveKeyChipView } from '../../core';
import type { KeyChipProps } from './model/types';

export const KeyChip: FC<PropsWithChildren<KeyChipProps>> = ({
  variant = 'bordered',
  size = 12,
  className,
  children,
  ...rest
}) => {
  const view = resolveKeyChipView({ variant, size, className });

  return (
    <span {...rest} className={view.className}>
      {children}
    </span>
  );
};
