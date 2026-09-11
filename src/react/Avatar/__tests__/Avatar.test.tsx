import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { avatarClassNames } from '../../../core';
import { Avatar } from '../Avatar';

describe('Avatar', () => {
  it('renders the initials', () => {
    render(<Avatar>КК</Avatar>);

    expect(screen.getByText('КК')).toBeInTheDocument();
  });

  it('defaults to 24px and the primary tone', () => {
    render(<Avatar>КК</Avatar>);

    expect(screen.getByText('КК')).toHaveClass(
      avatarClassNames.root,
      avatarClassNames.size24,
      avatarClassNames.primary,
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

  it('raises the initials of the 20px plate on request', () => {
    render(
      <Avatar size={20} initialsSize="large">
        МС
      </Avatar>,
    );

    expect(screen.getByText('МС')).toHaveClass(
      avatarClassNames.size20,
      avatarClassNames.initialsLarge,
    );
  });

  it('merges the consumer className onto the root', () => {
    render(<Avatar className="row-avatar">МО</Avatar>);

    expect(screen.getByText('МО')).toHaveClass('row-avatar');
  });
});
