import { describe, expect, it } from 'vitest';
import { tabsClassNames } from '../classNames';
import {
  edgeEnabledTabIndex,
  nextEnabledTabIndex,
  resolveTabsItemView,
  resolveTabsView,
  tabsItemElementId,
} from '../logic';
import type { TabsDot, TabsItem } from '../model/types';

const items: TabsItem[] = [
  { id: 'boards', label: 'Доски' },
  { id: 'tasks', label: 'Задачи' },
  { id: 'members', label: 'Участники' },
];

const withDisabled: TabsItem[] = [
  { id: 'boards', label: 'Доски' },
  { id: 'tasks', label: 'Задачи', disabled: true },
  { id: 'members', label: 'Участники' },
];

describe('resolveTabsView', () => {
  it('defaults to the underline variant', () => {
    const view = resolveTabsView({});

    expect(view.className).toBe(`${tabsClassNames.root} ${tabsClassNames.underline}`);
  });

  it('applies the segmented variant', () => {
    const view = resolveTabsView({ variant: 'segmented' });

    expect(view.className).toBe(`${tabsClassNames.root} ${tabsClassNames.segmented}`);
  });

  // Обычный шрифт — модификатор сегментного ряда: рамку и подложку держит он.
  it('applies the segmented-plain variant over the segmented one', () => {
    const view = resolveTabsView({ variant: 'segmented-plain' });

    expect(view.className).toBe(
      `${tabsClassNames.root} ${tabsClassNames.segmented} ${tabsClassNames.segmentedPlain}`,
    );
  });

  it('marks the row scrollable', () => {
    const view = resolveTabsView({ scrollable: true });

    expect(view.className).toContain(tabsClassNames.scrollable);
  });

  it('appends the consumer className last', () => {
    const view = resolveTabsView({ className: 'page-tabs' });

    expect(view.className.endsWith('page-tabs')).toBe(true);
  });
});

describe('resolveTabsItemView', () => {
  it('keeps the base class for a resting item', () => {
    const view = resolveTabsItemView({});

    expect(view.className).toBe(tabsClassNames.tab);
    // Точки нет — и класса быть не должно: адаптер по нему решает, рисовать ли
    // элемент вовсе.
    expect(view.dotClassName).toBe('');
  });

  it('marks the active and disabled states', () => {
    const view = resolveTabsItemView({ active: true, disabled: true });

    expect(view.className).toContain(tabsClassNames.tabActive);
    expect(view.className).toContain(tabsClassNames.tabDisabled);
  });

  it.each<[TabsDot, string]>([
    ['neutral', tabsClassNames.dotNeutral],
    ['accent', tabsClassNames.dotAccent],
    ['ok', tabsClassNames.dotOk],
  ])('resolves the %s dot tone', (dot, expected) => {
    const view = resolveTabsItemView({ dot });

    expect(view.dotClassName).toBe(`${tabsClassNames.dot} ${expected}`);
  });
});

describe('nextEnabledTabIndex', () => {
  it('steps forward and backward', () => {
    expect(nextEnabledTabIndex(items, 0, 1)).toBe(1);
    expect(nextEnabledTabIndex(items, 1, -1)).toBe(0);
  });

  // Обход круговой: с последнего пункта стрелка вправо ведёт на первый.
  it('wraps around both ends', () => {
    expect(nextEnabledTabIndex(items, 2, 1)).toBe(0);
    expect(nextEnabledTabIndex(items, 0, -1)).toBe(2);
  });

  it('skips disabled items', () => {
    expect(nextEnabledTabIndex(withDisabled, 0, 1)).toBe(2);
    expect(nextEnabledTabIndex(withDisabled, 2, -1)).toBe(0);
  });

  // Иначе цикл был бы бесконечным.
  it('stays put when nothing else is enabled', () => {
    const single: TabsItem[] = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B', disabled: true },
    ];

    expect(nextEnabledTabIndex(single, 0, 1)).toBe(0);
  });

  // Потребитель прислал id, которого в списке нет: стрелка обязана работать.
  it('falls back to the first item when the active id is unknown', () => {
    expect(nextEnabledTabIndex(items, -1, 1)).toBe(0);
    expect(nextEnabledTabIndex(items, -1, -1)).toBe(0);
  });

  it('returns the given index for an empty row', () => {
    expect(nextEnabledTabIndex([], 0, 1)).toBe(0);
  });
});

describe('edgeEnabledTabIndex', () => {
  it('finds both edges', () => {
    expect(edgeEnabledTabIndex(items, 'first')).toBe(0);
    expect(edgeEnabledTabIndex(items, 'last')).toBe(2);
  });

  it('skips disabled edges', () => {
    const edges: TabsItem[] = [
      { id: 'a', label: 'A', disabled: true },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C', disabled: true },
    ];

    expect(edgeEnabledTabIndex(edges, 'first')).toBe(1);
    expect(edgeEnabledTabIndex(edges, 'last')).toBe(1);
  });

  // `edge: 'last'` разворачивает список индексов — проверяем, что исходный
  // массив при этом не переворачивается.
  it('does not mutate the given items', () => {
    const source: TabsItem[] = [...items];
    edgeEnabledTabIndex(source, 'last');

    expect(source.map((item) => item.id)).toEqual(['boards', 'tasks', 'members']);
  });
});

describe('tabsItemElementId', () => {
  it('joins the prefix and the item id', () => {
    expect(tabsItemElementId('tracker-nav', 'boards')).toBe('tracker-nav-boards');
  });
});
