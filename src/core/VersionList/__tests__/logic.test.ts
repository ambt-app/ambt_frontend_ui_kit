import { describe, expect, it } from 'vitest';
import { skeletonClassNames } from '../../Skeleton/classNames';
import { versionListClassNames } from '../classNames';
import {
  nextVersionIndex,
  resolveVersionListView,
  resolveVersionRowLabel,
  resolveVersionRowView,
  resolveVersionTabIndex,
} from '../logic';
import type { VersionListItem } from '../model/types';

const ITEMS = [
  {
    id: '13',
    title: 'Версия 13 · восстановлена версия 9',
    author: 'Т. Алиев',
    time: 'только что',
    current: true,
  },
  { id: '12', title: 'Версия 12', author: 'К. Кузнецова', time: 'сегодня, 14:07' },
  { id: '11', title: 'Версия 11', author: 'Т. Алиев', time: 'вчера, 18:12' },
] as const satisfies readonly VersionListItem[];
const [TOP, MIDDLE] = ITEMS;

describe('resolveVersionListView', () => {
  it('shows the rows when ready, the skeleton while loading and the error block on failure', () => {
    expect(resolveVersionListView({})).toMatchObject({
      showList: true,
      showSkeleton: false,
      showError: false,
    });
    expect(resolveVersionListView({ status: 'loading' })).toMatchObject({
      showList: false,
      showSkeleton: true,
    });
    expect(resolveVersionListView({ status: 'error' })).toMatchObject({
      showList: false,
      showError: true,
    });
  });

  it('pulses the skeleton lines with the kit skeleton block', () => {
    const view = resolveVersionListView({ status: 'loading', className: 'x' });

    expect(view.rootClassName).toBe(`${versionListClassNames.root} x`);
    expect(view.skeletonTitleClassName).toBe(
      `${skeletonClassNames.block} ${versionListClassNames.skeletonTitle}`,
    );
  });
});

describe('resolveVersionRowView', () => {
  it('marks the open version', () => {
    expect(resolveVersionRowView({ selected: true }).className).toBe(
      `${versionListClassNames.row} ${versionListClassNames.rowSelected}`,
    );
    expect(resolveVersionRowView({ selected: false }).className).toBe(versionListClassNames.row);
  });
});

describe('resolveVersionRowLabel', () => {
  it('reads the title, the author, the time and the current mark', () => {
    expect(resolveVersionRowLabel({ ...TOP, currentLabel: 'текущая' })).toBe(
      'Версия 13 · восстановлена версия 9, Т. Алиев, только что, текущая',
    );
  });

  // ADR-067, решение 14: «AI» словами — как у комментария.
  it('says the agent mark in words and prefers the exact time', () => {
    expect(
      resolveVersionRowLabel({
        ...MIDDLE,
        authorBadge: 'AI',
        authorBadgeLabel: 'через AI-агента',
        timeTitle: '12 октября 2026, 14:07',
        currentLabel: 'текущая',
      }),
    ).toBe('Версия 12, К. Кузнецова через AI-агента, 12 октября 2026, 14:07');
    expect(resolveVersionRowLabel({ ...MIDDLE, authorBadge: 'AI', currentLabel: 'текущая' })).toBe(
      'Версия 12, К. Кузнецова AI, сегодня, 14:07',
    );
  });
});

describe('nextVersionIndex', () => {
  // У истории есть начало и конец: стрелка у края стоит на месте.
  it('walks the rows without wrapping and jumps to the edges', () => {
    expect(nextVersionIndex(ITEMS, 0, 'ArrowDown')).toBe(1);
    expect(nextVersionIndex(ITEMS, 2, 'ArrowDown')).toBe(2);
    expect(nextVersionIndex(ITEMS, 0, 'ArrowUp')).toBe(0);
    expect(nextVersionIndex(ITEMS, 2, 'ArrowUp')).toBe(1);
    expect(nextVersionIndex(ITEMS, 1, 'Home')).toBe(0);
    expect(nextVersionIndex(ITEMS, 0, 'End')).toBe(2);
  });

  it('ignores other keys and an empty list', () => {
    expect(nextVersionIndex(ITEMS, 0, 'ArrowRight')).toBeNull();
    expect(nextVersionIndex([], 0, 'ArrowDown')).toBeNull();
  });
});

describe('resolveVersionTabIndex', () => {
  it('stops Tab at the open version, otherwise at the top one', () => {
    expect(resolveVersionTabIndex(ITEMS, '12')).toBe(1);
    expect(resolveVersionTabIndex(ITEMS, 'missing')).toBe(0);
    expect(resolveVersionTabIndex(ITEMS, undefined)).toBe(0);
  });
});
