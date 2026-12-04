import { describe, expect, it } from 'vitest';
import { taskChoiceListClassNames as c } from '../classNames';
import {
  resolveTaskChoiceListRows,
  resolveTaskChoiceListView,
  resolveTaskChoiceRowView,
  TASK_CHOICE_LIST_MAX_ROWS,
} from '../logic';

const items = ['DEV-48', 'OPS-17', 'PRD-3', 'DEV-16', 'OPS-15', 'DEV-9'].map((taskKey) => ({
  taskKey,
}));
const keys = (rows: { taskKey: string }[]) => rows.map((row) => row.taskKey);

describe('resolveTaskChoiceListView', () => {
  it('в окне — 5 строк с колонкой, на листе — 3 без колонки (ADR-081, р. 6)', () => {
    expect(resolveTaskChoiceListView({ presentation: 'panel' })).toStrictEqual({
      className: c.root,
      maxRows: 5,
      showColumn: true,
    });
    expect(resolveTaskChoiceListView({ presentation: 'sheet', className: 'x' })).toStrictEqual({
      className: `${c.root} ${c.sheet} x`,
      maxRows: 3,
      showColumn: false,
    });
    expect(TASK_CHOICE_LIST_MAX_ROWS).toStrictEqual({ panel: 5, sheet: 3 });
  });
});

describe('resolveTaskChoiceRowView', () => {
  it('помечает выбранную строку', () => {
    expect(resolveTaskChoiceRowView({ checked: false }).className).toBe(c.row);
    expect(resolveTaskChoiceRowView({ checked: true }).className).toBe(`${c.row} ${c.rowChecked}`);
  });
});

describe('resolveTaskChoiceListRows', () => {
  it('берёт первые maxRows', () => {
    expect(keys(resolveTaskChoiceListRows(items, 5, null))).toStrictEqual([
      'DEV-48',
      'OPS-17',
      'PRD-3',
      'DEV-16',
      'OPS-15',
    ]);
    expect(keys(resolveTaskChoiceListRows(items, 3, 'OPS-17'))).toStrictEqual([
      'DEV-48',
      'OPS-17',
      'PRD-3',
    ]);
  });

  it('выбранную за пределом ставит последней вместо обычной', () => {
    expect(keys(resolveTaskChoiceListRows(items, 3, 'OPS-15'))).toStrictEqual([
      'DEV-48',
      'OPS-17',
      'OPS-15',
    ]);
  });

  it('выбор, которого нет в выдаче, строк не меняет', () => {
    expect(keys(resolveTaskChoiceListRows(items, 3, 'NOPE-1'))).toStrictEqual([
      'DEV-48',
      'OPS-17',
      'PRD-3',
    ]);
    expect(resolveTaskChoiceListRows([], 5, 'DEV-48')).toStrictEqual([]);
  });
});
