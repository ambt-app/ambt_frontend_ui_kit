import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { selectClassNames, sheetClassNames } from '../../../core';
import { Select } from '../Select';

/**
 * Подписанный выход из своего листа `Select` (K-09, ADR-061 решение 7):
 * затемнение — узел без роли, поле под листом выходом не служит, и во
 * множественном выборе у скринридера на таче иначе не было бы выхода вовсе.
 */

const options = [
  { value: 'a', label: 'Аня' },
  { value: 'b', label: 'Борис' },
];

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('Select sheet exit (react)', () => {
  it('closes the sheet of a multiple choice and returns the focus to the field', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Select
        label="Участники"
        variant="multi"
        presentation="sheet"
        closeLabel="Закрыть"
        options={options}
        onOpenChange={onOpenChange}
      />,
    );
    const field = screen.getByRole('combobox', { name: 'Участники' });

    await user.click(field);
    const exit = screen.getByRole('button', { name: 'Закрыть' });
    expect(exit).toHaveClass(sheetClassNames.exit);
    // Выход стоит после заголовка листа, перед строкой поиска и списком.
    expect(exit.previousElementSibling).toHaveClass('ambt-action-sheet__title');

    await user.click(exit);

    expect(document.querySelector(`.${selectClassNames.sheet}`)).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(field).toHaveFocus();
  });

  it('falls back to the English label', async () => {
    const user = userEvent.setup();
    render(<Select label="Участники" presentation="sheet" options={options} />);

    await user.click(screen.getByRole('combobox', { name: 'Участники' }));

    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('draws no exit in the panel', async () => {
    const user = userEvent.setup();
    render(<Select label="Участники" presentation="panel" options={options} />);

    await user.click(screen.getByRole('combobox', { name: 'Участники' }));

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(document.querySelector(`.${sheetClassNames.exit}`)).toBeNull();
  });

  // Встроенный своего листа не рисует — выход у контейнера.
  it('draws no exit of its own when embedded', () => {
    render(<Select embedded aria-label="Участники" options={options} />);

    expect(document.querySelector(`.${sheetClassNames.exit}`)).toBeNull();
  });

  // Лист немодален и закрывается уходом фокуса: Tab с выхода — как с поля, а не
  // уход под затемнение открытого листа.
  it('closes the sheet on Tab from the exit', async () => {
    const user = userEvent.setup();
    render(<Select label="Участники" variant="multi" presentation="sheet" options={options} />);

    await user.click(screen.getByRole('combobox', { name: 'Участники' }));
    screen.getByRole('button', { name: 'Close' }).focus();
    await user.tab();

    expect(document.querySelector(`.${selectClassNames.sheet}`)).toBeNull();
  });
});
