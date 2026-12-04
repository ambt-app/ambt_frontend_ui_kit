import { ArrowIcon } from '@ambt-app/icons/react';
import { forwardRef } from 'react';
import { cellButtonClassNames as c, resolveCellButtonView } from '../../core';
import { Spinner } from '../Spinner';
import type { CellButtonProps } from './model/types';

/**
 * Ячейка-триггер пикера (ADR-086, р. 5, 6 и 9; ADR-031 р. 2; NF-25). Логика — в
 * ядре (`core/CellButton`), здесь — разметка. Пикер — у потребителя, кнопка —
 * его якорь: Enter и Space открывают (нативная кнопка), Esc и возврат фокуса —
 * у пикера кита.
 */
export const CellButton = forwardRef<HTMLButtonElement, CellButtonProps>(
  ({ children, icon, haspopup, open = false, saving = false, className, ...rest }, ref) => {
    const view = resolveCellButtonView({ open, saving, className });
    const hasValue = children !== undefined && children !== null && children !== false;

    return (
      <button
        {...rest}
        ref={ref}
        type="button"
        className={view.className}
        aria-haspopup={haspopup}
        aria-expanded={open}
        aria-busy={saving || undefined}
      >
        {icon != null ? (
          <span className={c.icon} aria-hidden="true">
            {icon}
          </span>
        ) : null}
        {hasValue ? <span className={c.value}>{children}</span> : <span className={c.fill} />}
        {view.showSpinner ? <Spinner size={12} className={c.spinner} aria-hidden="true" /> : null}
        {view.showChevron ? (
          <ArrowIcon className={c.chevron} width={14} height={14} aria-hidden="true" />
        ) : null}
      </button>
    );
  },
);

CellButton.displayName = 'CellButton';
