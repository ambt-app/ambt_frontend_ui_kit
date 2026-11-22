import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { priorityIconClassNames as cls, PRIORITY_LEVELS } from '../../../core';
import { PriorityIcon } from '../PriorityIcon';

describe('PriorityIcon (react, K-54)', () => {
  it('renders nothing without a level', () => {
    const { container } = render(
      <>
        <PriorityIcon />
        <PriorityIcon level={null} />
      </>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('is an image named by the label', () => {
    render(<PriorityIcon level="high" label="Приоритет: Высокий" />);
    const icon = screen.getByRole('img', { name: 'Приоритет: Высокий' });
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon).not.toHaveAttribute('aria-hidden');
    expect(icon).toHaveClass(cls.root, cls.high, cls.size16);
  });

  it.each(PRIORITY_LEVELS)(
    'draws a distinct shape for %s with an English default name',
    (level) => {
      render(<PriorityIcon level={level} />);
      const icon = screen.getByRole('img', { name: new RegExp(`^Priority: ${level}$`, 'i') });
      expect(icon).toHaveClass(cls[level]);
      expect(icon.querySelector('path')).toHaveAttribute('stroke', 'currentColor');
    },
  );

  it('gives every level its own shape', () => {
    const { container } = render(
      <div>
        {PRIORITY_LEVELS.map((level) => (
          <PriorityIcon key={level} level={level} />
        ))}
      </div>,
    );
    const shapes = [...container.querySelectorAll('path')].map((p) => p.getAttribute('d'));
    expect(new Set(shapes).size).toBe(PRIORITY_LEVELS.length);
  });

  it('hides itself next to a visible caption', () => {
    const { container } = render(
      <span>
        <PriorityIcon level="medium" decorative size={15} />
        Средний
      </span>,
    );
    expect(screen.queryByRole('img')).toBeNull();
    const icon = container.querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveClass(cls.medium, cls.size15);
  });

  it('merges the consumer class and passes attributes through', () => {
    render(<PriorityIcon level="lowest" size={12} className="card-priority" data-testid="p" />);
    expect(screen.getByTestId('p')).toHaveClass(cls.root, cls.lowest, cls.size12, 'card-priority');
  });
});
