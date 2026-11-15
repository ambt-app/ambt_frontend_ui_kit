import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { selectButtonClassNames } from '../../../core';
import { SelectButton } from '../SelectButton';

describe('SelectButton (K-52)', () => {
  it('reads as one menu button: prefix, value, collapsed', () => {
    render(<SelectButton prefix="Сортировка:">Название, А → Я</SelectButton>);

    const button = screen.getByRole('button', { name: 'Сортировка: Название, А → Я' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    // Каретка — украшение и в имя не попадает.
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('goes without the prefix span when no prefix is passed', () => {
    const { container } = render(<SelectButton>Создана, сначала новые</SelectButton>);

    expect(container.querySelector(`.${selectButtonClassNames.prefix}`)).toBeNull();
    expect(screen.getByRole('button')).toHaveAccessibleName('Создана, сначала новые');
  });

  it('marks small, active and expanded and hands the click to the consumer', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <SelectButton prefix="Сортировка:" size="small" active expanded onClick={onClick}>
        Название, А → Я
      </SelectButton>,
    );

    const button = screen.getByRole('button');
    expect(button).toHaveClass(
      selectButtonClassNames.small,
      selectButtonClassNames.active,
      selectButtonClassNames.expanded,
    );
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
