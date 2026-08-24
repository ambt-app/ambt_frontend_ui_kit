import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { skeletonClassNames } from '../../../core/Skeleton';
import { Skeleton } from '../Skeleton';

const renderSkeleton = (ui: ReactElement): HTMLElement => {
  const { container } = render(ui);
  return container.firstElementChild as HTMLElement;
};

describe('Skeleton', () => {
  it('defaults to the board tile shape', () => {
    const root = renderSkeleton(<Skeleton />);

    expect(root).toHaveClass(skeletonClassNames.root, skeletonClassNames.boardTile);
    expect(root.querySelectorAll(`.${skeletonClassNames.block}`)).toHaveLength(4);
  });

  it('renders the kanban card shape', () => {
    const root = renderSkeleton(<Skeleton shape="kanban-card" />);

    expect(root).toHaveClass(skeletonClassNames.kanbanCard);
    expect(root.querySelector(`.${skeletonClassNames.blockLineShort}`)).not.toBeNull();
  });

  it('renders the table row shape with a spacer', () => {
    const root = renderSkeleton(<Skeleton shape="table-row" />);

    expect(root).toHaveClass(skeletonClassNames.tableRow);
    expect(root.querySelector(`.${skeletonClassNames.spacer}`)).not.toBeNull();
    expect(root.querySelector(`.${skeletonClassNames.blockCircle}`)).not.toBeNull();
  });

  it('hides itself from assistive tech', () => {
    expect(renderSkeleton(<Skeleton />)).toHaveAttribute('aria-hidden', 'true');
  });

  it('merges the consumer className onto the root', () => {
    expect(renderSkeleton(<Skeleton className="board-grid__item" />)).toHaveClass(
      'board-grid__item',
    );
  });

  it('passes the rest of the props to the root', () => {
    expect(renderSkeleton(<Skeleton data-testid="tile" />)).toHaveAttribute('data-testid', 'tile');
  });
});
