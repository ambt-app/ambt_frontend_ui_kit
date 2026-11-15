import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { tableClassNames } from '../../../core';
import { Table } from '../Table';
import { TableBody } from '../TableBody';
import { TableCell } from '../TableCell';
import { TableEmpty } from '../TableEmpty';
import { TableHead } from '../TableHead';
import { TableHeader } from '../TableHeader';
import { TableRow } from '../TableRow';

describe('Table', () => {
  it('exposes table / row / columnheader / cell roles', () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Alice</TableCell>
            <TableCell>Admin</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(2);
    expect(screen.getAllByRole('columnheader').map((el) => el.textContent)).toEqual([
      'Name',
      'Role',
    ]);
    expect(screen.getAllByRole('cell').map((el) => el.textContent)).toEqual(['Alice', 'Admin']);
  });

  it('renders default empty title, description and DocumentIcon outside the table', () => {
    const { container } = render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableEmpty />
      </Table>,
    );

    expect(screen.getByText('No data')).toBeInTheDocument();
    expect(screen.getByText('Data will appear here when records are added')).toBeInTheDocument();
    expect(container.querySelector(`.${tableClassNames.emptyIcon} svg`)).not.toBeNull();

    const table = screen.getByRole('table');
    expect(within(table).queryByText('No data')).toBeNull();
    expect(container.querySelector(`.${tableClassNames.empty}`)?.parentElement).toHaveClass(
      tableClassNames.root,
    );
  });

  it('hides the empty icon when icon is null', () => {
    const { container } = render(
      <Table>
        <TableEmpty icon={null} />
      </Table>,
    );

    expect(container.querySelector(`.${tableClassNames.emptyIcon}`)).toBeNull();
  });

  it('renders a custom empty icon when provided', () => {
    render(
      <Table>
        <TableEmpty icon={<span data-testid="custom-empty-icon">custom</span>} />
      </Table>,
    );

    expect(screen.getByTestId('custom-empty-icon')).toHaveTextContent('custom');
  });

  it('renders custom cell content such as a button', () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>
              <button type="button">Revoke</button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    expect(screen.getByRole('button', { name: 'Revoke' })).toBeInTheDocument();
    expect(screen.getByRole('cell')).toContainElement(
      screen.getByRole('button', { name: 'Revoke' }),
    );
  });

  it('merges consumer className onto the root and parts', () => {
    const { container } = render(
      <Table className="org-table">
        <TableHeader className="org-header">
          <TableRow className="org-row" interactive>
            <TableHead className="org-head">Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="org-body">
          <TableRow>
            <TableCell className="org-cell">Alice</TableCell>
          </TableRow>
        </TableBody>
        <TableEmpty className="org-empty" title="Empty" description="Nothing here" />
      </Table>,
    );

    expect(container.firstElementChild).toHaveClass(tableClassNames.root, 'org-table');
    expect(container.querySelector('thead')).toHaveClass(tableClassNames.header, 'org-header');
    expect(container.querySelector('tbody')).toHaveClass(tableClassNames.body, 'org-body');
    expect(container.querySelectorAll('tr')[0]).toHaveClass(
      tableClassNames.row,
      tableClassNames.rowInteractive,
      'org-row',
    );
    expect(screen.getByRole('columnheader')).toHaveClass(tableClassNames.head, 'org-head');
    expect(screen.getByRole('cell')).toHaveClass(tableClassNames.cell, 'org-cell');
    expect(container.querySelector(`.${tableClassNames.empty}`)).toHaveClass(
      tableClassNames.empty,
      'org-empty',
    );
  });
});

describe('TableHead sortable (K-51)', () => {
  const renderHead = (ui: ReactElement) =>
    render(
      <Table>
        <TableHeader>
          <TableRow>{ui}</TableRow>
        </TableHeader>
      </Table>,
    );

  it('stays plain text without a button or aria-sort when not sortable', () => {
    renderHead(<TableHead>Assignee</TableHead>);

    const head = screen.getByRole('columnheader', { name: 'Assignee' });
    expect(head).not.toHaveAttribute('aria-sort');
    expect(within(head).queryByRole('button')).toBeNull();
  });

  it('marks an inactive sortable column with aria-sort="none"', () => {
    renderHead(
      <TableHead sortable sortDirection={null}>
        Board
      </TableHead>,
    );

    expect(screen.getByRole('columnheader')).toHaveAttribute('aria-sort', 'none');
    expect(screen.getByRole('button', { name: 'Board' })).toBeInTheDocument();
  });

  it('exposes the active direction in aria-sort and the button name', () => {
    const { rerender } = renderHead(
      <TableHead sortable sortDirection="asc" ascendingLabel="по возрастанию">
        Ключ
      </TableHead>,
    );

    expect(screen.getByRole('columnheader')).toHaveAttribute('aria-sort', 'ascending');
    expect(screen.getByRole('button', { name: 'Ключ, по возрастанию' })).toHaveClass(
      tableClassNames.sortActive,
    );

    rerender(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead sortable sortDirection="desc">
              Key
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );

    expect(screen.getByRole('columnheader')).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('button', { name: 'Key, sorted descending' })).toBeInTheDocument();
  });

  it('reports the next direction on click: default → opposite → none', async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    const Head = ({ direction }: { direction: 'asc' | 'desc' | null }) => (
      <TableHead sortable sortDirection={direction} defaultSortDirection="desc" onSort={onSort}>
        Created
      </TableHead>
    );
    const { rerender } = renderHead(<Head direction={null} />);

    await user.click(screen.getByRole('button'));
    expect(onSort).toHaveBeenLastCalledWith('desc');

    rerender(
      <Table>
        <TableHeader>
          <TableRow>
            <Head direction="desc" />
          </TableRow>
        </TableHeader>
      </Table>,
    );
    await user.click(screen.getByRole('button'));
    expect(onSort).toHaveBeenLastCalledWith('asc');

    rerender(
      <Table>
        <TableHeader>
          <TableRow>
            <Head direction="asc" />
          </TableRow>
        </TableHeader>
      </Table>,
    );
    await user.click(screen.getByRole('button'));
    expect(onSort).toHaveBeenLastCalledWith(null);
  });

  it('sorts from the keyboard with Enter and Space', async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    renderHead(
      <TableHead sortable sortDirection={null} onSort={onSort}>
        Title
      </TableHead>,
    );

    await user.tab();
    expect(screen.getByRole('button', { name: 'Title' })).toHaveFocus();

    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onSort).toHaveBeenCalledTimes(2);
    expect(onSort).toHaveBeenNthCalledWith(1, 'asc');
    expect(onSort).toHaveBeenNthCalledWith(2, 'asc');
  });

  it('draws a decorative arrow of the default direction while inactive', () => {
    const { container } = renderHead(
      <TableHead sortable defaultSortDirection="desc">
        Updated
      </TableHead>,
    );

    const icon = container.querySelector(`.${tableClassNames.sortIcon}`);
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    // ArrowDownIcon: стебель сверху вниз.
    expect(icon?.querySelector('path')?.getAttribute('d')).toMatch(/^M12 5/);
  });
});
