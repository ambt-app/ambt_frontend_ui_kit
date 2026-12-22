import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { countBadgeClassNames } from '../../../core';
import { CountBadge } from '../CountBadge';

describe('CountBadge', () => {
  it('renders the number', () => {
    render(<CountBadge count={9} />);

    expect(screen.getByText('9')).toHaveClass(countBadgeClassNames.root);
  });

  it('caps the number at 99+', () => {
    render(<CountBadge count={140} />);

    expect(screen.getByText('99+')).toBeInTheDocument();
  });

  it('renders nothing at zero', () => {
    const { container } = render(<CountBadge count={0} />);

    expect(container).toBeEmptyDOMElement();
  });

  // ADR-105: число называет владелец значка («Чат, непрочитанных: 9»), сам значок декоративен.
  it('is decorative by default and lets the consumer give it a name', () => {
    const { rerender } = render(<CountBadge count={3} />);
    expect(screen.getByText('3')).toHaveAttribute('aria-hidden', 'true');

    rerender(<CountBadge count={3} aria-hidden={false} aria-label="Непрочитанных: 3" />);
    expect(screen.getByLabelText('Непрочитанных: 3')).not.toHaveAttribute('aria-hidden', 'true');
  });

  it('draws the ring only on request and merges the consumer className', () => {
    const { rerender } = render(<CountBadge count={2} className="rail-badge" />);
    expect(screen.getByText('2')).not.toHaveClass(countBadgeClassNames.ringed);
    expect(screen.getByText('2')).toHaveClass('rail-badge');

    rerender(<CountBadge count={2} ringed />);
    expect(screen.getByText('2')).toHaveClass(countBadgeClassNames.ringed);
  });
});
