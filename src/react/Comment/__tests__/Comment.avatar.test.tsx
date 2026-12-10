import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { avatarClassNames } from '../../../core';
import { Comment } from '../Comment';

const plate = () =>
  screen.getByRole('article').querySelector(`.${avatarClassNames.root}`) as HTMLElement;

// AMBT-481: фото автора в плашке 28, инициалы — откат.
describe('Comment avatar (react)', () => {
  afterEach(cleanup);

  it('keeps the initials plate without avatarSrc', () => {
    render(<Comment author="Д. Соколова" initials="ДС" time="сейчас" />);
    expect(plate().querySelector('img')).toBeNull();
    expect(plate()).toHaveTextContent('ДС');
  });

  it('shows the photo and falls back to the initials once it fails to load', () => {
    render(<Comment author="Д. Соколова" initials="ДС" avatarSrc="/a/ds-96.webp" time="сейчас" />);
    const image = plate().querySelector('img') as HTMLImageElement;
    expect(image).toHaveAttribute('src', '/a/ds-96.webp');
    expect(image).toHaveAttribute('alt', '');
    expect(plate()).toHaveClass(avatarClassNames.size28);

    fireEvent.error(image);

    expect(plate().querySelector('img')).toBeNull();
    expect(plate()).toHaveTextContent('ДС');
  });

  it('does not show a former author photo', () => {
    render(
      <Comment author="Бывший участник" initials="БУ" avatarSrc="/a/x.webp" former time="сейчас" />,
    );
    expect(plate().querySelector('img')).toBeNull();
    expect(plate()).toHaveTextContent('БУ');
  });
});
