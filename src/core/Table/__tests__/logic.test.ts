import { describe, expect, it } from 'vitest';
import { tableClassNames } from '../classNames';
import { resolveTableEmptyView, resolveTableRowView, resolveTableView } from '../logic';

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
