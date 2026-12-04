import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { tableClassNames as c, groupToggleClassNames } from '../../../core';
import { GroupMoreButton } from '../../GroupToggle';
import { Table } from '../Table';
import { TableBody } from '../TableBody';
import { TableCell } from '../TableCell';
import { TableGroupMoreRow } from '../TableGroupMoreRow';
import { TableGroupRow } from '../TableGroupRow';
import { TableRow } from '../TableRow';

describe('TableGroupRow', () => {
  it('строка с одной ячейкой на все столбцы и кнопкой свёртки', () => {
    const onExpandedChange = vi.fn();
    render(
      <Table>
        <TableBody>
          <TableGroupRow
            colSpan={5}
            expanded
            label="В работе"
            count="15"
            dot="progress"
            onExpandedChange={onExpandedChange}
            className="mine"
          />
          <TableRow>
            <TableCell>DEV-14</TableCell>
          </TableRow>
          <TableGroupRow colSpan={5} spaced expanded={false} label="Готово" count="11" />
        </TableBody>
      </Table>,
    );

    const rows = screen.getAllByRole('row');
    expect(rows[0]).toHaveClass(c.groupRow, 'mine');
    const cell = rows[0]?.querySelector('td');
    expect(cell).toHaveAttribute('colspan', '5');
    expect(cell).toHaveClass(c.groupCell);
    expect(cell).not.toHaveClass(c.groupCellSpaced);
    expect(rows[2]?.querySelector('td')).toHaveClass(c.groupCell, c.groupCellSpaced);

    const toggle = screen.getByRole('button', { name: 'В работе 15', expanded: true });
    expect(toggle).toHaveClass(groupToggleClassNames.table);
    expect(toggle.closest(`.${c.groupBar}`)).not.toBeNull();
    fireEvent.click(toggle);
    expect(onExpandedChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('button', { name: 'Готово 11', expanded: false })).toBeInTheDocument();
  });
});

describe('TableGroupMoreRow', () => {
  it('ячейка на все столбцы с кнопкой «ещё»', () => {
    const onClick = vi.fn();
    render(
      <Table>
        <TableBody>
          <TableGroupMoreRow colSpan={5} onClick={onClick} className="mine">
            Показать ещё в группе (14)
          </TableGroupMoreRow>
        </TableBody>
      </Table>,
    );

    const row = screen.getByRole('row');
    expect(row).toHaveClass(c.groupMoreRow, 'mine');
    expect(row.querySelector('td')).toHaveAttribute('colspan', '5');
    expect(row.querySelector('td')).toHaveClass(c.groupMoreCell);
    const button = screen.getByRole('button', { name: 'Показать ещё в группе (14)' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass(groupToggleClassNames.more);
    expect(button).not.toHaveClass(groupToggleClassNames.moreCard);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('под карточками — вариант 44', () => {
    render(<GroupMoreButton variant="card">Показать ещё в группе (3)</GroupMoreButton>);
    expect(screen.getByRole('button')).toHaveClass(
      groupToggleClassNames.more,
      groupToggleClassNames.moreCard,
    );
  });
});
