import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { avatarClassNames } from '../../../core';
import { Avatar } from '../Avatar';

describe('Avatar', () => {
  it('renders the initials', () => {
    render(<Avatar>КК</Avatar>);

    expect(screen.getByText('КК')).toBeInTheDocument();
  });

  it('defaults to 24px and the secondary tone', () => {
    render(<Avatar>КК</Avatar>);

    expect(screen.getByText('КК')).toHaveClass(
      avatarClassNames.root,
      avatarClassNames.size24,
      avatarClassNames.secondary,
    );
  });

  it('applies size and tone', () => {
    render(
      <Avatar size={30} tone="on-color">
        АС
      </Avatar>,
    );

    expect(screen.getByText('АС')).toHaveClass(avatarClassNames.size30, avatarClassNames.onColor);
  });

  it('merges the consumer className onto the root', () => {
    render(<Avatar className="row-avatar">МО</Avatar>);

    expect(screen.getByText('МО')).toHaveClass('row-avatar');
  });
});
