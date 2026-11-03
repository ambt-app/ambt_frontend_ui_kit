import { fireEvent, render, screen } from '@testing-library/react';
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

  // K-46: фото тех же размеров, заглушка «бывший», ступень 40.
  it('shows a photo instead of the initials', () => {
    const { container } = render(
      <Avatar size={76} src="/a/ds.png">
        ДС
      </Avatar>,
    );

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('src', '/a/ds.png');
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveClass(avatarClassNames.image);
    expect(container).not.toHaveTextContent('ДС');
  });

  it('draws a former member as a person placeholder', () => {
    const { container } = render(<Avatar size={76} tone="former" data-testid="av" />);

    expect(container.firstElementChild).toHaveClass(avatarClassNames.former);
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('has a 40px step in the large family', () => {
    render(<Avatar size={40}>ДС</Avatar>);

    expect(screen.getByText('ДС')).toHaveClass(avatarClassNames.size40);
  });

  // Битая ссылка на фото — инициалы, а не пустая плашка (проверка #123).
  it('falls back to the initials when the photo fails', () => {
    const { container } = render(
      <Avatar size={76} src="/broken.png">
        ДС
      </Avatar>,
    );

    const image = container.querySelector('img') as HTMLImageElement;
    fireEvent.error(image);
    expect(container.querySelector('img')).toBeNull();
    expect(container).toHaveTextContent('ДС');
  });
});
