import type { ButtonHTMLAttributes, FC } from 'react';
import { resolveGroupMoreClassName } from '../../core';
import type { GroupToggleVariant } from './model/types';

export interface GroupMoreButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** `table` — в `TableGroupMoreRow` (32), `card` — под карточками узкого экрана (44). */
  variant?: GroupToggleVariant;
}

/**
 * «Показать ещё в группе (N)» (ADR-086, р. 9 и 10; NF-25): текст — `children`,
 * подгрузку ведёт потребитель. В таблице кнопку несёт `TableGroupMoreRow`.
 */
export const GroupMoreButton: FC<GroupMoreButtonProps> = ({
  variant = 'table',
  className,
  children,
  ...rest
}) => (
  <button {...rest} type="button" className={resolveGroupMoreClassName(variant, className)}>
    {children}
  </button>
);
