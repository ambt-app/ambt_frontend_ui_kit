import { type FC, useEffect, useId, useRef } from 'react';
import { controlTooltip, tooltipClassNames } from '../../core';
import type { TooltipProps } from './model/types';

/**
 * Подсказка у значка (NF-18.40…18.42, ADR-079): наведение и фокус с клавиатуры
 * показывают, Escape прячет, на тач её нет. Не замена `title` (тот не открывается
 * с клавиатуры) и не место для действий: внутри только текст.
 */
export const Tooltip: FC<TooltipProps> = ({
  content,
  children,
  focusTarget,
  className,
  ...rest
}) => {
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const panel = panelRef.current;
    if (!root || !panel) {
      return;
    }
    return controlTooltip({ root, panel, focusTarget });
  }, [focusTarget]);

  return (
    <span
      {...rest}
      ref={rootRef}
      className={[tooltipClassNames.root, className].filter(Boolean).join(' ')}
    >
      {children}
      <span ref={panelRef} id={id} role="tooltip" hidden className={tooltipClassNames.panel}>
        {content}
      </span>
    </span>
  );
};
