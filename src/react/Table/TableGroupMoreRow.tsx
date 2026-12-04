import type { FC } from 'react';
import { tableClassNames as c } from '../../core';
import { GroupMoreButton } from '../GroupToggle';
import type { TableGroupMoreRowProps } from './model/types';

/**
 * Строка «Показать ещё в группе (N)» под строками группы (ADR-086, р. 9; NF-25):
 * `tr` с одной ячейкой на `colSpan` столбцов, внутри — `GroupMoreButton`.
 * `className` — на `tr`, остальное — на кнопку.
 */
export const TableGroupMoreRow: FC<TableGroupMoreRowProps> = ({
  colSpan,
  className,
  children,
  ...button
}) => (
  <tr className={[c.groupMoreRow, className].filter(Boolean).join(' ')}>
    <td colSpan={colSpan} className={c.groupMoreCell}>
      <GroupMoreButton {...button}>{children}</GroupMoreButton>
    </td>
  </tr>
);
