import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { progressClassNames } from '../../../core/Progress';
import { Progress } from '../Progress';

describe('Progress (react)', () => {
  it('renders one image named by the consumer with a segment per non-empty count', () => {
    render(<Progress done={2} inProgress={1} todo={2} aria-label="Done 2 of 5" />);

    const bar = screen.getByRole('img', { name: 'Done 2 of 5' });
    const segments = Array.from(bar.children) as HTMLElement[];

    expect(bar).toHaveClass(progressClassNames.root);
    expect(segments.map((segment) => segment.className)).toEqual([
      `${progressClassNames.segment} ${progressClassNames.segmentDone}`,
      `${progressClassNames.segment} ${progressClassNames.segmentInProgress}`,
      `${progressClassNames.segment} ${progressClassNames.segmentTodo}`,
    ]);
    expect(segments.map((segment) => segment.style.flexGrow)).toEqual(['2', '1', '2']);
  });

  it('skips empty segments so no gap is left behind', () => {
    render(<Progress done={0} inProgress={3} todo={0} aria-label="In progress 3 of 3" />);

    expect(screen.getByRole('img').children).toHaveLength(1);
  });

  it('renders nothing when there are no tasks', () => {
    const { container } = render(<Progress done={0} inProgress={0} todo={0} aria-label="Empty" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the role and class from the core over the consumer props', () => {
    render(
      <Progress
        done={1}
        inProgress={0}
        todo={0}
        aria-label="Done 1 of 1"
        className="extra"
        data-testid="bar"
        {...({ role: 'presentation' } as object)}
      />,
    );

    const bar = screen.getByTestId('bar');
    expect(bar).toHaveAttribute('role', 'img');
    expect(bar).toHaveClass(progressClassNames.root, 'extra');
  });
});
