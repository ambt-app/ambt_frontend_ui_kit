import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
