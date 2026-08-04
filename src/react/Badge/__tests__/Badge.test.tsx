import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { badgeClassNames } from '../../../core';
import { Badge } from '../Badge';

describe('Badge', () => {
  it('renders text content', () => {
    render(<Badge>Label</Badge>);

    expect(screen.getByText('Label')).toBeInTheDocument();
  });

  it('defaults to the brand status class', () => {
    render(<Badge>Label</Badge>);

    expect(screen.getByText('Label')).toHaveClass(badgeClassNames.root, badgeClassNames.brand);
  });

  it('applies the class for the given status', () => {
    render(<Badge status="success">Ok</Badge>);

    expect(screen.getByText('Ok')).toHaveClass(badgeClassNames.root, badgeClassNames.success);
  });

  it('merges the consumer className onto the root', () => {
    render(
      <Badge status="info" className="page-badge">
        Info
      </Badge>,
    );

    expect(screen.getByText('Info')).toHaveClass(
      badgeClassNames.root,
      badgeClassNames.info,
      'page-badge',
    );
  });
});
