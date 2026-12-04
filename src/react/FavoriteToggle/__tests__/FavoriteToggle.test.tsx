import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { favoriteToggleClassNames as c } from '../../../core';
import { FavoriteToggle } from '../FavoriteToggle';

const ru = { addLabel: 'В избранное', removeLabel: 'Убрать из избранного' };

describe('FavoriteToggle', () => {
  it('неотмеченная — кнопка «В избранное» без aria-pressed, контур', () => {
    const onPressedChange = vi.fn();
    render(<FavoriteToggle {...ru} pressed={false} onPressedChange={onPressedChange} />);

    const button = screen.getByRole('button', { name: 'В избранное' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).not.toHaveAttribute('aria-pressed');
    expect(button).toHaveClass(c.root, c.ghostCompact);
    expect(button.querySelector('svg')).toHaveAttribute('width', '18');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(button);
    expect(onPressedChange).toHaveBeenCalledWith(true);
  });

  it('отмеченная — «Убрать из избранного» без aria-pressed, снимается', () => {
    const onPressedChange = vi.fn();
    render(<FavoriteToggle {...ru} pressed variant="outline" onPressedChange={onPressedChange} />);

    const button = screen.getByRole('button', { name: 'Убрать из избранного' });
    expect(button).not.toHaveAttribute('aria-pressed');
    expect(button).toHaveClass(c.outline, c.pressed);
    expect(button.querySelector('svg')).toHaveAttribute('width', '16');
    fireEvent.click(button);
    expect(onPressedChange).toHaveBeenCalledWith(false);
  });

  it('значок отмеченной — залитый, неотмеченной — контур', () => {
    const { rerender } = render(<FavoriteToggle pressed={false} />);
    const outline = screen.getByRole('button').innerHTML;
    rerender(<FavoriteToggle pressed />);
    expect(screen.getByRole('button').innerHTML).not.toBe(outline);
  });

  it('reveal — только у неотмеченной; тексты по умолчанию английские', () => {
    const { rerender } = render(<FavoriteToggle pressed={false} reveal variant="ghost" />);
    expect(screen.getByRole('button', { name: 'Add to favorites' })).toHaveClass(c.reveal, c.ghost);
    rerender(<FavoriteToggle pressed reveal variant="ghost" />);
    expect(screen.getByRole('button', { name: 'Remove from favorites' })).not.toHaveClass(c.reveal);
  });

  it('атрибуты потребителя доходят до кнопки', () => {
    render(<FavoriteToggle pressed={false} id="star" data-testid="fav" className="mine" />);

    const button = screen.getByTestId('fav');
    expect(button).toHaveAttribute('id', 'star');
    expect(button).toHaveClass(c.root, 'mine');
  });

  it('onClick с preventDefault не переключает; disabled не нажимается', () => {
    const onPressedChange = vi.fn();
    const { rerender } = render(
      <FavoriteToggle
        pressed={false}
        onPressedChange={onPressedChange}
        onClick={(event) => event.preventDefault()}
      />,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onPressedChange).not.toHaveBeenCalled();

    rerender(<FavoriteToggle pressed={false} onPressedChange={onPressedChange} disabled />);
    fireEvent.click(screen.getByRole('button'));
    expect(onPressedChange).not.toHaveBeenCalled();
  });
});
