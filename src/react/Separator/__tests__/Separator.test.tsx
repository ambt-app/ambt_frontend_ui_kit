import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { separatorClassNames } from '../../../core/Separator';
import { Separator } from '../Separator';

describe('Separator', () => {
  it('renders a horizontal separator', () => {
    render(<Separator />);

    const root = screen.getByRole('separator');

    expect(root).toHaveClass(separatorClassNames.root);
    expect(root).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('renders the line as a child element', () => {
    const { container } = render(<Separator />);

    expect(container.querySelector(`.${separatorClassNames.line}`)).toBeInTheDocument();
  });

  it('merges the consumer className onto the root', () => {
    render(<Separator className="menu-divider" />);

    expect(screen.getByRole('separator')).toHaveClass(separatorClassNames.root, 'menu-divider');
  });

  it('forwards the rest of the attributes to the root', () => {
    render(<Separator data-testid="menu-separator" />);

    expect(screen.getByRole('separator')).toHaveAttribute('data-testid', 'menu-separator');
  });
});
