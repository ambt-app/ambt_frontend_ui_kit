import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type SelectOption, selectClassNames, selectionClassNames } from '../../../core';
import { Popover } from '../../Popover';
import { Select } from '../Select';

/**
 * Строки пикера K-17 (`optionStyle: 'picker'`, ADR-063 р. 5): точка выбранного
 * слева, иконка потребителя, ключ задачи, отбивка группы, строка состояния. От
 * 768 погашенный пункт на месте с причиной второй строкой; в листе невыбираемых
 * пунктов нет, а пояснение — только описанием пункта.
 */

const types: SelectOption[] = [
  { value: 'epic', label: 'Эпик', disabled: true, hint: 'У задачи 3 подзадачи' },
  { value: 'story', label: 'История' },
  { value: 'task', label: 'Задача' },
  { value: 'sub', label: 'Подзадача', hint: 'Эпик DEV-3 будет снят', hintTone: 'warn' },
];

const epics: SelectOption[] = [
  { value: '', label: 'Без эпика' },
  { value: 'dev-3', label: 'Онбординг новых команд', keyLabel: 'DEV-3', separatorBefore: true },
  { value: 'dev-7', label: 'Переезд на новый кластер', keyLabel: 'DEV-7' },
];

const icon = (option: SelectOption) =>
  option.value ? <svg data-testid={`icon-${option.value}`} aria-hidden="true" /> : null;

const optionByName = (name: string): HTMLElement => screen.getByRole('option', { name });

const makeAnchor = (): HTMLButtonElement => {
  const anchor = document.createElement('button');
  anchor.type = 'button';
  anchor.textContent = 'Тип';
  document.body.append(anchor);
  return anchor;
};

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('Select picker rows (react)', () => {
  it('puts the selection column first, the dot only into the selected row and no mark', () => {
    render(
      <Select
        embedded
        aria-label="Тип"
        optionStyle="picker"
        options={types}
        value="task"
        renderOptionIcon={icon}
      />,
    );

    const task = optionByName('Задача');
    const story = optionByName('История');

    expect([...task.children].map((child) => child.className)).toEqual([
      selectionClassNames.slot,
      selectClassNames.optionIcon,
      selectClassNames.optionText,
    ]);
    expect(task.querySelector(`.${selectionClassNames.dot}`)).not.toBeNull();
    expect(story.querySelector(`.${selectionClassNames.slot}`)).toBeEmptyDOMElement();
    expect(task.querySelector(`.${selectClassNames.optionMark}`)).toBeNull();
    expect(screen.getByRole('listbox')).toHaveClass(selectClassNames.listPicker);
  });

  // Пункт без иконки («Без эпика») места под неё не держит: подпись у точки.
  it('leaves out the icon slot when the render gives nothing', () => {
    render(
      <Select
        embedded
        aria-label="Эпик"
        optionStyle="picker"
        options={epics}
        renderOptionIcon={icon}
      />,
    );

    expect(optionByName('Без эпика').querySelector(`.${selectClassNames.optionIcon}`)).toBeNull();
    expect(screen.getByTestId('icon-dev-3').parentElement).toHaveClass(selectClassNames.optionIcon);
  });

  // Ключ — моно перед названием. Между ними пробел нулевой ширины: зазор даёт
  // поле ключа, а пробел нужен имени пункта. jsdom-имя (dom-accessibility-api)
  // пробел в отдельном узле теряет, браузер — нет, поэтому здесь проверка по
  // тексту пункта.
  it('sets the task key before the title with a space between them', () => {
    render(<Select embedded aria-label="Эпик" optionStyle="picker" options={epics} />);

    const option = document.getElementById(
      `${screen.getByRole('listbox').id.replace(/-listbox$/, '')}-option-dev-3`,
    ) as HTMLElement;
    const key = option.querySelector(`.${selectClassNames.optionKey}`);

    expect(key?.textContent).toBe('DEV-3 ');
    expect(key?.querySelector(`.${selectClassNames.optionKeyGap}`)?.textContent).toBe(' ');
    expect(option.querySelector(`.${selectClassNames.optionLabel}`)?.textContent).toBe(
      'DEV-3 Онбординг новых команд',
    );
  });

  // Локальный поиск находит строку по ключу, который на ней написан.
  it('finds a row by its task key with the local search', async () => {
    const user = userEvent.setup();
    render(<Select embedded aria-label="Эпик" optionStyle="picker" options={epics} />);

    await user.type(screen.getByRole('combobox', { name: 'Эпик' }), 'dev-3 онб');

    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(document.querySelector('[id$="-option-dev-3"]')).not.toBeNull();
  });

  it('separates a group by a node without a role before the option', () => {
    render(<Select embedded aria-label="Эпик" optionStyle="picker" options={epics} />);

    const listbox = screen.getByRole('listbox');
    const separator = listbox.querySelector(`[id$="-option-dev-3"]`)?.previousElementSibling;

    expect(separator).toHaveClass(selectClassNames.optionSeparator);
    expect(separator).toHaveAttribute('aria-hidden', 'true');
    expect(separator?.getAttribute('role')).toBeNull();
    expect(listbox.querySelectorAll(`.${selectClassNames.optionSeparator}`)).toHaveLength(1);
  });

  // От 768: пояснение видно второй строкой, но это описание, а не часть имени.
  it('describes the row by its hint and keeps the visible hint out of the name', () => {
    render(<Select embedded aria-label="Тип" optionStyle="picker" options={types} />);

    const sub = optionByName('Подзадача');
    const hint = sub.querySelector(`.${selectClassNames.optionHint}`);

    expect(sub).toHaveAccessibleDescription('Эпик DEV-3 будет снят');
    expect(sub.getAttribute('aria-describedby')).toBe(hint?.id);
    expect(hint).toHaveAttribute('aria-hidden', 'true');
    expect(hint).toHaveClass(selectClassNames.optionHintWarn);
  });

  // У погашенного пункта пояснение — причина, а не предупреждение.
  it('keeps the disabled row in place with its reason in --sub', () => {
    render(<Select embedded aria-label="Тип" optionStyle="picker" options={types} />);

    const epic = optionByName('Эпик');

    expect(epic).toHaveAttribute('aria-disabled', 'true');
    expect(epic).toHaveAccessibleDescription('У задачи 3 подзадачи');
    expect(epic.querySelector(`.${selectClassNames.optionHintWarn}`)).toBeNull();
  });

  it('puts the status line under the list, outside of the listbox', () => {
    render(
      <Select
        embedded
        aria-label="Эпик"
        optionStyle="picker"
        options={epics}
        footer="Показаны первые 20 — уточните запрос"
      />,
    );

    const status = screen.getByRole('status');

    expect(status).toHaveTextContent('Показаны первые 20 — уточните запрос');
    expect(status).toHaveClass(selectClassNames.footer);
    expect(screen.getByRole('listbox').contains(status)).toBe(false);
  });

  // Без облика пикера — пункт 1.12: ни точки, ни ключа, ни отбивки, ни строки.
  it('ignores the picker fields without the picker style', () => {
    render(
      <Select
        embedded
        aria-label="Эпик"
        options={epics}
        footer="Показаны первые 20"
        renderOptionIcon={icon}
      />,
    );

    const option = optionByName('Онбординг новых команд');

    expect(document.querySelector(`.${selectionClassNames.slot}`)).toBeNull();
    expect(document.querySelector(`.${selectClassNames.optionSeparator}`)).toBeNull();
    expect(option.querySelector(`.${selectClassNames.optionKey}`)).toBeNull();
    expect(screen.queryByTestId('icon-dev-3')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('listbox')).not.toHaveClass(selectClassNames.listPicker);
  });

  it('draws the picker rows in the panel of a standalone select too', async () => {
    const user = userEvent.setup();
    render(
      <Select
        label="Тип"
        optionStyle="picker"
        presentation="panel"
        options={types}
        value="task"
        footer="Показаны первые 20"
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Тип' }));

    const dropdown = document.querySelector(`.${selectClassNames.dropdown}`) as HTMLElement;

    expect(optionByName('Задача').querySelector(`.${selectionClassNames.dot}`)).not.toBeNull();
    expect(optionByName('Эпик')).toHaveAttribute('aria-disabled', 'true');
    expect(within(dropdown).getByRole('status')).toHaveTextContent('Показаны первые 20');
  });
});

describe('Select picker rows in a sheet (react)', () => {
  // Лист поповера: строки 44 в одну строку, невыбираемых пунктов нет (K-17).
  it('leaves the unselectable rows out of the sheet of the popover', () => {
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={300}
        label="Тип"
        presentation="sheet"
        onClose={vi.fn()}
      >
        <Select embedded aria-label="Тип" optionStyle="picker" options={types} />
      </Popover>,
    );

    expect(screen.queryByRole('option', { name: 'Эпик' })).toBeNull();
    expect(screen.getAllByRole('option')).toHaveLength(3);
    // Пояснение пункта, который остался, читается описанием.
    expect(optionByName('Подзадача')).toHaveAccessibleDescription('Эпик DEV-3 будет снят');
  });

  it('keeps the unselectable rows in the panel of the popover', () => {
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={300}
        label="Тип"
        presentation="panel"
        onClose={vi.fn()}
      >
        <Select embedded aria-label="Тип" optionStyle="picker" options={types} />
      </Popover>,
    );

    expect(optionByName('Эпик')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  // Без облика пикера лист выводит и погашенные пункты — как в 1.12.
  it('keeps the disabled rows in the sheet without the picker style', () => {
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={300}
        label="Тип"
        presentation="sheet"
        onClose={vi.fn()}
      >
        <Select embedded aria-label="Тип" options={types} />
      </Popover>,
    );

    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  // Свой лист отдельного селекта — то же правило; клавиатура видит только
  // выведенные пункты.
  it('leaves the unselectable rows out of the own sheet of a standalone select', async () => {
    const user = userEvent.setup();
    render(<Select label="Тип" optionStyle="picker" presentation="sheet" options={types} />);

    await user.click(screen.getByRole('combobox', { name: 'Тип' }));

    expect(screen.queryByRole('option', { name: 'Эпик' })).toBeNull();
    // Пояснение «Подзадачи» остаётся описанием, в имя оно не входит.
    expect(screen.getAllByRole('option')).toHaveLength(3);
    for (const name of ['История', 'Задача', 'Подзадача']) {
      expect(optionByName(name)).toBeInTheDocument();
    }
  });

  // Смена панель / лист у открытого поповера (поворот, граница 768) отбрасывает
  // невыбираемые пункты — активный пункт клавиатуры остаётся тем же, а не
  // съезжает на соседнюю строку по номеру.
  it('keeps the active row by its value when the popover turns into a sheet', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const anchor = makeAnchor();
    const Picker = ({ presentation }: { presentation: 'panel' | 'sheet' }) => (
      <Popover
        open
        anchor={anchor}
        width={300}
        label="Тип"
        presentation={presentation}
        onClose={vi.fn()}
      >
        <Select
          embedded
          aria-label="Тип"
          optionStyle="picker"
          options={types}
          onChange={onChange}
        />
      </Popover>
    );
    const { rerender } = render(<Picker presentation="panel" />);
    const search = screen.getByRole('combobox', { name: 'Тип' });
    search.focus();
    await user.keyboard('{ArrowDown}');
    expect(search.getAttribute('aria-activedescendant')).toBe(optionByName('Задача').id);

    rerender(<Picker presentation="sheet" />);

    expect(screen.queryByRole('option', { name: 'Эпик' })).toBeNull();
    const active = screen.getByRole('combobox', { name: 'Тип' });
    expect(active.getAttribute('aria-activedescendant')).toBe(optionByName('Задача').id);
    active.focus();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('task');
  });

  // Все пункты невыбираемые — в листе пусто, и об этом говорит `emptyText`.
  it('shows the empty text when every row of the sheet is unselectable', () => {
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={300}
        label="Тип"
        presentation="sheet"
        onClose={vi.fn()}
      >
        <Select
          embedded
          aria-label="Тип"
          optionStyle="picker"
          emptyText="Ничего не нашли"
          options={[{ value: 'epic', label: 'Эпик', disabled: true, hint: 'Нельзя' }]}
        />
      </Popover>,
    );

    expect(screen.queryByRole('option')).toBeNull();
    expect(within(screen.getByRole('listbox')).getByRole('status')).toHaveTextContent(
      'Ничего не нашли',
    );
  });
});
