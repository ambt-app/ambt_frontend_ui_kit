import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SelectOption } from '../../../core';
import { Select } from '../Select';

/**
 * Встроенный список без строки поиска (`searchable={false}`): короткий список
 * («Тип» задачи, кадр NF-02, приёмка C-21 F2). Фокус, имя и активный пункт
 * держит сам listbox, клавиатура — та же, что у строки поиска.
 */

const types: SelectOption[] = [
  { value: 'epic', label: 'Эпик', disabled: true, hint: 'У задачи 3 подзадачи' },
  { value: 'story', label: 'История' },
  { value: 'task', label: 'Задача' },
  { value: 'bug', label: 'Баг' },
];

const activeLabel = (list: HTMLElement): string | null => {
  const id = list.getAttribute('aria-activedescendant');
  return id ? (document.getElementById(id)?.textContent ?? null) : null;
};

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('Select searchable={false} (react)', () => {
  it('renders no search line and puts name and focus on the listbox', () => {
    render(<Select embedded searchable={false} aria-label="Тип" options={types} value="task" />);

    expect(screen.queryByRole('combobox')).toBeNull();
    const list = screen.getByRole('listbox', { name: 'Тип' });
    expect(list).toHaveAttribute('tabindex', '0');
    expect(list).toHaveFocus();
  });

  // Без строки поиска нет «лучшего совпадения»: стрелки идут от текущего
  // значения (паттерн listbox APG).
  it('starts on the selected option and moves past disabled ones', async () => {
    render(<Select embedded searchable={false} aria-label="Тип" options={types} value="story" />);
    const list = screen.getByRole('listbox', { name: 'Тип' });

    expect(activeLabel(list)).toBe('История');
    await userEvent.keyboard('{ArrowDown}');
    expect(activeLabel(list)).toBe('Задача');
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    // «Эпик» погашен — вверх от «Истории» стрелка уходит по кругу на «Баг».
    expect(activeLabel(list)).toBe('Баг');
  });

  it('selects with Enter and Space and reports closing', async () => {
    const onChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Select
        embedded
        searchable={false}
        aria-label="Тип"
        options={types}
        value="task"
        onChange={onChange}
        onOpenChange={onOpenChange}
      />,
    );

    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('bug');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    // Значение управляемое и осталось «Задачей», активный — «Баг»: две стрелки
    // вверх — «История».
    await userEvent.keyboard('{ArrowUp}{ArrowUp} ');
    expect(onChange).toHaveBeenLastCalledWith('story');
  });

  it('reports closing on Escape', async () => {
    const onOpenChange = vi.fn();
    render(
      <Select
        embedded
        searchable={false}
        aria-label="Тип"
        options={types}
        value="task"
        onOpenChange={onOpenChange}
      />,
    );

    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  // В поповере фокус до щелчка мог стоять на панели: щелчок по пункту обязан
  // вернуть клавиатуру списку, а не оставить её снаружи.
  it('takes focus back on a press inside the list', () => {
    render(
      <>
        <button type="button">снаружи</button>
        <Select embedded searchable={false} aria-label="Тип" options={types} value="task" />
      </>,
    );
    const list = screen.getByRole('listbox', { name: 'Тип' });
    screen.getByRole('button', { name: 'снаружи' }).focus();

    fireEvent.mouseDown(screen.getByRole('option', { name: 'Баг' }));

    expect(list).toHaveFocus();
  });

  it('keeps a disabled list out of the tab order and without autofocus', () => {
    render(
      <Select embedded searchable={false} disabled aria-label="Тип" options={types} value="task" />,
    );
    const list = screen.getByRole('listbox', { name: 'Тип' });

    expect(list).not.toHaveAttribute('tabindex');
    expect(list).toHaveAttribute('aria-disabled', 'true');
    expect(list).not.toHaveFocus();

    fireEvent.mouseDown(screen.getByRole('option', { name: 'Баг' }));
    expect(list).not.toHaveFocus();
  });

  it('keeps the search line by default', () => {
    render(<Select embedded aria-label="Тип" options={types} value="task" />);

    expect(screen.getByRole('combobox', { name: 'Тип' })).toHaveFocus();
    expect(screen.getByRole('listbox')).not.toHaveAttribute('tabindex');
  });
});
