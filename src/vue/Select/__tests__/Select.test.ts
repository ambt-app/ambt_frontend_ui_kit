import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import { selectClassNames } from '../../../core';
import Drawer from '../../Drawer/Drawer.vue';
import Select from '../Select.vue';

/**
 * Панель списка уезжает Teleport-ом в body, поэтому ни `wrapper.find`, ни
 * `wrapper.text()` её не видят: всё, что внутри listbox, ищем в документе.
 */
const listbox = () => document.body.querySelector('[role="listbox"]');
const optionEls = () => Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'));
const optionAt = (index = 0) => optionEls()[index] as HTMLElement;
const statusText = () => document.body.querySelector('[role="status"]')?.textContent?.trim();

/** Клик по пункту панели: у сырого узла нет обёртки VTU с её await-ом. */
const clickOption = async (index = 0) => {
  optionAt(index).click();
  await nextTick();
};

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
    const wrapper = mount(Select, {
      props: {
        label: 'City',
        options,
        open: false,
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
        'onUpdate:modelValue': (value: string | string[]) =>
          wrapper.setProps({ modelValue: value }),
      },
      attachTo: document.body,
    });

    await wrapper.get('[role="combobox"]').trigger('click');
    expect(listbox()).not.toBeNull();

    await clickOption();
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('1');
    wrapper.unmount();
  });

  it('supports multi default value chips', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi',
        options,
        defaultValue: ['1', '2'],
      },
    });

    expect(wrapper.text()).toContain('Option 1');
    expect(wrapper.text()).toContain('Option 2');
  });

  it('toggles multi selection when uncontrolled via defaultValue', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi' as const,
        options,
        defaultValue: ['1', '2'],
        defaultOpen: true,
      },
      attachTo: document.body,
    });

    expect(optionAt().getAttribute('aria-selected')).toBe('true');

    await clickOption();
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual(['2']);
    expect(optionAt().getAttribute('aria-selected')).toBe('false');
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  // Индикатор один и справа: чекбокса в опции больше нет, состояние несут
  // метка и `aria-selected`.
  it('marks multi options with a filled or hollow circle', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi' as const,
        options,
        defaultValue: ['1'],
        defaultOpen: true,
      },
      attachTo: document.body,
    });

    const marks = document.querySelectorAll(`.${selectClassNames.optionMark}`);

    expect(marks[0]?.textContent?.trim()).toBe('●');
    expect(marks[1]?.textContent?.trim()).toBe('○');
    expect(document.querySelector('.ambt-checkbox')).toBeNull();
    wrapper.unmount();
  });

  it('opens multi select when clicking a chip body', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi' as const,
        options,
        defaultValue: ['1', '2'],
      },
      attachTo: document.body,
    });

    await wrapper.get('.ambt-chip__label').trigger('click');
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  // Крестика у чипа больше нет: выбор снимается тем же пунктом в панели, что
  // его поставил — так это устроено в прототипе.
  it('drops a value through its option, not through a chip cross', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi' as const,
        options,
        defaultValue: ['1', '2'],
      },
      attachTo: document.body,
    });

    expect(wrapper.find('button[aria-label="Remove Option 1"]').exists()).toBe(false);

    await wrapper.get('[role="combobox"]').trigger('click');
    const option = listbox()?.querySelector('[role="option"]') as HTMLElement | null;
    option?.click();
    await nextTick();

    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual(['2']);
    wrapper.unmount();
  });

  it('shows chips when multi-search is closed and search when open', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        // as const: иначе circular inference через wrapper.setProps расширяет литерал до string.
        variant: 'multi-search' as const,
        options,
        defaultValue: ['1', '2'],
      },
      attachTo: document.body,
    });

    expect(wrapper.text()).toContain('Option 1');
    expect(wrapper.find('input').exists()).toBe(false);

    await wrapper.get('[role="combobox"]').trigger('click');
    expect(wrapper.find('input').exists()).toBe(true);
    expect(listbox()).not.toBeNull();

    await wrapper.get('input').setValue('3');
    expect(optionEls()).toHaveLength(1);
    expect(optionAt().textContent).toContain('Option 3');

    await clickOption();
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual(['1', '2', '3']);
    expect(listbox()).not.toBeNull();
    // Uncontrolled: выбранное значение видно в aria-selected после тоггла.
    expect(optionAt().getAttribute('aria-selected')).toBe('true');
    wrapper.unmount();
  });

  it('shows empty state when local search filter yields nothing', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        open: true,
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      },
      attachTo: document.body,
    });

    await wrapper.get('input').setValue('zzzz');
    expect(optionEls()).toHaveLength(0);
    expect(statusText()).toBe('No options');
    wrapper.unmount();
  });

  it('shows empty state for empty options and respects emptyText', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options: [],
        searchValue: 'query',
        emptyText: 'Nothing found',
        open: true,
        'onUpdate:searchValue': () => undefined,
      },
      attachTo: document.body,
    });

    expect(optionEls()).toHaveLength(0);
    expect(statusText()).toBe('Nothing found');
    wrapper.unmount();
  });

  it('emits update:searchValue and keeps controlled searchValue', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        searchValue: '',
        open: true,
        'onUpdate:searchValue': (value: string) => wrapper.setProps({ searchValue: value }),
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      },
      attachTo: document.body,
    });

    await wrapper.get('input').setValue('ab');
    expect(wrapper.emitted('update:searchValue')?.at(-1)?.[0]).toBe('ab');
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('ab');
    wrapper.unmount();
  });

  it('does not client-filter when searchValue is controlled', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        searchValue: 'zzzz',
        open: true,
        'onUpdate:searchValue': () => undefined,
      },
      attachTo: document.body,
    });

    expect(optionEls()).toHaveLength(3);
    wrapper.unmount();
  });

  it('clears search via update:searchValue when closed', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        searchValue: 'opt',
        open: true,
        'onUpdate:searchValue': (value: string) => wrapper.setProps({ searchValue: value }),
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      },
      attachTo: document.body,
    });

    await wrapper.get('input').trigger('keydown', { key: 'Escape' });
    expect(wrapper.emitted('update:open')?.at(-1)?.[0]).toBe(false);
    expect(wrapper.emitted('update:searchValue')?.at(-1)?.[0]).toBe('');
    wrapper.unmount();
  });

  it('does not emit close/clear on Escape while closed', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        searchValue: 'opt',
        open: false,
        'onUpdate:searchValue': (value: string) => wrapper.setProps({ searchValue: value }),
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      },
      attachTo: document.body,
    });

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:open')).toBeUndefined();
    expect(wrapper.emitted('update:searchValue')).toBeUndefined();
    wrapper.unmount();
  });

  it('resets active option when filtered list shrinks', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        defaultOpen: true,
        defaultSearchValue: '',
      },
      attachTo: document.body,
    });

    const input = wrapper.get('input');
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.setValue('Option 1');
    await input.trigger('keydown', { key: 'Enter' });

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('1');
    wrapper.unmount();
  });

  it('shows error state', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'City',
        options,
        error: 'Required',
      },
    });

    expect(wrapper.find('[role="alert"]').text()).toBe('Required');
    expect(wrapper.classes()).toContain(selectClassNames.error);
  });

  it('renders swatch, hint and the selected mark in the listbox', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Стилистика',
        options: styleOptions,
        defaultValue: 'tool',
        defaultOpen: true,
      },
      attachTo: document.body,
    });
    await nextTick();

    const selected = optionAt(0);
    const other = optionAt(1);
    expect(selected.className).toContain(selectClassNames.optionSelected);
    expect(selected.textContent).toContain('плоскость, тонкие линии');
    expect(selected.querySelector(`.${selectClassNames.optionMark}`)).not.toBeNull();
    expect(selected.querySelector(`.${selectClassNames.swatch}`)).not.toBeNull();

    expect(other.className).not.toContain(selectClassNames.optionSelected);
    expect(other.querySelector(`.${selectClassNames.optionMark}`)).toBeNull();
    wrapper.unmount();
  });

  it('shows the swatch of the selected option in the field', () => {
    const wrapper = mount(Select, {
      props: { label: 'Стилистика', options: styleOptions, defaultValue: 'glass' },
      attachTo: document.body,
    });

    expect(wrapper.get('[role="combobox"]').find(`.${selectClassNames.swatch}`).exists()).toBe(
      true,
    );
    wrapper.unmount();
  });

  it('renders the listbox outside the select root so the card cannot clip it', async () => {
    const wrapper = mount(Select, {
      props: { label: 'City', options, defaultOpen: true },
      attachTo: document.body,
    });
    await nextTick();

    const panel = listbox();
    expect(panel).not.toBeNull();
    expect(wrapper.element.contains(panel as Node)).toBe(false);
    wrapper.unmount();
  });

  /**
   * Прокрутка обязана жить на внутреннем списке: скроллбар панели рисуется
   * прямоугольником по её border-box и радиус --rc его не режет — полоса
   * вылезала за скруглённый угол. Разметку проверяем здесь, потому что в jsdom
   * нет ни радиусов, ни скроллбаров.
   */
  it('keeps the scrollable list inside the panel, not on the panel itself', async () => {
    const wrapper = mount(Select, {
      props: { label: 'City', options, defaultOpen: true },
      attachTo: document.body,
    });
    await nextTick();

    const panel = document.body.querySelector(`.${selectClassNames.dropdown}`);
    const list = listbox();
    expect(panel).not.toBeNull();
    expect(list).not.toBe(panel);
    expect((list as HTMLElement).className).toBe(selectClassNames.list);
    expect(panel?.contains(list as Node)).toBe(true);
    wrapper.unmount();
  });

  it('closes on page scroll: the panel is pinned to viewport coordinates', async () => {
    const wrapper = mount(Select, {
      props: { label: 'City', options, defaultOpen: true },
      attachTo: document.body,
    });
    await nextTick();
    expect(listbox()).not.toBeNull();

    // Прокрутка страницы, а не самой панели: слушатель висит на window в capture.
    document.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(listbox()).toBeNull();
    wrapper.unmount();
  });

  it('keeps the listbox inside the dialog it was opened from', async () => {
    // Модалка потребителя открывается через showModal() и уезжает в верхний слой.
    // Панель, телепортированная в body, оказалась бы вне диалога — то есть
    // инертной: в DOM есть, на экране нет, клик уходит в диалог.
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.appendChild(dialog);

    const wrapper = mount(Select, {
      props: { label: 'City', options, defaultOpen: true },
      attachTo: dialog,
    });
    await nextTick();

    const panel = listbox();
    expect(panel).not.toBeNull();
    expect(dialog.contains(panel as Node)).toBe(true);

    wrapper.unmount();
    dialog.remove();
  });
});

/** Исполнители поповера карточки: инициалы слева, мета «текущий» справа (прототип :1152, :1154). */
const assignees = [
  { value: 'none', label: 'Не назначен' },
  { value: 'ip', label: 'Иван Петров', initials: 'ИП' },
  { value: 'ms', label: 'Мария Смирнова', initials: 'МС', meta: 'текущий' },
];

/** Esc, который можно отменить: без `cancelable` preventDefault ничего не отмечает. */
const escapeKey = () =>
  new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

describe('Select embedded', () => {
  it('renders only the search and the listbox in place, with no field, label or portal', () => {
    const wrapper = mount(Select, {
      props: { embedded: true, label: 'Исполнитель', options: assignees },
      attrs: { 'aria-label': 'Исполнитель' },
      attachTo: document.body,
    });

    expect(wrapper.classes()).toContain(selectClassNames.embedded);
    expect(wrapper.attributes('aria-label')).toBeUndefined();
    expect(wrapper.element.contains(listbox() as Node)).toBe(true);
    expect(wrapper.find(`.${selectClassNames.field}`).exists()).toBe(false);
    expect(wrapper.find('label').exists()).toBe(false);
    expect(document.body.querySelector(`.${selectClassNames.dropdown}`)).toBeNull();

    const search = wrapper.get('[role="combobox"]');
    expect(search.element.tagName).toBe('INPUT');
    expect(search.attributes('aria-label')).toBe('Исполнитель');
    expect(search.attributes('aria-expanded')).toBe('true');
    wrapper.unmount();
  });

  it('focuses the search on mount', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options: assignees },
      attachTo: document.body,
    });
    await nextTick();

    expect(document.activeElement).toBe(wrapper.get('input').element);
    wrapper.unmount();
  });

  it('stays open after a single pick and only reports closing', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options: assignees },
      attachTo: document.body,
    });

    await clickOption(1);

    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('ip');
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  // Прототип: Enter берёт первый пункт отфильтрованного списка (:2654, :2695).
  it('picks the first option on Enter after typing, not the current value', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options, modelValue: '3' },
      attachTo: document.body,
    });

    const input = wrapper.get('input');
    await input.setValue('Opt');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('1');

    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('2');
    wrapper.unmount();
  });

  it('marks the keyboard option apart from the current value, without the ● mark', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options, modelValue: '2' },
      attachTo: document.body,
    });
    await nextTick();

    const first = optionAt(0);
    const current = optionAt(1);
    expect(first.className).toContain(selectClassNames.optionActive);
    expect(first.className).not.toContain(selectClassNames.optionSelected);
    expect(current.className).toContain(selectClassNames.optionSelected);
    expect(current.className).not.toContain(selectClassNames.optionActive);
    expect(current.querySelector(`.${selectClassNames.optionMark}`)).toBeNull();
    expect(wrapper.get('input').attributes('aria-activedescendant')).toBe(first.id);
    wrapper.unmount();
  });

  // Щелчок мимо, прокрутка и Esc на документе — забота поповера-контейнера.
  it('leaves outside clicks, page scroll and document Escape to the container', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options },
      attachTo: document.body,
    });

    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    document.dispatchEvent(new Event('scroll'));
    document.dispatchEvent(escapeKey());
    await nextTick();

    expect(wrapper.emitted('update:open')).toBeUndefined();
    expect(listbox()).not.toBeNull();
    wrapper.unmount();
  });

  it('closes the container on Escape in the search and marks the key handled', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options },
      attachTo: document.body,
    });

    const event = escapeKey();
    wrapper.get('input').element.dispatchEvent(event);
    await nextTick();

    expect(event.defaultPrevented).toBe(true);
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
    wrapper.unmount();
  });

  it('shows emptyText when nothing matches', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options, emptyText: 'Меток пока нет' },
      attachTo: document.body,
    });

    await wrapper.get('input').setValue('zzz');

    expect(optionEls()).toHaveLength(0);
    expect(statusText()).toBe('Меток пока нет');
    wrapper.unmount();
  });

  it('renders initials on the left and meta on the right of an option', () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options: assignees },
      attachTo: document.body,
    });

    const option = optionAt(2);
    const initials = option.querySelector(`.${selectClassNames.optionInitials}`);
    const meta = option.querySelector(`.${selectClassNames.optionMeta}`);
    expect(initials?.textContent?.trim()).toBe('МС');
    expect(initials?.getAttribute('aria-hidden')).toBe('true');
    expect(meta?.textContent?.trim()).toBe('текущий');
    expect(option.firstElementChild).toBe(initials);
    expect(option.lastElementChild).toBe(meta);
    expect(optionAt(0).querySelector(`.${selectClassNames.optionInitials}`)).toBeNull();
    wrapper.unmount();
  });
});

/**
 * Esc при открытом списке закрывает список, а не шторку. Слушатель шторки висит
 * на документе с setup, то есть раньше списка; дойти до него Esc должен уже
 * обработанным, куда бы ни ушёл фокус.
 */
describe('Select Escape inside a drawer', () => {
  const mountInDrawer = (selectProps: Record<string, unknown>) =>
    mount(Drawer, {
      props: { open: true, title: 'Задача', closeLabel: 'Закрыть' },
      slots: { default: () => h(Select, { options, ...selectProps }) },
      attachTo: document.body,
    });

  it('keeps the drawer open when focus sits on a multi option', async () => {
    const wrapper = mountInDrawer({ label: 'Метки', variant: 'multi' });

    await wrapper.get('[role="combobox"]').trigger('click');
    await clickOption(1);
    // Щелчок по пункту в браузере уводит на него фокус; jsdom этого не делает.
    optionAt(1).focus();
    expect(document.activeElement).toBe(optionAt(1));

    optionAt(1).dispatchEvent(escapeKey());
    await nextTick();
    expect(listbox()).toBeNull();
    expect(wrapper.emitted('close')).toBeUndefined();

    document.dispatchEvent(escapeKey());
    await nextTick();
    expect(wrapper.emitted('close')).toHaveLength(1);
    wrapper.unmount();
  });

  it('keeps the drawer open when focus fell to the body', async () => {
    const wrapper = mountInDrawer({ label: 'Доска', variant: 'search' });

    const input = wrapper.get('input');
    await input.trigger('focus');
    await input.setValue('zzz');
    expect(statusText()).toBe('No options');
    // Щелчок по «пусто» уносит фокус из поля на body: обработчик поля молчит.
    (input.element as HTMLInputElement).blur();
    expect(document.activeElement).toBe(document.body);

    document.body.dispatchEvent(escapeKey());
    await nextTick();
    expect(listbox()).toBeNull();
    expect(wrapper.emitted('close')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('Select compact', () => {
  const statuses = [
    { value: 'backlog', label: 'Бэклог' },
    { value: 'doing', label: 'В работе' },
  ];

  it('renders the compact field with the ▾ glyph and names the combobox by aria-label', () => {
    const wrapper = mount(Select, {
      props: { size: 'compact' as const, options: statuses, modelValue: 'doing' },
      attrs: { 'aria-label': 'Статус' },
    });

    expect(wrapper.classes()).toContain(selectClassNames.compact);
    expect(wrapper.attributes('aria-label')).toBeUndefined();

    const combobox = wrapper.get('[role="combobox"]');
    expect(combobox.attributes('aria-label')).toBe('Статус');
    expect(combobox.text()).toContain('В работе');
    const icon = combobox.get(`.${selectClassNames.icon}`);
    expect(icon.text()).toBe('▾');
    expect(icon.find('svg').exists()).toBe(false);
  });

  it('marks the compact panel so it can grow to its options', async () => {
    const wrapper = mount(Select, {
      props: { size: 'compact' as const, options: statuses, defaultOpen: true },
      attrs: { 'aria-label': 'Статус' },
      attachTo: document.body,
    });
    await nextTick();

    const panel = document.body.querySelector(`.${selectClassNames.dropdown}`);
    expect(panel?.classList.contains(selectClassNames.dropdownCompact)).toBe(true);
    wrapper.unmount();
  });

  it('keeps the icon chevron and no compact modifier at the default size', () => {
    const wrapper = mount(Select, {
      props: { options },
      attrs: { 'aria-label': 'Город' },
    });

    expect(wrapper.classes()).not.toContain(selectClassNames.compact);
    const combobox = wrapper.get('[role="combobox"]');
    expect(combobox.attributes('aria-label')).toBe('Город');
    expect(combobox.find(`.${selectClassNames.icon} svg`).exists()).toBe(true);
  });
});
