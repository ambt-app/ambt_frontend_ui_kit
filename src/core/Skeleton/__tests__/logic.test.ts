import { describe, expect, it } from 'vitest';
import { skeletonClassNames } from '../classNames';
import { resolveSkeletonView } from '../logic';

describe('resolveSkeletonView', () => {
  it('defaults to the board tile shape', () => {
    const view = resolveSkeletonView({});

    expect(view.className).toBe(`${skeletonClassNames.root} ${skeletonClassNames.boardTile}`);
    expect(view.shape).toBe('board-tile');
  });

  it('applies the kanban card shape', () => {
    const view = resolveSkeletonView({ shape: 'kanban-card' });

    expect(view.className).toContain(skeletonClassNames.kanbanCard);
    expect(view.shape).toBe('kanban-card');
  });

  it('applies the table row shape', () => {
    const view = resolveSkeletonView({ shape: 'table-row' });

    expect(view.className).toContain(skeletonClassNames.tableRow);
    expect(view.shape).toBe('table-row');
  });

  it('exposes the block class for the adapter', () => {
    expect(resolveSkeletonView({}).blockClassName).toBe(skeletonClassNames.block);
  });

  it('hides the skeleton from assistive tech', () => {
    expect(resolveSkeletonView({}).ariaHidden).toBe(true);
  });

  it('appends the consumer className last', () => {
    expect(
      resolveSkeletonView({ className: 'board-grid__item' }).className.endsWith('board-grid__item'),
    ).toBe(true);
  });
});
