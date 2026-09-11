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

  // Кегль 9 у плашки 20 держит сам класс стороны, без модификаторов (прототип :492, :1152).
  it('renders the 20px plate with the size class alone', () => {
    render(<Avatar size={20}>МС</Avatar>);

    expect(screen.getByText('МС').className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size20} ${avatarClassNames.primary}`,
    );
  });

  it('merges the consumer className onto the root', () => {
    render(<Avatar className="row-avatar">МО</Avatar>);

    expect(screen.getByText('МО')).toHaveClass('row-avatar');
  });
});
