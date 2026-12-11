import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { h } from 'vue';
import { type SelectOption, selectClassNames, selectionClassNames } from '../../../core';
import Popover from '../../Popover/Popover.vue';
import Select from '../Select.vue';

/**
 * Строки пикера K-17 (`optionStyle: 'picker'`, ADR-063 р. 5) — как в React-адаптере:
 * точка выбранного слева, иконка из слота `#option-icon`, ключ задачи, отбивка
 * группы, строка состояния; в листе невыбираемых пунктов нет.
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

/** Иконка из слота: у пункта без значения («Без эпика») — `v-if` даёт комментарий. */
const iconSlot = ({ option }: { option: SelectOption }) =>
  option.value ? h('svg', { 'data-test': `icon-${option.value}`, 'aria-hidden': 'true' }) : null;

const optionOf = (value: string): HTMLElement =>
  document.querySelector(`[role="option"][id$="-option-${value}"]`) as HTMLElement;

const makeAnchor = (): HTMLButtonElement => {
  const anchor = document.createElement('button');
  anchor.type = 'button';
  anchor.textContent = 'Тип';
  document.body.append(anchor);
  return anchor;
};

const mountInPopover = async (
  presentation: 'panel' | 'sheet',
  selectProps: { options: SelectOption[]; optionStyle?: 'picker'; emptyText?: string },
) => {
  mount(Popover, {
    props: { open: true, anchor: makeAnchor(), width: 300, label: 'Тип', presentation },
    slots: { default: () => h(Select, { embedded: true, 'aria-label': 'Тип', ...selectProps }) },
    attachTo: document.body,
  });
  await flushPromises();
};

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = '';
});

describe('Select picker rows (vue)', () => {
  it('puts the selection column first, the dot only into the selected row and no mark', () => {
    mount(Select, {
      props: {
        embedded: true,
        'aria-label': 'Тип',
        optionStyle: 'picker',
        options: types,
        modelValue: 'task',
      },
      slots: { 'option-icon': iconSlot },
      attachTo: document.body,
    });

    const task = optionOf('task');

    expect([...task.children].map((child) => child.className)).toEqual([
      selectionClassNames.slot,
      selectClassNames.optionIcon,
      selectClassNames.optionText,
    ]);
    expect(task.querySelector(`.${selectionClassNames.dot}`)).not.toBeNull();
    expect(optionOf('story').querySelector(`.${selectionClassNames.slot}`)?.children).toHaveLength(
      0,
    );
    expect(task.querySelector(`.${selectClassNames.optionMark}`)).toBeNull();
    expect(document.querySelector('[role="listbox"]')?.classList).toContain(
      selectClassNames.listPicker,
    );
  });

  it('leaves out the icon slot when the slot renders nothing', () => {
    mount(Select, {
      props: { embedded: true, 'aria-label': 'Эпик', optionStyle: 'picker', options: epics },
      slots: { 'option-icon': iconSlot },
      attachTo: document.body,
    });

    expect(optionOf('').querySelector(`.${selectClassNames.optionIcon}`)).toBeNull();
    expect(document.querySelector('[data-test="icon-dev-3"]')?.parentElement?.classList).toContain(
      selectClassNames.optionIcon,
    );
  });

  it('sets the task key before the title with a zero-width space between them', () => {
    mount(Select, {
      props: { embedded: true, 'aria-label': 'Эпик', optionStyle: 'picker', options: epics },
      attachTo: document.body,
    });

    const label = optionOf('dev-3').querySelector(`.${selectClassNames.optionLabel}`);

    expect(label?.textContent).toBe('DEV-3 Онбординг новых команд');
    expect(label?.querySelector(`.${selectClassNames.optionKey}`)?.textContent).toBe('DEV-3 ');
    expect(label?.querySelector(`.${selectClassNames.optionKeyGap}`)?.textContent).toBe(' ');
  });

  it('separates a group by a node without a role before the option', () => {
    mount(Select, {
      props: { embedded: true, 'aria-label': 'Эпик', optionStyle: 'picker', options: epics },
      attachTo: document.body,
    });

    const separator = optionOf('dev-3').previousElementSibling;

    expect(separator?.classList).toContain(selectClassNames.optionSeparator);
    expect(separator?.getAttribute('aria-hidden')).toBe('true');
    expect(separator?.getAttribute('role')).toBeNull();
    expect(document.querySelectorAll(`.${selectClassNames.optionSeparator}`)).toHaveLength(1);
  });

  it('describes the row by its hint and keeps the visible hint out of the name', () => {
    mount(Select, {
      props: { embedded: true, 'aria-label': 'Тип', optionStyle: 'picker', options: types },
      attachTo: document.body,
    });

    const sub = optionOf('sub');
    const hint = sub.querySelector(`.${selectClassNames.optionHint}`);
    const epic = optionOf('epic');

    expect(sub.getAttribute('aria-describedby')).toBe(hint?.id);
    expect(hint?.textContent?.trim()).toBe('Эпик DEV-3 будет снят');
    expect(hint?.getAttribute('aria-hidden')).toBe('true');
    expect(hint?.classList).toContain(selectClassNames.optionHintWarn);
    // У погашенного пункта пояснение — причина, а не предупреждение.
    expect(epic.getAttribute('aria-disabled')).toBe('true');
    expect(
      document.getElementById(epic.getAttribute('aria-describedby') ?? '')?.textContent?.trim(),
    ).toBe('У задачи 3 подзадачи');
    expect(epic.querySelector(`.${selectClassNames.optionHintWarn}`)).toBeNull();
  });

  it('puts the status line under the list, outside of the listbox', () => {
    mount(Select, {
      props: {
        embedded: true,
        'aria-label': 'Эпик',
        optionStyle: 'picker',
        options: epics,
        footer: 'Показаны первые 20 — уточните запрос',
      },
      attachTo: document.body,
    });

    const status = document.querySelector('[role="status"]');

    expect(status?.textContent).toBe('Показаны первые 20 — уточните запрос');
    expect(status?.classList).toContain(selectClassNames.footer);
    expect(document.querySelector('[role="listbox"]')?.contains(status as Node)).toBe(false);
  });

  // Без облика пикера — пункт 1.12: ни точки, ни ключа, ни отбивки, ни строки.
  it('ignores the picker fields without the picker style', () => {
    mount(Select, {
      props: { embedded: true, 'aria-label': 'Эпик', options: epics, footer: 'Показаны первые 20' },
      slots: { 'option-icon': iconSlot },
      attachTo: document.body,
    });

    expect(document.querySelector(`.${selectionClassNames.slot}`)).toBeNull();
    expect(document.querySelector(`.${selectClassNames.optionSeparator}`)).toBeNull();
    expect(document.querySelector(`.${selectClassNames.optionKey}`)).toBeNull();
    expect(document.querySelector('[data-test="icon-dev-3"]')).toBeNull();
    expect(document.querySelector('[role="status"]')).toBeNull();
    expect(optionOf('dev-3').querySelector(`.${selectClassNames.optionLabel}`)?.textContent).toBe(
      'Онбординг новых команд',
    );
  });
});

describe('Select picker rows in a sheet (vue)', () => {
  it('leaves the unselectable rows out of the sheet of the popover', async () => {
    await mountInPopover('sheet', { optionStyle: 'picker', options: types });

    expect(optionOf('epic')).toBeNull();
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(3);
    const sub = optionOf('sub');
    expect(
      document.getElementById(sub.getAttribute('aria-describedby') ?? '')?.textContent?.trim(),
    ).toBe('Эпик DEV-3 будет снят');
  });

  it('keeps the unselectable rows in the panel of the popover', async () => {
    await mountInPopover('panel', { optionStyle: 'picker', options: types });

    expect(optionOf('epic').getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(4);
  });

  it('keeps the disabled rows in the sheet without the picker style', async () => {
    await mountInPopover('sheet', { options: types });

    expect(document.querySelectorAll('[role="option"]')).toHaveLength(4);
  });

  it('leaves the unselectable rows out of the own sheet of a standalone select', async () => {
    mount(Select, {
      props: { label: 'Тип', optionStyle: 'picker', presentation: 'sheet', options: types },
      attachTo: document.body,
    });
    (document.querySelector('[role="combobox"]') as HTMLElement).click();
    await flushPromises();

    expect(optionOf('epic')).toBeNull();
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(3);
  });

  it('shows the empty text when every row of the sheet is unselectable', async () => {
    await mountInPopover('sheet', {
      optionStyle: 'picker',
      emptyText: 'Ничего не нашли',
      options: [{ value: 'epic', label: 'Эпик', disabled: true, hint: 'Нельзя' }],
    });

    expect(document.querySelector('[role="option"]')).toBeNull();
    expect(document.querySelector('[role="listbox"] [role="status"]')?.textContent?.trim()).toBe(
      'Ничего не нашли',
    );
  });
});

// NF-33.4 (ADR-093, р. 7): метка «Гость» — Badge neutral сразу за подписью, как в React.
describe('Select option badge (vue)', () => {
  it('puts a neutral badge right after the label and leaves other rows as they were', () => {
    mount(Select, {
      props: {
        embedded: true,
        'aria-label': 'Исполнитель',
        optionStyle: 'picker',
        options: [
          { value: 'am', label: 'А. Морозов', initials: 'АМ', badge: 'Гость', meta: 'текущий' },
          { value: 'kk', label: 'К. Кузнецова', initials: 'КК' },
        ],
      },
      attachTo: document.body,
    });

    const guest = optionOf('am');
    const line = guest.querySelector(`.${selectClassNames.optionLine}`) as HTMLElement;
    expect(line.firstElementChild?.classList).toContain(selectClassNames.optionLabel);
    expect(line.lastElementChild?.className).toContain('ambt-badge--neutral');
    expect(line.lastElementChild?.textContent?.trim()).toBe('Гость');
    expect(guest.querySelector(`.${selectClassNames.optionMeta}`)?.parentElement).toBe(guest);
    expect(optionOf('kk').querySelector(`.${selectClassNames.optionLine}`)).toBeNull();
    expect(optionOf('kk').querySelector('.ambt-badge')).toBeNull();
  });
});
