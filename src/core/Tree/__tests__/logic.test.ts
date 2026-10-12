import { describe, expect, it } from 'vitest';
import { treeClassNames } from '../classNames';
import {
  flattenTree,
  resolveTreeIndent,
  resolveTreeKey,
  resolveTreeRowView,
  resolveTreeTabIndex,
  resolveTreeView,
} from '../logic';
import type { TreeItem } from '../model/types';

/** Пространство «Разработка» из WK-03.1. */
const PAGES: TreeItem[] = [
  {
    id: 'arch',
    label: 'Архитектура',
    children: [
      {
        id: 'svc',
        label: 'Сервисы',
        children: [
          { id: 'gw', label: 'gateway' },
          { id: 'trk', label: 'svc-tracker' },
        ],
      },
      { id: 'adr', label: 'Решения', hasChildren: true },
    ],
  },
  { id: 'proc', label: 'Процессы' },
];

const ids = (expanded: string[]) => flattenTree(PAGES, expanded).map((row) => row.item.id);

describe('flattenTree', () => {
  it('shows only the children of the expanded nodes, in walk order', () => {
    expect(ids([])).toEqual(['arch', 'proc']);
    expect(ids(['arch'])).toEqual(['arch', 'svc', 'adr', 'proc']);
    expect(ids(['arch', 'svc'])).toEqual(['arch', 'svc', 'gw', 'trk', 'adr', 'proc']);
    // Раскрытый узел внутри свёрнутого не виден.
    expect(ids(['svc'])).toEqual(['arch', 'proc']);
  });

  it('counts the level, the place among siblings and the expansion', () => {
    const rows = flattenTree(PAGES, ['arch', 'svc']);

    expect(rows[3]).toMatchObject({
      level: 2,
      parentId: 'svc',
      posInSet: 2,
      setSize: 2,
      hasChildren: false,
      expanded: false,
    });
    // Дети ещё не загружены, но шеврон есть.
    expect(rows[4]).toMatchObject({ level: 1, hasChildren: true, expanded: false });
    expect(rows[0]).toMatchObject({ level: 0, hasChildren: true, expanded: true });
  });
});

describe('resolveTreeKey', () => {
  const rows = flattenTree(PAGES, ['arch']);
  // arch(0) svc(1) adr(2) proc(3)

  it('walks the visible rows and jumps to the edges', () => {
    expect(resolveTreeKey(rows, 0, 'ArrowDown')).toEqual({ type: 'focus', index: 1 });
    expect(resolveTreeKey(rows, 3, 'ArrowDown')).toBeNull();
    expect(resolveTreeKey(rows, 0, 'ArrowUp')).toBeNull();
    expect(resolveTreeKey(rows, 2, 'Home')).toEqual({ type: 'focus', index: 0 });
    expect(resolveTreeKey(rows, 0, 'End')).toEqual({ type: 'focus', index: 3 });
  });

  // APG: → раскрывает, у раскрытого — к первому дочернему; ← наоборот.
  it('expands, goes into, collapses and goes up with the side arrows', () => {
    expect(resolveTreeKey(rows, 1, 'ArrowRight')).toEqual({ type: 'expand', id: 'svc' });
    expect(resolveTreeKey(rows, 0, 'ArrowRight')).toEqual({ type: 'focus', index: 1 });
    expect(resolveTreeKey(rows, 3, 'ArrowRight')).toBeNull();
    expect(resolveTreeKey(rows, 0, 'ArrowLeft')).toEqual({ type: 'collapse', id: 'arch' });
    expect(resolveTreeKey(rows, 2, 'ArrowLeft')).toEqual({ type: 'focus', index: 0 });
    expect(resolveTreeKey(rows, 3, 'ArrowLeft')).toBeNull();
  });

  it('opens a page on Enter and Space, but not a dimmed one', () => {
    expect(resolveTreeKey(rows, 3, 'Enter')).toEqual({ type: 'open', id: 'proc' });
    expect(resolveTreeKey(rows, 3, ' ')).toEqual({ type: 'open', id: 'proc' });
    const dimmed = flattenTree([{ id: 'x', label: 'Перемещаемая', disabled: true }], []);
    expect(resolveTreeKey(dimmed, 0, 'Enter')).toBeNull();
    expect(resolveTreeKey(rows, 0, 'a')).toBeNull();
  });
});

describe('resolveTreeTabIndex', () => {
  it('stops Tab at the open page when it is visible, otherwise at the first row', () => {
    const rows = flattenTree(PAGES, ['arch']);

    expect(resolveTreeTabIndex(rows, 'adr')).toBe(2);
    expect(resolveTreeTabIndex(rows, 'gw')).toBe(0);
    expect(resolveTreeTabIndex(rows, null)).toBe(0);
  });
});

describe('resolveTreeIndent', () => {
  // Начало текста: 34 + 14·L у панели, 38 + 16·L у листа (замер макета).
  it('steps 14 on the panel and 16 on the sheet', () => {
    expect(resolveTreeIndent(0)).toBe(4);
    expect(resolveTreeIndent(2)).toBe(32);
    expect(resolveTreeIndent(2, 'lg')).toBe(36);
  });
});

describe('views', () => {
  it('marks the sheet size and the always visible «+»', () => {
    expect(resolveTreeView({ size: 'lg', addVisibility: 'always' }).rootClassName).toBe(
      `${treeClassNames.root} ${treeClassNames.lg} ${treeClassNames.addAlways}`,
    );
    expect(resolveTreeView({ status: 'loading' })).toMatchObject({
      showTree: false,
      showSkeleton: true,
    });
  });

  it('marks the open, the dimmed and the expanded rows', () => {
    const view = resolveTreeRowView({ selected: true, disabled: true, expanded: true });

    expect(view.className).toBe(
      `${treeClassNames.row} ${treeClassNames.rowSelected} ${treeClassNames.rowDisabled}`,
    );
    expect(view.toggleClassName).toBe(`${treeClassNames.toggle} ${treeClassNames.toggleOpen}`);
  });
});
