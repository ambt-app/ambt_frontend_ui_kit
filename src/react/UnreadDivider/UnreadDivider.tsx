import type { FC } from 'react';
import { resolveUnreadDividerView } from '../../core';
import type { UnreadDividerProps } from './model/types';

export const UnreadDivider: FC<UnreadDividerProps> = ({ label, className, children, ...rest }) => {
  const view = resolveUnreadDividerView({ className });

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: role приходит из ядра выражением — правило видит голый div, хотя у role="separator" имя допустимо
    <div aria-label={label} {...rest} className={view.className} role={view.role}>
      <span aria-hidden="true" className={view.lineClassName} />
      <span className={view.labelClassName}>{children ?? label}</span>
    </div>
  );
};
