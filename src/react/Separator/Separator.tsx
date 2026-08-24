import type { FC } from 'react';
import { resolveSeparatorView } from '../../core/Separator';
import type { SeparatorProps } from './model/types';

export const Separator: FC<SeparatorProps> = ({ className, ...rest }) => {
  const view = resolveSeparatorView({ className });

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: role приходит из ядра выражением — правило видит голый div, хотя у role="separator" ориентация допустима
    <div
      {...rest}
      className={view.className}
      role={view.role}
      aria-orientation={view.ariaOrientation}
    >
      <span className={view.lineClassName} />
    </div>
  );
};
