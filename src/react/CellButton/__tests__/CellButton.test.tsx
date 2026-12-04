import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cellButtonClassNames as c } from '../../../core';
import { CellButton } from '../CellButton';

describe('CellButton', () => {
  it('кнопка-якорь с aria-haspopup, именем и значением', () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    render(
      <CellButton ref={ref} haspopup="listbox" aria-label="Исполнитель: Т. Алиев" onClick={onClick}>
        Т. Алиев
      </CellButton>,
    );

    const button = screen.getByRole('button', { name: 'Исполнитель: Т. Алиев' });
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-haspopup', 'listbox');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button.querySelector(`.${c.value}`)).toHaveTextContent('Т. Алиев');
    expect(button.querySelector(`.${c.chevron}`)).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('открыт — aria-expanded и класс', () => {
    render(
      <CellButton open haspopup="menu" aria-label="Колонка: В работе">
        В работе
      </CellButton>,
    );
    const button = screen.getByRole('button', { name: 'Колонка: В работе', expanded: true });
    expect(button).toHaveClass(c.root, c.open);
  });

  it('сохраняется — aria-busy, индикатор вместо шеврона, имя прежнее', () => {
    render(
      <CellButton saving haspopup="listbox" aria-label="Исполнитель: Т. Алиев">
        Т. Алиев
      </CellButton>,
    );
    const button = screen.getByRole('button', { name: 'Исполнитель: Т. Алиев' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveClass(c.saving);
    expect(button.querySelector(`.${c.chevron}`)).toBeNull();
    expect(button.querySelector(`.${c.spinner}`)).toHaveAttribute('aria-hidden', 'true');
  });

  it('только значок — распорка вместо значения', () => {
    render(
      <CellButton
        haspopup="listbox"
        aria-label="Приоритет: высокий"
        icon={<svg data-testid="pri" />}
      />,
    );
    const button = screen.getByRole('button', { name: 'Приоритет: высокий' });
    expect(button.querySelector(`.${c.icon}`)).toContainElement(screen.getByTestId('pri'));
    expect(button.querySelector(`.${c.fill}`)).not.toBeNull();
    expect(button.querySelector(`.${c.value}`)).toBeNull();
  });
});
