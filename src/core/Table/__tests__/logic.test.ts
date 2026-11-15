import { describe, expect, it } from 'vitest';
import { tableClassNames } from '../classNames';
import {
  nextTableSortDirection,
  resolveTableEmptyView,
  resolveTableHeadView,
  resolveTableRowView,
  resolveTableView,
} from '../logic';

describe('resolveTableView', () => {
  it('defaults to the root class with scroll and table class names', () => {
    const view = resolveTableView({});

    expect(view.className).toBe(tableClassNames.root);
    expect(view.scrollClassName).toBe(tableClassNames.scroll);
    expect(view.tableClassName).toBe(tableClassNames.table);
  });

  it('appends the consumer className last', () => {
    const view = resolveTableView({ className: 'org-table' });

    expect(view.className).toBe(`${tableClassNames.root} org-table`);
  });
});

describe('resolveTableRowView', () => {
  it('defaults to the row class without interactive', () => {
    const view = resolveTableRowView({});

    expect(view.className).toBe(tableClassNames.row);
  });

  it('adds the interactive modifier', () => {
    const view = resolveTableRowView({ interactive: true });

    expect(view.className).toBe(`${tableClassNames.row} ${tableClassNames.rowInteractive}`);
  });

  it('appends the consumer className last after interactive', () => {
    const view = resolveTableRowView({ interactive: true, className: 'clickable' });

    expect(view.className).toBe(
      `${tableClassNames.row} ${tableClassNames.rowInteractive} clickable`,
    );
  });
});

describe('resolveTableEmptyView', () => {
  it('defaults to English copy without an icon', () => {
    const view = resolveTableEmptyView({});

    expect(view.className).toBe(tableClassNames.empty);
    expect(view.showIcon).toBe(false);
    expect(view.title).toBe('No data');
    expect(view.description).toBe('Data will appear here when records are added');
    expect(view.iconClassName).toBe(tableClassNames.emptyIcon);
    expect(view.titleClassName).toBe(tableClassNames.emptyTitle);
    expect(view.descriptionClassName).toBe(tableClassNames.emptyDescription);
  });

  it('shows the icon flag and appends the consumer className last', () => {
    const view = resolveTableEmptyView({ hasIcon: true, className: 'custom-empty' });

    expect(view.showIcon).toBe(true);
    expect(view.className).toBe(`${tableClassNames.empty} custom-empty`);
  });

  it('uses custom title and description when provided', () => {
    const view = resolveTableEmptyView({
      title: 'Нет данных',
      description: 'Записи появятся позже',
    });

    expect(view.title).toBe('Нет данных');
    expect(view.description).toBe('Записи появятся позже');
  });
});

describe('nextTableSortDirection', () => {
  it('cycles default → opposite → none for an ascending-by-default field', () => {
    expect(nextTableSortDirection(null)).toBe('asc');
    expect(nextTableSortDirection(undefined)).toBe('asc');
    expect(nextTableSortDirection('asc')).toBe('desc');
    expect(nextTableSortDirection('desc')).toBeNull();
  });

  it('starts from the field default when it is descending', () => {
    expect(nextTableSortDirection(null, 'desc')).toBe('desc');
    expect(nextTableSortDirection('desc', 'desc')).toBe('asc');
    expect(nextTableSortDirection('asc', 'desc')).toBeNull();
  });
});

describe('resolveTableHeadView', () => {
  it('is a plain head without aria-sort unless sortable', () => {
    const view = resolveTableHeadView({ sortDirection: 'asc', className: 'org-head' });

    expect(view.sortable).toBe(false);
    expect(view.ariaSort).toBeUndefined();
    expect(view.className).toBe(`${tableClassNames.head} org-head`);
  });

  it('marks an inactive sortable head as none and points the arrow to the default', () => {
    const view = resolveTableHeadView({ sortable: true, defaultSortDirection: 'desc' });

    expect(view.ariaSort).toBe('none');
    expect(view.buttonClassName).toBe(tableClassNames.sort);
    expect(view.iconDirection).toBe('desc');
    expect(view.hint).toBeNull();
  });

  it('maps the active direction to aria-sort, arrow and the accessible hint', () => {
    const asc = resolveTableHeadView({ sortable: true, sortDirection: 'asc' });
    const desc = resolveTableHeadView({ sortable: true, sortDirection: 'desc' });

    expect(asc.ariaSort).toBe('ascending');
    expect(asc.iconDirection).toBe('asc');
    expect(asc.hint).toBe('sorted ascending');
    expect(asc.buttonClassName).toBe(`${tableClassNames.sort} ${tableClassNames.sortActive}`);
    expect(desc.ariaSort).toBe('descending');
    expect(desc.iconDirection).toBe('desc');
    expect(desc.hint).toBe('sorted descending');
  });

  it('takes localized hints from the consumer', () => {
    expect(
      resolveTableHeadView({
        sortable: true,
        sortDirection: 'asc',
        ascendingLabel: 'по возрастанию',
      }).hint,
    ).toBe('по возрастанию');
    expect(
      resolveTableHeadView({
        sortable: true,
        sortDirection: 'desc',
        descendingLabel: 'по убыванию',
      }).hint,
    ).toBe('по убыванию');
  });
});
