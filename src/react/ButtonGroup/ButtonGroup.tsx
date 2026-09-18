import type { FC } from 'react';
import { resolveButtonGroupView } from '../../core';
import type { ButtonGroupProps } from './model/types';

/**
 * Несколько кнопок одной плашкой. Роли у контейнера нет намеренно: кнопки
 * внутри остаются самостоятельными, и группа для вспомогательных технологий —
 * только вёрстка.
 */
export const ButtonGroup: FC<ButtonGroupProps> = ({ active, className, children, ...rest }) => {
  const view = resolveButtonGroupView({ active, className });

  return (
    <div {...rest} className={view.className} data-active={view.dataActive}>
      {children}
    </div>
  );
};
