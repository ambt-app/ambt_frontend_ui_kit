import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { avatarClassNames, SELECT_DROPDOWN_VIEWPORT_MARGIN, selectClassNames } from '../../../core';
// Chip снят с публичного API кита, поэтому классы берём из модуля напрямую.
import { chipClassNames } from '../../../core/Chip';
import { Drawer } from '../../Drawer/Drawer';
import type { SelectProps } from '../model/types';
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

  // «Новая задача», поле «Приоритет» (TW-13.36…13.38): значок уровня перед подписью.
  describe('renderValueIcon', () => {
    const levels = [
      { value: 'none', label: 'Без приоритета' },
      { value: 'high', label: 'Высокий' },
      { value: 'low', label: 'Низкий' },
    ];
    const renderLevel = (option: { value: string }) =>
      option.value === 'none' ? null : <svg data-testid={`level-${option.value}`} />;

    it('draws the icon of the selected option before its label, hidden from the reader', () => {
      render(
        <Select
          label="Приоритет"
          options={levels}
          defaultValue="high"
          renderValueIcon={renderLevel}
        />,
      );

      const field = screen.getByRole('combobox', { name: 'Приоритет' });
      const slot = field.querySelector(`.${selectClassNames.valueIcon}`);
      expect(slot).not.toBeNull();
      expect(slot).toHaveAttribute('aria-hidden', 'true');
      expect(slot?.querySelector('[data-testid="level-high"]')).not.toBeNull();
      // Значок — перед подписью, имя поля — только подпись.
      expect(slot?.nextElementSibling).toHaveClass(selectClassNames.value);
      expect(field).toHaveTextContent('Высокий');
    });

    it('follows the value and leaves no slot when the consumer draws nothing', async () => {
      const user = userEvent.setup();
      render(
        <Select
          label="Приоритет"
          options={levels}
          defaultValue="high"
          renderValueIcon={renderLevel}
        />,
      );
      const field = screen.getByRole('combobox', { name: 'Приоритет' });

      await user.click(field);
      await user.click(screen.getByRole('option', { name: 'Низкий' }));
      expect(field.querySelector('[data-testid="level-low"]')).not.toBeNull();
      expect(field.querySelector('[data-testid="level-high"]')).toBeNull();

      await user.click(field);
      await user.click(screen.getByRole('option', { name: 'Без приоритета' }));
      expect(field.querySelector(`.${selectClassNames.valueIcon}`)).toBeNull();
    });

    it('draws nothing in the field without a value, and only in the field', async () => {
      const user = userEvent.setup();
      const renderValueIcon = vi.fn(renderLevel);
      render(<Select label="Приоритет" options={levels} renderValueIcon={renderValueIcon} />);

      const field = screen.getByRole('combobox', { name: 'Приоритет' });
      expect(field.querySelector(`.${selectClassNames.valueIcon}`)).toBeNull();
      expect(renderValueIcon).not.toHaveBeenCalled();
      // В списке значок не рисуется: там — `renderOptionIcon`.
      await user.click(field);
      expect(
        screen.getByRole('listbox').querySelector(`.${selectClassNames.valueIcon}`),
      ).toBeNull();
    });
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

/**
 * Поповер метки карточки: моно-подписи со счётчиком в мете (прототип :2650),
 * пункт-действие «Создать метку «…»» (:2651) и пункт «Без метки» (:2652).
 */
const labelOptions: SelectProps['options'] = [
  { value: 'import', label: 'импорт', mono: true, meta: '12' },
  { value: 'create', label: 'Создать метку «ui-kit»', tone: 'accent', meta: 'новая' },
  { value: 'none', label: 'Без метки', tone: 'muted' },
];

/** Подпись и мета пункта по порядку в списке. */
const optionParts = (index: number) => {
  const option = screen.getAllByRole('option')[index] as HTMLElement;
  return {
    option,
    label: option.querySelector(`.${selectClassNames.optionLabel}`) as HTMLElement,
    meta: option.querySelector(`.${selectClassNames.optionMeta}`),
  };
};

/** Прямоугольник для подмены геометрии: jsdom её не считает. */
const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    x: left,
    y: top,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  }) as DOMRect;

/**
 * Геометрия прокручиваемого списка: видимая зона `clientHeight`, пункты по
 * `optionHeight` друг под другом. Пункт едет вверх вместе с прокруткой, как в
 * браузере, — иначе довод до видимой зоны нечем проверить.
 */
const mockListGeometry = (list: HTMLElement, clientHeight: number, optionHeight: number) => {
  let scrollTop = 0;
  Object.defineProperty(list, 'scrollTop', {
    configurable: true,
    get: () => scrollTop,
    set: (next: number) => {
      scrollTop = next;
    },
  });
  Object.defineProperty(list, 'clientHeight', { configurable: true, get: () => clientHeight });
  list.getBoundingClientRect = () => rect(0, 0, 200, clientHeight);
  for (const [index, option] of Array.from(list.querySelectorAll('[role="option"]')).entries()) {
    option.getBoundingClientRect = () =>
      rect(0, index * optionHeight - scrollTop, 200, optionHeight);
  }
};

/**
 * Геометрия поля и панели. Естественная ширина панели — `naturalWidth`, пока
 * ширину не задал план: замер компактного поля её снимает. Функция — если
 * ширина пунктов меняется по ходу теста.
 */
const mockDropdownGeometry = (
  fieldLeft: number,
  fieldWidth: number,
  naturalWidth: number | (() => number),
) =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.classList.contains(selectClassNames.field)) {
      return rect(fieldLeft, 100, fieldWidth, 30);
    }
    if (this.classList.contains(selectClassNames.dropdown)) {
      const { width } = (this as HTMLElement).style;
      const natural = typeof naturalWidth === 'function' ? naturalWidth() : naturalWidth;
      return rect(0, 0, width ? Number.parseFloat(width) : natural, 80);
    }
    return rect(0, 0, 0, 0);
  });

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

  // Список на месте сам не прячется: без `onOpenChange` Esc не закрывает
  // никого, и помечать его нельзя. Пометку поповер-контейнер читает как
  // «обработано» и пропускает свой Esc — единственный выход из модальной
  // панели с клавиатуры.
  it('leaves the Escape unmarked when the close reaches nobody', async () => {
    const user = userEvent.setup();
    const handled: boolean[] = [];
    const spy = (event: KeyboardEvent) => handled.push(event.defaultPrevented);
    document.addEventListener('keydown', spy);

    render(<Select embedded aria-label="Список" options={options} />);
    await user.keyboard('{Escape}');

    document.removeEventListener('keydown', spy);
    expect(handled).toEqual([false]);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('shows emptyText when nothing matches', async () => {
    const user = userEvent.setup();

    render(<Select embedded aria-label="Метка" options={options} emptyText="Меток пока нет" />);
    await user.type(screen.getByRole('combobox'), 'zzz');

    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Меток пока нет');
  });

  // AMBT-481: фото в той же плашке 20, инициалы — откат при ошибке загрузки.
  it('renders an option photo in the Avatar and falls back to the initials', () => {
    render(
      <Select
        embedded
        aria-label="Исполнитель"
        options={[
          { value: 'ip', label: 'Иван Петров', initials: 'ИП', avatarSrc: '/a/ip.webp' },
          { value: 'np', label: 'Нет Фото', avatarSrc: '/a/np.webp' },
        ]}
      />,
    );

    const plate = screen
      .getByRole('option', { name: /Иван Петров/ })
      .querySelector(`.${avatarClassNames.root}`) as HTMLElement;
    const image = plate.querySelector('img') as HTMLImageElement;
    expect(image).toHaveAttribute('src', '/a/ip.webp');
    expect(plate).toHaveClass(avatarClassNames.size20);
    fireEvent.error(image);
    expect(plate.querySelector('img')).toBeNull();
    expect(plate).toHaveTextContent('ИП');
    // Фото без инициалов — плашка всё равно стоит.
    expect(
      screen
        .getByRole('option', { name: /Нет Фото/ })
        .querySelector(`.${avatarClassNames.root} img`),
    ).toHaveAttribute('src', '/a/np.webp');
  });

  it('renders initials as a kit Avatar on the left and meta on the right of an option', () => {
    render(<Select embedded aria-label="Исполнитель" options={assignees} />);

    const option = screen.getByRole('option', { name: /Мария Смирнова/ });
    const initials = option.querySelector(`.${avatarClassNames.root}`);
    const meta = option.querySelector(`.${selectClassNames.optionMeta}`);
    expect(initials).toHaveTextContent('МС');
    // Плашка 20 (9px) — та же, что на карточке канбана (прототип :492, :1152).
    expect(initials?.className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size20} ${avatarClassNames.primary}`,
    );
    expect(initials).toHaveAttribute('aria-hidden', 'true');
    expect(meta).toHaveTextContent('текущий');
    expect(option.firstElementChild).toBe(initials);
    expect(option.lastElementChild).toBe(meta);

    const none = screen.getByRole('option', { name: 'Не назначен' });
    expect(none.querySelector(`.${avatarClassNames.root}`)).toBeNull();
  });

  it('names the search by label when there is no aria-label', () => {
    render(<Select embedded label="Исполнитель" options={assignees} />);

    expect(screen.getByRole('combobox', { name: 'Исполнитель' })).toBeInTheDocument();
    expect(document.querySelector('label')).toBeNull();
  });

  // Мышь даёт только :hover (прототип :1151): рамка --accT остаётся у пункта клавиатуры.
  it('keeps the keyboard option when the mouse hovers another one', async () => {
    const user = userEvent.setup();

    render(<Select embedded aria-label="Список" options={options} />);
    const first = screen.getByRole('option', { name: 'Option 1' });
    const third = screen.getByRole('option', { name: 'Option 3' });
    await user.hover(third);

    expect(first).toHaveClass(selectClassNames.optionActive);
    expect(third).not.toHaveClass(selectClassNames.optionActive);
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-activedescendant', first.id);
  });

  it('keeps a multiple list open, reports no closing and marks every option', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <Select
        embedded
        variant="multi"
        aria-label="Метки"
        options={options}
        onChange={onChange}
        onOpenChange={onOpenChange}
      />,
    );
    await user.keyboard('{Enter}');
    await user.click(screen.getByRole('option', { name: 'Option 3' }));

    expect(onChange).toHaveBeenNthCalledWith(1, ['1']);
    expect(onChange).toHaveBeenNthCalledWith(2, ['1', '3']);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    const marks = screen
      .getAllByRole('option')
      .map((option) => option.querySelector(`.${selectClassNames.optionMark}`)?.textContent);
    expect(marks).toEqual(['●', '○', '●']);
  });

  // Выбор не уводит клавиатуру к началу: ядро бережёт активный пункт (current/restart).
  it('moves on from the same keyboard option after a pick', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select embedded variant="multi" aria-label="Метки" options={options} onChange={onChange} />,
    );
    await user.keyboard('{ArrowDown}{Enter}{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenNthCalledWith(1, ['2']);
    expect(onChange).toHaveBeenNthCalledWith(2, ['2', '3']);
  });

  // Встроенный прокручивает свой список: панели портала, от которой считает
  // отдельный селект, у него нет.
  it('scrolls its own list to the keyboard option', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 10 }, (_, index) => ({
      value: String(index + 1),
      label: `Option ${index + 1}`,
    }));

    render(<Select embedded aria-label="Список" options={many} />);
    const list = screen.getByRole('listbox');
    mockListGeometry(list, 100, 40);
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');

    // Шестой пункт (40 × 5 = 200) целиком в зоне высотой 100: 200 + 40 − 100.
    expect(list.scrollTop).toBe(140);
  });
});

describe('Select option tone and mono', () => {
  // Поповер метки (прототип :2650–:2652): тон и моно ложатся на подпись, мета — своя.
  it('tones and sets the mono face on the label of an embedded option', () => {
    render(<Select embedded aria-label="Метка" options={labelOptions} value="import" />);

    const mono = optionParts(0);
    expect(mono.label.className).toBe(
      `${selectClassNames.optionLabel} ${selectClassNames.optionLabelMono}`,
    );
    expect(mono.meta?.className).toBe(selectClassNames.optionMeta);
    expect(mono.meta).toHaveTextContent('12');

    const accent = optionParts(1);
    expect(accent.label.className).toBe(
      `${selectClassNames.optionLabel} ${selectClassNames.optionLabelAccent}`,
    );
    expect(accent.meta?.className).toBe(selectClassNames.optionMeta);

    const muted = optionParts(2);
    expect(muted.label.className).toBe(
      `${selectClassNames.optionLabel} ${selectClassNames.optionLabelMuted}`,
    );
  });

  // Текущий, клавиатурный и наведённый пункт тон не меняет: классы — на самом пункте.
  it('leaves the current and keyboard state on the option itself', () => {
    render(<Select embedded aria-label="Метка" options={labelOptions} value="none" />);

    const { option: first } = optionParts(0);
    const { option: current } = optionParts(2);
    expect(first).toHaveClass(selectClassNames.option, selectClassNames.optionActive);
    expect(current).toHaveClass(selectClassNames.option, selectClassNames.optionSelected);
    for (const option of screen.getAllByRole('option')) {
      expect(option.className).not.toContain('option-label--');
    }
  });

  // Плашка инициалов держит свои краски и гарнитуру и под тоном, и под моно.
  it('keeps the initials plate apart from the label tone and face', () => {
    render(
      <Select
        embedded
        aria-label="Исполнитель"
        options={[
          { value: 'ms', label: 'Мария Смирнова', initials: 'МС', tone: 'muted', mono: true },
        ]}
      />,
    );

    const { option, label } = optionParts(0);
    expect(option.querySelector(`.${avatarClassNames.root}`)?.className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size20} ${avatarClassNames.primary}`,
    );
    expect(label).toHaveClass(selectClassNames.optionLabelMuted, selectClassNames.optionLabelMono);
  });

  it('applies the same label classes in the standalone listbox', () => {
    render(<Select label="Метка" options={labelOptions} defaultOpen />);

    expect(optionParts(0).label).toHaveClass(selectClassNames.optionLabelMono);
    expect(optionParts(1).label).toHaveClass(selectClassNames.optionLabelAccent);
    expect(optionParts(2).label).toHaveClass(selectClassNames.optionLabelMuted);
  });
});

/**
 * Щелчок по пункту фокус с combobox не уводит: иначе набор, стрелки, Enter и Esc
 * переставали доходить до списка — у пункта своих обработчиков нет.
 */
describe('Select keeps focus on the combobox', () => {
  it('keeps focus on the search of an embedded list and lets the arrows go on', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select embedded variant="multi" aria-label="Метки" options={options} onChange={onChange} />,
    );
    const search = screen.getByRole('combobox');
    await user.click(screen.getByRole('option', { name: 'Option 3' }));

    expect(search).toHaveFocus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['3', '2']);
  });

  it('keeps focus on the field of a standalone multi select', async () => {
    const user = userEvent.setup();

    render(<Select label="Метки" variant="multi" options={options} />);
    const field = screen.getByRole('combobox');
    await user.click(field);
    await user.click(screen.getByRole('option', { name: 'Option 2' }));

    expect(field).toHaveFocus();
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
    // Мышью фокус на пункт больше не попадает (mousedown у списка отменён), но
    // программно или из режима обзора скринридера — может; capture — страховка.
    act(() => option.focus());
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

    const search = screen.getByRole('combobox');
    await user.type(search, 'zzz');
    expect(screen.getByRole('status')).toHaveTextContent('No options');
    // Фокус ушёл с поля на body при открытом списке — обработчик поля молчит.
    act(() => search.blur());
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

  // Поле уже любого пункта: панель растёт до самого широкого, а край прижимается
  // по её ширине — у правого края вьюпорта она не вылезает за него.
  it('grows the compact panel to its widest option inside the viewport', async () => {
    const user = userEvent.setup();
    mockDropdownGeometry(950, 80, 160);

    render(<Select size="compact" aria-label="Статус" options={statuses} />);
    await user.click(screen.getByRole('combobox'));

    const panel = document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.width).toBe('160px');
    expect(panel?.style.left).toBe(
      `${window.innerWidth - 160 - SELECT_DROPDOWN_VIEWPORT_MARGIN}px`,
    );
  });

  it('keeps the panel of a default field as wide as the field', async () => {
    const user = userEvent.setup();
    mockDropdownGeometry(200, 80, 160);

    render(<Select aria-label="Статус" options={statuses} />);
    await user.click(screen.getByRole('combobox'));

    const panel = document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.width).toBe('80px');
  });

  // Ширина прошлого плана на время замера снимается: иначе перезамер читал бы
  // её же, и панель навсегда осталась бы шириной первого замера.
  it('re-measures the natural width of the compact panel on resize', async () => {
    const user = userEvent.setup();
    let natural = 160;
    mockDropdownGeometry(200, 80, () => natural);

    render(<Select size="compact" aria-label="Статус" options={statuses} />);
    await user.click(screen.getByRole('combobox'));
    natural = 200;
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    const panel = document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.width).toBe('200px');
  });

  it('keeps the icon chevron and no compact modifier at the default size', () => {
    const { container } = render(<Select aria-label="Город" options={options} />);

    expect(container.firstElementChild).not.toHaveClass(selectClassNames.compact);
    const combobox = screen.getByRole('combobox', { name: 'Город' });
    expect(combobox.querySelector(`.${selectClassNames.icon} svg`)).not.toBeNull();
  });
});

// Тач-цель 44 ниже 768 (AMBT-117): саму высоту держит медиазапрос в стилях,
// здесь — только модификатор на корне и обычное поле во всём остальном.
// Список роли участника вики (WK-28.4, AMBT-147): поле 132 у правого края,
// панель 300 вровень с его правым краем.
describe('Select dropdown align and width', () => {
  const roles = [
    { value: 'reader', label: 'Читает', hint: 'Только чтение и история' },
    { value: 'editor', label: 'Правит', hint: 'Всё со страницами' },
  ];

  it('opens a wide panel aligned to the right edge of the field', async () => {
    const user = userEvent.setup();
    mockDropdownGeometry(600, 132, 132);

    render(
      <Select
        aria-label="Роль"
        options={roles}
        optionStyle="picker"
        dropdownWidth="wide"
        dropdownAlign="end"
      />,
    );
    await user.click(screen.getByRole('combobox'));

    const panel = document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.width).toBe('300px');
    expect(panel?.style.left).toBe(`${600 + 132 - 300}px`);
  });
});

describe('Select touch', () => {
  it('marks the root and keeps the default field and chevron', () => {
    const { container } = render(
      <Select size="touch" label="Роль" options={options} value={options[0]?.value} />,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(selectClassNames.touch);
    expect(root).not.toHaveClass(selectClassNames.compact);
    const combobox = screen.getByRole('combobox', { name: 'Роль' });
    expect(combobox.querySelector(`.${selectClassNames.icon} svg`)).not.toBeNull();
  });
});

describe('Select props contract', () => {
  // Проверяет vue-tsc --noEmit (pnpm typecheck): директива без ошибки под ней — тоже ошибка.
  it('requires a name where no label is drawn and keeps compact to the default variant', () => {
    const rejected = [
      // @ts-expect-error — у компактного поля подписи нет, имя даёт только aria-label
      <Select key="c" size="compact" options={options} />,
      // @ts-expect-error — встроенному списку нужно имя: aria-label или label
      <Select key="e" embedded options={options} />,
      // @ts-expect-error — компактным бывает только одиночный выбор без поиска
      <Select key="s" size="compact" variant="search" aria-label="Статус" options={options} />,
      // @ts-expect-error — тач-цель — высота поля, а у встроенного списка поля нет
      <Select key="t" embedded size="touch" aria-label="Роль" options={options} />,
    ];

    expect(rejected).toHaveLength(4);
  });

  it('warns in development when a compact field has no name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    // Обход типов — ровно тот случай, от которого страхует предупреждение: JS-потребитель.
    const props = { size: 'compact', options } as unknown as SelectProps;

    render(<Select {...props} />);

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('aria-label'));
  });
});
