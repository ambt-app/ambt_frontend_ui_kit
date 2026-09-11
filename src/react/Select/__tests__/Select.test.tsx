import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { selectClassNames } from '../../../core';
// Chip снят с публичного API кита, поэтому классы берём из модуля напрямую.
import { chipClassNames } from '../../../core/Chip';
import { Drawer } from '../../Drawer/Drawer';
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

/** Исполнители поповера карточки: инициалы слева, мета «текущий» справа (прототип :1152, :1154). */
const assignees = [
  { value: 'none', label: 'Не назначен' },
  { value: 'ip', label: 'Иван Петров', initials: 'ИП' },
  { value: 'ms', label: 'Мария Смирнова', initials: 'МС', meta: 'текущий' },
];

describe('Select embedded', () => {
  it('renders only the search and the listbox in place, with no field, label or portal', () => {
    const { container } = render(
      <Select embedded label="Исполнитель" aria-label="Исполнитель" options={assignees} />,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(selectClassNames.root, selectClassNames.embedded);
    expect(root).not.toHaveAttribute('aria-label');
    expect(container.contains(screen.getByRole('listbox'))).toBe(true);
    expect(container.querySelector(`.${selectClassNames.field}`)).toBeNull();
    expect(container.querySelector('label')).toBeNull();
    expect(document.body.querySelector(`.${selectClassNames.dropdown}`)).toBeNull();

    const search = screen.getByRole('combobox', { name: 'Исполнитель' });
    expect(search.tagName).toBe('INPUT');
    expect(search).toHaveAttribute('aria-expanded', 'true');
  });

  it('focuses the search on mount', () => {
    render(<Select embedded aria-label="Исполнитель" options={assignees} />);

    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('stays open after a single pick and only reports closing', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <Select
        embedded
        aria-label="Исполнитель"
        options={assignees}
        onChange={onChange}
        onOpenChange={onOpenChange}
      />,
    );

    await user.click(screen.getByRole('option', { name: 'Иван Петров' }));

    expect(onChange).toHaveBeenCalledWith('ip');
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  // Прототип: Enter берёт первый пункт отфильтрованного списка (:2654, :2695).
  it('picks the first option on Enter after typing, not the current value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Select embedded aria-label="Список" options={options} value="3" onChange={onChange} />);

    await user.type(screen.getByRole('combobox'), 'Opt{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('1');

    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('2');
  });

  it('marks the keyboard option apart from the current value, without the ● mark', () => {
    render(<Select embedded aria-label="Список" options={options} value="2" />);

    const first = screen.getByRole('option', { name: 'Option 1' });
    const current = screen.getByRole('option', { name: 'Option 2' });
    expect(first).toHaveClass(selectClassNames.optionActive);
    expect(first).not.toHaveClass(selectClassNames.optionSelected);
    expect(current).toHaveClass(selectClassNames.optionSelected);
    expect(current).not.toHaveClass(selectClassNames.optionActive);
    expect(current.querySelector(`.${selectClassNames.optionMark}`)).toBeNull();
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-activedescendant', first.id);
  });

  // Щелчок мимо, прокрутка и Esc на документе — забота поповера-контейнера.
  it('leaves outside clicks, page scroll and document Escape to the container', () => {
    const onOpenChange = vi.fn();

    render(<Select embedded aria-label="Список" options={options} onOpenChange={onOpenChange} />);

    fireEvent.mouseDown(document.body);
    act(() => {
      document.dispatchEvent(new Event('scroll'));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    });

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('closes the container on Escape in the search and marks the key handled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const handled: boolean[] = [];
    const spy = (event: KeyboardEvent) => handled.push(event.defaultPrevented);
    document.addEventListener('keydown', spy);

    render(<Select embedded aria-label="Список" options={options} onOpenChange={onOpenChange} />);
    await user.keyboard('{Escape}');

    document.removeEventListener('keydown', spy);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(handled).toEqual([true]);
  });

  it('shows emptyText when nothing matches', async () => {
    const user = userEvent.setup();

    render(<Select embedded aria-label="Метка" options={options} emptyText="Меток пока нет" />);
    await user.type(screen.getByRole('combobox'), 'zzz');

    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Меток пока нет');
  });

  it('renders initials on the left and meta on the right of an option', () => {
    render(<Select embedded aria-label="Исполнитель" options={assignees} />);

    const option = screen.getByRole('option', { name: /Мария Смирнова/ });
    const initials = option.querySelector(`.${selectClassNames.optionInitials}`);
    const meta = option.querySelector(`.${selectClassNames.optionMeta}`);
    expect(initials).toHaveTextContent('МС');
    expect(initials).toHaveAttribute('aria-hidden', 'true');
    expect(meta).toHaveTextContent('текущий');
    expect(option.firstElementChild).toBe(initials);
    expect(option.lastElementChild).toBe(meta);

    const none = screen.getByRole('option', { name: 'Не назначен' });
    expect(none.querySelector(`.${selectClassNames.optionInitials}`)).toBeNull();
  });
});

/**
 * Esc при открытом списке закрывает список, а не шторку. Слушатель шторки висит
 * на документе с монтирования, то есть раньше списка; дойти до него Esc должен
 * уже обработанным, куда бы ни ушёл фокус.
 */
describe('Select Escape inside a drawer', () => {
  const renderInDrawer = (select: React.ReactNode) => {
    const onClose = vi.fn();
    render(
      <Drawer open title="Задача" closeLabel="Закрыть" onClose={onClose}>
        {select}
      </Drawer>,
    );
    return onClose;
  };

  it('keeps the drawer open when focus sits on a multi option', async () => {
    const user = userEvent.setup();
    const onClose = renderInDrawer(<Select label="Метки" variant="multi" options={options} />);

    await user.click(screen.getByRole('combobox'));
    const option = screen.getByRole('option', { name: 'Option 2' });
    await user.click(option);
    expect(option).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the drawer open when focus fell to the body', async () => {
    const user = userEvent.setup();
    const onClose = renderInDrawer(<Select label="Доска" variant="search" options={options} />);

    await user.type(screen.getByRole('combobox'), 'zzz');
    // Щелчок по «пусто» уносит фокус из поля на body: обработчик поля молчит.
    await user.click(screen.getByRole('status'));
    expect(document.body).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('Select compact', () => {
  const statuses = [
    { value: 'backlog', label: 'Бэклог' },
    { value: 'doing', label: 'В работе' },
  ];

  it('renders the compact field with the ▾ glyph and names the combobox by aria-label', () => {
    const { container } = render(
      <Select size="compact" aria-label="Статус" options={statuses} value="doing" />,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(selectClassNames.compact);
    expect(root).not.toHaveAttribute('aria-label');

    const combobox = screen.getByRole('combobox', { name: 'Статус' });
    expect(combobox).toHaveTextContent('В работе');
    const icon = combobox.querySelector(`.${selectClassNames.icon}`);
    expect(icon).toHaveTextContent('▾');
    expect(icon?.querySelector('svg')).toBeNull();
  });

  it('marks the compact panel so it can grow to its options', async () => {
    const user = userEvent.setup();

    render(<Select size="compact" aria-label="Статус" options={statuses} />);
    await user.click(screen.getByRole('combobox'));

    const panel = document.body.querySelector(`.${selectClassNames.dropdown}`);
    expect(panel).toHaveClass(selectClassNames.dropdownCompact);
  });

  it('keeps the icon chevron and no compact modifier at the default size', () => {
    const { container } = render(<Select aria-label="Город" options={options} />);

    expect(container.firstElementChild).not.toHaveClass(selectClassNames.compact);
    const combobox = screen.getByRole('combobox', { name: 'Город' });
    expect(combobox.querySelector(`.${selectClassNames.icon} svg`)).not.toBeNull();
  });
});
