import type { FC } from 'react';
import { tableClassNames as c } from '../../core';
import { GroupToggle } from '../GroupToggle';
import type { TableGroupRowProps } from './model/types';

/**
 * Строка-шапка группы (ADR-086, р. 9; ADR-031 р. 2; NF-25): `tr` с одной ячейкой
 * на `colSpan` столбцов, внутри — полоса 40 на --s2 и `GroupToggle`. `spaced` —
 * зазор 12 над шапкой у не первой группы. Строки группы и «Показать ещё в
 * группе (N)» (`Button variant="link"`) — у потребителя.
 */
export const TableGroupRow: FC<TableGroupRowProps> = ({
  colSpan,
  spaced = false,
  className,
  ...toggle
}) => (
  <tr className={[c.groupRow, className].filter(Boolean).join(' ')}>
    <td colSpan={colSpan} className={spaced ? `${c.groupCell} ${c.groupCellSpaced}` : c.groupCell}>
      <div className={c.groupBar}>
        <GroupToggle {...toggle} variant="table" />
      </div>
    </td>
  </tr>
);
