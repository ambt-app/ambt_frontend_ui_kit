import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { selectClassNames } from '../../../core';
// Chip снят с публичного API кита, поэтому классы берём из модуля напрямую.
import { chipClassNames } from '../../../core/Chip';
import { Select } from '../Select';

const options = [
  { value: '1', label: 'Option 1' },
  { value: '2', label: 'Option 2' },
  { value: '3', label: 'Option 3' },
];

/** Опции нового языка: свотч, пояснение и метка выбранного. */
const styleOptions = [
  { value: 'tool', label: 'Верстак', hint: 'плоскость, тонкие линии', swatch: '#2F7D46' },
  { value: 'glass', label: 'Линза', hint: 'мягкое стекло, округлость', swatch: '#527A8A' },
];

describe('Select', () => {
  it('opens and selects a single option', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Select label="City" options={options} onChange={onChange} />);

    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Option 2' }));
    expect(onChange).toHaveBeenCalledWith('2');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByText('Option 2')).toBeInTheDocument();
  });

  it('supports multi select with chips', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select
        label="Tags"
        variant="multi"
        options={options}
        defaultValue={['1']}
        defaultOpen
        onChange={onChange}
      />,
    );

    expect(screen.getAllByText('Option 1').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('option', { name: 'Option 2' }));
    expect(onChange).toHaveBeenCalledWith(['1', '2']);
  });

  it('filters options in search variant', async () => {
    const user = userEvent.setup();

    render(<Select label="Find" variant="search" options={options} />);

    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.type(input, '2');

    expect(screen.getByRole('option', { name: 'Option 2' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Option 1' })).not.toBeInTheDocument();
  });

  it('shows empty state when local search filter yields nothing', async () => {
    const user = userEvent.setup();

    render(<Select label="Find" variant="search" options={options} />);

    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.type(input, 'zzzz');

    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('No options');
  });

  it('shows empty state for empty options and respects emptyText', () => {
    render(
      <Select
        label="Find"
        variant="search"
        options={[]}
        searchValue="query"
        onSearchChange={vi.fn()}
        emptyText="Nothing found"
        defaultOpen
      />,
    );

    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Nothing found');
  });

  it('fires onSearchChange and keeps controlled searchValue', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();

    const { rerender } = render(
      <Select
        label="Find"
        variant="search"
        options={options}
        searchValue=""
        onSearchChange={onSearchChange}
        defaultOpen
      />,
    );

    const input = screen.getByRole('combobox');
    await user.type(input, 'ab');
    expect(onSearchChange).toHaveBeenCalledWith('a');
    expect(onSearchChange).toHaveBeenCalledWith('b');

    rerender(
      <Select
        label="Find"
        variant="search"
        options={options}
        searchValue="ab"
        onSearchChange={onSearchChange}
        defaultOpen
      />,
    );
    expect(input).toHaveValue('ab');
  });

  it('does not client-filter when search is controlled (async mode)', async () => {
    const user = userEvent.setup();

    render(
      <Select
        label="Find"
        variant="search"
        options={options}
        searchValue="zzzz"
        onSearchChange={vi.fn()}
        defaultOpen
      />,
    );

    // Родитель отдал полный список — локально не режем по query.
    expect(screen.getByRole('option', { name: 'Option 1' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 2' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 3' })).toBeInTheDocument();

    await user.click(screen.getByRole('combobox'));
  });

  it('does not client-filter when only onSearchChange is provided', () => {
    render(
      <Select
        label="Find"
        variant="multi-search"
        options={options}
        onSearchChange={vi.fn()}
        defaultOpen
        defaultSearchValue="no-match"
      />,
    );

    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('clears search via onSearchChange when closed', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <Select
        label="Find"
        variant="search"
        options={options}
        searchValue="opt"
        onSearchChange={onSearchChange}
        open
        onOpenChange={onOpenChange}
      />,
    );

    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSearchChange).toHaveBeenCalledWith('');
  });

  it('reopens search listbox on input click after Escape (focus already in input)', async () => {
    const user = userEvent.setup();

    render(<Select label="Find" variant="search" options={options} defaultOpen />);

    const input = screen.getByRole('combobox');
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Фокус остаётся в input → onFocus не сработает; reopen через onClick.
    await user.click(input);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  // Чип неинтерактивен: в прототипе у него нет крестика, зато есть точка
  // состояния, а снимается выбор пунктом в панели.
  it('renders multi chips as plain marks without a dismiss button', () => {
    const { container } = render(
      <Select label="Tags" variant="multi" options={options} defaultValue={['1', '2']} />,
    );

    expect(screen.queryByRole('button', { name: 'Remove Option 1' })).not.toBeInTheDocument();
    expect(container.querySelectorAll(`.${chipClassNames.dismiss}`)).toHaveLength(0);
    expect(container.querySelectorAll(`.${chipClassNames.dot}`).length).toBeGreaterThan(0);
  });

  // Плейсхолдер гасят только чипы: у одиночного search открытие панели уносит
  // выбранное значение в пустой запрос, и без подсказки поле остаётся голым.
  it('keeps the placeholder of a single search with a value selected', async () => {
    const user = userEvent.setup();

    render(<Select label="City" variant="search" options={options} defaultValue="1" />);

    const input = screen.getByRole('combobox');
    expect(input).toHaveAttribute('placeholder', 'Search...');

    await user.click(input);

    expect(input).toHaveAttribute('placeholder', 'Search...');
  });

  it('keeps chips in the field when a multi-search opens', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select
        label="Tags"
        variant="multi-search"
        options={options}
        defaultValue={['1', '2']}
        onChange={onChange}
      />,
    );

    expect(screen.getAllByText('Option 1').length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();

    await user.click(screen.getByRole('combobox'));
    // Строка поиска приезжает к чипам, а не вместо них: выбранное видно и с
    // открытой панелью. Плейсхолдер у неё при этом снят — его роль играют чипы.
    const input = screen.getByRole('combobox');
    expect(input).toHaveAttribute('placeholder', '');
    expect(screen.getAllByText('Option 1').length).toBeGreaterThan(0);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.type(input, '3');
    expect(screen.getByRole('option', { name: 'Option 3' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Option 1' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Option 3' }));
    expect(onChange).toHaveBeenCalledWith(['1', '2', '3']);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('shows error state', () => {
    render(<Select label="City" options={options} error="Required" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Required');
    expect(screen.getByRole('combobox').closest(`.${selectClassNames.root}`)).toHaveClass(
      selectClassNames.error,
    );
  });

  it('renders swatch, hint and the selected mark in the listbox', async () => {
    const user = userEvent.setup();

    render(<Select label="Стилистика" options={styleOptions} defaultValue="tool" />);

    await user.click(screen.getByRole('combobox'));

    const selected = screen.getByRole('option', { name: /Верстак/ });
    expect(selected).toHaveClass(selectClassNames.optionSelected);
    expect(selected.textContent).toContain('плоскость, тонкие линии');
    expect(selected.querySelector(`.${selectClassNames.optionMark}`)).not.toBeNull();
    expect(selected.querySelector(`.${selectClassNames.swatch}`)).not.toBeNull();

    const other = screen.getByRole('option', { name: /Линза/ });
    expect(other).not.toHaveClass(selectClassNames.optionSelected);
    expect(other.querySelector(`.${selectClassNames.optionMark}`)).toBeNull();
  });

  it('shows the swatch of the selected option in the field', async () => {
    const user = userEvent.setup();

    render(<Select label="Стилистика" options={styleOptions} defaultValue="glass" />);

    const field = screen.getByRole('combobox');
    expect(field.querySelector(`.${selectClassNames.swatch}`)).not.toBeNull();

    // Опции без свотча поле не подкрашивают.
    await user.click(field);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('renders the listbox outside the select root so the card cannot clip it', async () => {
    const user = userEvent.setup();

    const { container } = render(<Select label="City" options={options} />);

    await user.click(screen.getByRole('combobox'));

    const listbox = screen.getByRole('listbox');
    expect(container.contains(listbox)).toBe(false);
    expect(document.body.contains(listbox)).toBe(true);
  });

  /**
   * Прокрутка обязана жить на внутреннем списке: скроллбар панели рисуется
   * прямоугольником по её border-box и радиус --rc его не режет — полоса
   * вылезала за скруглённый угол. Разметку проверяем здесь, потому что в jsdom
   * нет ни радиусов, ни скроллбаров.
   */
  it('keeps the scrollable list inside the panel, not on the panel itself', async () => {
    const user = userEvent.setup();

    render(<Select label="City" options={options} />);
    await user.click(screen.getByRole('combobox'));

    const listbox = screen.getByRole('listbox');
    const panel = document.body.querySelector(`.${selectClassNames.dropdown}`);
    expect(panel).not.toBeNull();
    expect(listbox).not.toBe(panel);
    expect(listbox.className).toBe(selectClassNames.list);
    expect(panel?.contains(listbox)).toBe(true);
  });

  it('closes on page scroll: the panel is pinned to viewport coordinates', async () => {
    const user = userEvent.setup();

    render(<Select label="City" options={options} />);

    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    // Прокрутка страницы, а не самой панели: слушатель висит на window в capture.
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('keeps the listbox inside the dialog it was opened from', async () => {
    const user = userEvent.setup();

    // Модалка потребителя открывается через showModal() и уезжает в верхний слой.
    // Панель, портированная в body, оказалась бы вне диалога — то есть инертной:
    // в DOM есть, на экране нет, клик уходит в диалог.
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.appendChild(dialog);

    render(<Select label="City" options={options} />, { container: dialog });

    await user.click(screen.getByRole('combobox'));

    const listbox = document.querySelector('[role="listbox"]');
    expect(listbox).not.toBeNull();
    expect(dialog.contains(listbox as Node)).toBe(true);

    dialog.remove();
  });
});
