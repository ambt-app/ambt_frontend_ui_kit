import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { filterChipClassNames } from '../../../core/FilterChip';
import { FilterChip } from '../FilterChip';

describe('FilterChip', () => {
  it('is a toggle button named by its label', () => {
    render(<FilterChip>Есть файл</FilterChip>);

    const chip = screen.getByRole('button', { name: 'Есть файл', pressed: false });
    expect(chip).toHaveAttribute('type', 'button');
  });

  it('reports the on state through aria-pressed and paints the pill', () => {
    const { container } = render(<FilterChip pressed>Упоминает меня</FilterChip>);

    expect(
      screen.getByRole('button', { name: 'Упоминает меня', pressed: true }),
    ).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass(filterChipClassNames.on);
  });

  it('passes clicks of the body to the consumer', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<FilterChip onClick={onClick}>AI</FilterChip>);
    await user.click(screen.getByRole('button', { name: 'AI' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('marks a chip with a menu: aria-haspopup, ▾ hidden from assistive tech', () => {
    const { container } = render(
      <FilterChip popup="dialog" aria-expanded={false}>
        Дата
      </FilterChip>,
    );

    const chip = screen.getByRole('button', { name: 'Дата' });
    expect(chip).toHaveAttribute('aria-haspopup', 'dialog');
    expect(chip).toHaveAttribute('aria-expanded', 'false');
    const caret = container.querySelector(`.${filterChipClassNames.caret}`);
    expect(caret).toHaveTextContent('▾');
    expect(caret).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps aria-pressed on a chip with a menu: the state is the applied filter', () => {
    const { rerender } = render(<FilterChip popup="dialog">Автор</FilterChip>);
    expect(screen.getByRole('button', { name: 'Автор', pressed: false })).toBeInTheDocument();

    rerender(
      <FilterChip popup="dialog" pressed>
        Автор: Т. Алиев
      </FilterChip>,
    );
    expect(
      screen.getByRole('button', { name: 'Автор: Т. Алиев', pressed: true }),
    ).toBeInTheDocument();
  });

  it('has no ▾ and no haspopup without a menu', () => {
    const { container } = render(<FilterChip>Есть файл</FilterChip>);

    expect(container.querySelector(`.${filterChipClassNames.caret}`)).toBeNull();
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-haspopup');
  });

  it('removes the filter with its own ✕, not by toggling the body', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const onClick = vi.fn();

    render(
      <FilterChip pressed onClick={onClick} onDismiss={onDismiss} dismissLabel="Снять фильтр">
        Разработка
      </FilterChip>,
    );
    await user.click(screen.getByRole('button', { name: 'Снять фильтр' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps the ✕ out of the DOM without onDismiss and never nests buttons', () => {
    const { rerender, container } = render(<FilterChip>Автор</FilterChip>);
    expect(screen.getAllByRole('button')).toHaveLength(1);

    rerender(<FilterChip onDismiss={() => undefined}>Автор</FilterChip>);
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(container.querySelector('button button')).toBeNull();
  });

  it('disables body and ✕ together', () => {
    render(
      <FilterChip disabled onDismiss={() => undefined}>
        Автор
      </FilterChip>,
    );

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled();
    }
  });

  it('hands the ref to the body button and the className to the pill', () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = render(
      <FilterChip ref={ref} className="filters__chip">
        Беседа
      </FilterChip>,
    );

    expect(ref.current).toBe(screen.getByRole('button', { name: 'Беседа' }));
    expect(container.firstElementChild).toHaveClass(filterChipClassNames.root, 'filters__chip');
  });
});
