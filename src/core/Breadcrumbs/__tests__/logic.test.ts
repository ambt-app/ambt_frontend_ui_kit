import { describe, expect, it } from 'vitest';
import { isPlainBreadcrumbClick, resolveBreadcrumbs } from '../logic';
import type { BreadcrumbItem } from '../model/types';

const PATH: BreadcrumbItem[] = [
  { id: 's', label: 'Разработка', href: '/wiki/s/dev' },
  { id: 'p1', label: 'Архитектура', href: '/wiki/p/12' },
  { id: 'p2', label: 'Сервисы', href: '/wiki/p/31' },
  { id: 'p3', label: 'svc-tracker' },
];

describe('resolveBreadcrumbs', () => {
  it('shows the full path with the last page as the current one', () => {
    const { segments, hidden } = resolveBreadcrumbs(PATH, false);

    expect(segments.map((s) => (s.kind === 'item' ? s.item.label : '…'))).toEqual([
      'Разработка',
      'Архитектура',
      'Сервисы',
      'svc-tracker',
    ]);
    expect(segments.at(-1)).toMatchObject({ kind: 'item', current: true });
    expect(hidden).toEqual([]);
  });

  // WK-05.2: первая, «…», две последние; скрытые — в меню.
  it('folds the middle of a long path', () => {
    const { segments, hidden } = resolveBreadcrumbs(PATH, true);

    expect(segments.map((s) => (s.kind === 'item' ? s.item.label : '…'))).toEqual([
      'Разработка',
      '…',
      'Сервисы',
      'svc-tracker',
    ]);
    expect(segments.at(-1)).toMatchObject({ current: true });
    expect(segments[2]).toMatchObject({ current: false });
    expect(hidden.map((item) => item.label)).toEqual(['Архитектура']);
  });

  // WK-05.5: три сегмента не сворачиваются — режется последний.
  it('never folds a path of three', () => {
    expect(resolveBreadcrumbs(PATH.slice(1), true).hidden).toEqual([]);
    expect(resolveBreadcrumbs([], true).segments).toEqual([]);
  });
});

describe('isPlainBreadcrumbClick', () => {
  const plain = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

  it('leaves modified and middle clicks to the browser', () => {
    expect(isPlainBreadcrumbClick(plain)).toBe(true);
    expect(isPlainBreadcrumbClick({ ...plain, metaKey: true })).toBe(false);
    expect(isPlainBreadcrumbClick({ ...plain, ctrlKey: true })).toBe(false);
    expect(isPlainBreadcrumbClick({ ...plain, button: 1 })).toBe(false);
  });
});
