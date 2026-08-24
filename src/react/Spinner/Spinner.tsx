import type { FC } from 'react';
import { resolveSpinnerView } from '../../core';
import type { SpinnerProps } from './model/types';

export const Spinner: FC<SpinnerProps> = ({
  size = 14,
  tone = 'default',
  label,
  className,
  ...rest
}) => {
  const view = resolveSpinnerView({ size, tone, label, className });

  return (
    <span {...rest} className={view.className} role={view.role}>
      <span className={view.labelClassName}>{view.label}</span>
    </span>
  );
};
