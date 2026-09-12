import userEvent from '@testing-library/user-event';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import {
  avatarClassNames,
  SELECT_DROPDOWN_VIEWPORT_MARGIN,
  type SelectOption,
  selectClassNames,
} from '../../../core';
import Drawer from '../../Drawer/Drawer.vue';
import Select from '../Select.vue';

// Размонтирование — в afterEach, а не последней строкой теста: упавший тест до
// неё не доходит, и его шторка первой ловила бы Esc следующего теста, маскируя
// уже его провал.
enableAutoUnmount(afterEach);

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
  });

  // Индикатор один и справа: чекбокса в опции больше нет, состояние несут
  // метка и `aria-selected`.
  it('marks multi options with a filled or hollow circle', async () => {
    mount(Select, {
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
  });

  it('shows empty state for empty options and respects emptyText', () => {
    mount(Select, {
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
  });

  it('does not client-filter when searchValue is controlled', () => {
    mount(Select, {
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
    mount(Select, {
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
  });

  it('shows the swatch of the selected option in the field', () => {
    const wrapper = mount(Select, {
      props: { label: 'Стилистика', options: styleOptions, defaultValue: 'glass' },
      attachTo: document.body,
    });

    expect(wrapper.get('[role="combobox"]').find(`.${selectClassNames.swatch}`).exists()).toBe(
      true,
    );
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
  });

  /**
   * Прокрутка обязана жить на внутреннем списке: скроллбар панели рисуется
   * прямоугольником по её border-box и радиус --rc его не режет — полоса
   * вылезала за скруглённый угол. Разметку проверяем здесь, потому что в jsdom
   * нет ни радиусов, ни скроллбаров.
   */
  it('keeps the scrollable list inside the panel, not on the panel itself', async () => {
    mount(Select, {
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
  });

  it('closes on page scroll: the panel is pinned to viewport coordinates', async () => {
    mount(Select, {
      props: { label: 'City', options, defaultOpen: true },
      attachTo: document.body,
    });
    await nextTick();
    expect(listbox()).not.toBeNull();

    // Прокрутка страницы, а не самой панели: слушатель висит на window в capture.
    document.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(listbox()).toBeNull();
  });

  it('keeps the listbox inside the dialog it was opened from', async () => {
    // Модалка потребителя открывается через showModal() и уезжает в верхний слой.
    // Панель, телепортированная в body, оказалась бы вне диалога — то есть
    // инертной: в DOM есть, на экране нет, клик уходит в диалог.
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.appendChild(dialog);

    mount(Select, {
      props: { label: 'City', options, defaultOpen: true },
      attachTo: dialog,
    });
    await nextTick();

    const panel = listbox();
    expect(panel).not.toBeNull();
    expect(dialog.contains(panel as Node)).toBe(true);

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
const labelOptions: SelectOption[] = [
  { value: 'import', label: 'импорт', mono: true, meta: '12' },
  { value: 'create', label: 'Создать метку «ui-kit»', tone: 'accent', meta: 'новая' },
  { value: 'none', label: 'Без метки', tone: 'muted' },
];

/** Подпись и мета пункта по порядку в списке. */
const optionParts = (index: number) => {
  const option = optionAt(index);
  return {
    option,
    label: option.querySelector(`.${selectClassNames.optionLabel}`) as HTMLElement,
    meta: option.querySelector(`.${selectClassNames.optionMeta}`),
  };
};

/** Esc, который можно отменить: без `cancelable` preventDefault ничего не отмечает. */
const escapeKey = () =>
  new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

/** Имя встроенного списка: без него в dev сыплются предупреждения. */
const named = { 'aria-label': 'Список' };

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

/** Предупреждения кита — без чужих, например `[Vue warn]`. */
const kitWarnings = (warn: { mock: { calls: unknown[][] } }) =>
  warn.mock.calls.map(([message]) => String(message)).filter((m) => m.startsWith('[ambt-ui-kit]'));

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
  });

  it('focuses the search on mount', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options: assignees },
      attrs: { 'aria-label': 'Список' },
      attachTo: document.body,
    });
    await nextTick();

    expect(document.activeElement).toBe(wrapper.get('input').element);
  });

  it('stays open after a single pick and only reports closing', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options: assignees },
      attrs: { 'aria-label': 'Список' },
      attachTo: document.body,
    });

    await clickOption(1);

    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('ip');
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
    expect(listbox()).not.toBeNull();
  });

  // Прототип: Enter берёт первый пункт отфильтрованного списка (:2654, :2695).
  it('picks the first option on Enter after typing, not the current value', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options, modelValue: '3' },
      attrs: { 'aria-label': 'Список' },
      attachTo: document.body,
    });

    const input = wrapper.get('input');
    await input.setValue('Opt');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('1');

    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('2');
  });

  it('marks the keyboard option apart from the current value, without the ● mark', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options, modelValue: '2' },
      attrs: { 'aria-label': 'Список' },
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
  });

  // Щелчок мимо, прокрутка и Esc на документе — забота поповера-контейнера.
  it('leaves outside clicks, page scroll and document Escape to the container', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options },
      attrs: { 'aria-label': 'Список' },
      attachTo: document.body,
    });

    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    document.dispatchEvent(new Event('scroll'));
    document.dispatchEvent(escapeKey());
    await nextTick();

    expect(wrapper.emitted('update:open')).toBeUndefined();
    expect(listbox()).not.toBeNull();
  });

  it('closes the container on Escape in the search and marks the key handled', async () => {
    const wrapper = mount(Select, {
      // Подписка на `update:open` обязательна: закрывать встроенный список
      // больше некому, и без неё Esc остаётся непомеченным (тест ниже).
      props: { embedded: true, options, 'onUpdate:open': () => {} },
      attrs: { 'aria-label': 'Список' },
      attachTo: document.body,
    });

    const event = escapeKey();
    wrapper.get('input').element.dispatchEvent(event);
    await nextTick();

    expect(event.defaultPrevented).toBe(true);
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });

  // Список на месте сам не прячется: без подписки на `update:open` Esc не
  // закрывает никого, и помечать его нельзя. Пометку поповер-контейнер читает
  // как «обработано» и пропускает свой Esc — единственный выход из модальной
  // панели с клавиатуры.
  it('leaves the Escape unmarked when the close reaches nobody', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options },
      attrs: { 'aria-label': 'Список' },
      attachTo: document.body,
    });

    const event = escapeKey();
    wrapper.get('input').element.dispatchEvent(event);
    await nextTick();

    expect(event.defaultPrevented).toBe(false);
    expect(listbox()).not.toBeNull();
  });

  it('shows emptyText when nothing matches', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options, emptyText: 'Меток пока нет' },
      attrs: { 'aria-label': 'Список' },
      attachTo: document.body,
    });

    await wrapper.get('input').setValue('zzz');

    expect(optionEls()).toHaveLength(0);
    expect(statusText()).toBe('Меток пока нет');
  });

  it('renders initials as a kit Avatar on the left and meta on the right of an option', () => {
    mount(Select, {
      props: { embedded: true, options: assignees },
      attrs: named,
      attachTo: document.body,
    });

    const option = optionAt(2);
    const initials = option.querySelector(`.${avatarClassNames.root}`);
    const meta = option.querySelector(`.${selectClassNames.optionMeta}`);
    expect(initials?.textContent?.trim()).toBe('МС');
    // Плашка 20 (9px) — та же, что на карточке канбана (прототип :492, :1152).
    expect(initials?.className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size20} ${avatarClassNames.primary}`,
    );
    expect(initials?.getAttribute('aria-hidden')).toBe('true');
    expect(meta?.textContent?.trim()).toBe('текущий');
    expect(option.firstElementChild).toBe(initials);
    expect(option.lastElementChild).toBe(meta);
    expect(optionAt(0).querySelector(`.${avatarClassNames.root}`)).toBeNull();
  });

  it('names the search by label when there is no aria-label', () => {
    const wrapper = mount(Select, {
      props: { embedded: true, label: 'Исполнитель', options: assignees },
      attachTo: document.body,
    });

    expect(wrapper.get('input').attributes('aria-label')).toBe('Исполнитель');
    expect(wrapper.find('label').exists()).toBe(false);
  });

  // Мышь даёт только :hover (прототип :1151): рамка --accT остаётся у пункта клавиатуры.
  it('keeps the keyboard option when the mouse hovers another one', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, options },
      attrs: named,
      attachTo: document.body,
    });

    await wrapper.findAll('[role="option"]')[2]?.trigger('mouseenter');

    expect(optionAt(0).className).toContain(selectClassNames.optionActive);
    expect(optionAt(2).className).not.toContain(selectClassNames.optionActive);
    expect(wrapper.get('input').attributes('aria-activedescendant')).toBe(optionAt(0).id);
  });

  it('keeps a multiple list open, reports no closing and marks every option', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, variant: 'multi' as const, options },
      attrs: named,
      attachTo: document.body,
    });

    await wrapper.get('input').trigger('keydown', { key: 'Enter' });
    await clickOption(2);

    expect(wrapper.emitted('update:modelValue')).toEqual([[['1']], [['1', '3']]]);
    expect(wrapper.emitted('update:open')).toBeUndefined();
    expect(listbox()?.getAttribute('aria-multiselectable')).toBe('true');
    const marks = optionEls().map((option) =>
      option.querySelector(`.${selectClassNames.optionMark}`)?.textContent?.trim(),
    );
    expect(marks).toEqual(['●', '○', '●']);
  });

  // Выбор не уводит клавиатуру к началу: ядро бережёт активный пункт (current/restart).
  it('moves on from the same keyboard option after a pick', async () => {
    const wrapper = mount(Select, {
      props: { embedded: true, variant: 'multi' as const, options },
      attrs: named,
      attachTo: document.body,
    });

    const input = wrapper.get('input');
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'Enter' });
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'Enter' });

    expect(wrapper.emitted('update:modelValue')).toEqual([[['2']], [['2', '3']]]);
  });

  // Встроенный прокручивает свой список: панели телепорта, от которой считает
  // отдельный селект, у него нет.
  it('scrolls its own list to the keyboard option', async () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      value: String(index + 1),
      label: `Option ${index + 1}`,
    }));
    const wrapper = mount(Select, {
      props: { embedded: true, options: many },
      attrs: named,
      attachTo: document.body,
    });
    await nextTick();

    const list = listbox() as HTMLElement;
    mockListGeometry(list, 100, 40);
    const input = wrapper.get('input');
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'ArrowDown' });

    // Шестой пункт (40 × 5 = 200) целиком в зоне высотой 100: 200 + 40 − 100.
    expect(list.scrollTop).toBe(140);
  });
});

describe('Select option tone and mono', () => {
  // Поповер метки (прототип :2650–:2652): тон и моно ложатся на подпись, мета — своя.
  it('tones and sets the mono face on the label of an embedded option', () => {
    mount(Select, {
      props: { embedded: true, options: labelOptions, modelValue: 'import' },
      attrs: named,
      attachTo: document.body,
    });

    const mono = optionParts(0);
    expect(mono.label.className).toBe(
      `${selectClassNames.optionLabel} ${selectClassNames.optionLabelMono}`,
    );
    expect(mono.meta?.className).toBe(selectClassNames.optionMeta);
    expect(mono.meta?.textContent?.trim()).toBe('12');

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
  it('leaves the current and keyboard state on the option itself', async () => {
    mount(Select, {
      props: { embedded: true, options: labelOptions, modelValue: 'none' },
      attrs: named,
      attachTo: document.body,
    });
    await nextTick();

    expect(optionAt(0).classList.contains(selectClassNames.optionActive)).toBe(true);
    expect(optionAt(2).classList.contains(selectClassNames.optionSelected)).toBe(true);
    for (const option of optionEls()) {
      expect(option.className).not.toContain('option-label--');
    }
  });

  // Плашка инициалов держит свои краски и гарнитуру и под тоном, и под моно.
  it('keeps the initials plate apart from the label tone and face', () => {
    mount(Select, {
      props: {
        embedded: true,
        options: [
          { value: 'ms', label: 'Мария Смирнова', initials: 'МС', tone: 'muted', mono: true },
        ],
      },
      attrs: named,
      attachTo: document.body,
    });

    const { option, label } = optionParts(0);
    expect(option.querySelector(`.${avatarClassNames.root}`)?.className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size20} ${avatarClassNames.primary}`,
    );
    expect(label.classList.contains(selectClassNames.optionLabelMuted)).toBe(true);
    expect(label.classList.contains(selectClassNames.optionLabelMono)).toBe(true);
  });

  it('applies the same label classes in the standalone listbox', () => {
    mount(Select, {
      props: { label: 'Метка', options: labelOptions, defaultOpen: true },
      attachTo: document.body,
    });

    expect(optionParts(0).label.classList.contains(selectClassNames.optionLabelMono)).toBe(true);
    expect(optionParts(1).label.classList.contains(selectClassNames.optionLabelAccent)).toBe(true);
    expect(optionParts(2).label.classList.contains(selectClassNames.optionLabelMuted)).toBe(true);
  });
});

/**
 * Щелчок по пункту фокус с combobox не уводит: иначе набор, стрелки, Enter и Esc
 * переставали доходить до списка — у пункта своих обработчиков нет.
 */
describe('Select keeps focus on the combobox', () => {
  it('keeps focus on the search of an embedded list and lets the arrows go on', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Select, {
      props: { embedded: true, variant: 'multi' as const, options },
      attrs: named,
      attachTo: document.body,
    });
    await nextTick();
    const input = wrapper.get('input').element;

    await user.click(optionAt(2));
    expect(document.activeElement).toBe(input);

    await user.keyboard('{ArrowDown}{Enter}');
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toEqual(['3', '2']);
  });

  it('keeps focus on the field of a standalone multi select', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Select, {
      props: { label: 'Метки', variant: 'multi' as const, options },
      attachTo: document.body,
    });
    const field = wrapper.get('[role="combobox"]').element;

    await user.click(field);
    await user.click(optionAt(1));

    expect(document.activeElement).toBe(field);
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
    // Мышью фокус на пункт не попадает (mousedown у списка отменён), но
    // программно или из режима обзора скринридера — может; capture — страховка.
    optionAt(1).focus();
    expect(document.activeElement).toBe(optionAt(1));

    optionAt(1).dispatchEvent(escapeKey());
    await nextTick();
    expect(listbox()).toBeNull();
    expect(wrapper.emitted('close')).toBeUndefined();

    document.dispatchEvent(escapeKey());
    await nextTick();
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('keeps the drawer open when focus fell to the body', async () => {
    const wrapper = mountInDrawer({ label: 'Доска', variant: 'search' });

    const input = wrapper.get('input');
    await input.trigger('focus');
    await input.setValue('zzz');
    expect(statusText()).toBe('No options');
    // Фокус ушёл с поля на body при открытом списке — обработчик поля молчит.
    (input.element as HTMLInputElement).blur();
    expect(document.activeElement).toBe(document.body);

    document.body.dispatchEvent(escapeKey());
    await nextTick();
    expect(listbox()).toBeNull();
    expect(wrapper.emitted('close')).toBeUndefined();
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

  // Поле уже любого пункта: панель растёт до самого широкого, а край прижимается
  // по её ширине — у правого края вьюпорта она не вылезает за него.
  it('grows the compact panel to its widest option inside the viewport', async () => {
    mockDropdownGeometry(950, 80, 160);
    mount(Select, {
      props: { size: 'compact' as const, options: statuses, defaultOpen: true },
      attrs: { 'aria-label': 'Статус' },
      attachTo: document.body,
    });
    await flushPromises();

    const panel = document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.width).toBe('160px');
    expect(panel?.style.left).toBe(
      `${window.innerWidth - 160 - SELECT_DROPDOWN_VIEWPORT_MARGIN}px`,
    );
  });

  it('keeps the panel of a default field as wide as the field', async () => {
    mockDropdownGeometry(200, 80, 160);
    mount(Select, {
      props: { options: statuses, defaultOpen: true },
      attrs: { 'aria-label': 'Статус' },
      attachTo: document.body,
    });
    await flushPromises();

    const panel = document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.width).toBe('80px');
  });

  // Ширина прошлого плана на время замера снимается: иначе перезамер читал бы
  // её же, и панель навсегда осталась бы шириной первого замера.
  it('re-measures the natural width of the compact panel on resize', async () => {
    let natural = 160;
    mockDropdownGeometry(200, 80, () => natural);
    mount(Select, {
      props: { size: 'compact' as const, options: statuses, defaultOpen: true },
      attrs: { 'aria-label': 'Статус' },
      attachTo: document.body,
    });
    await flushPromises();

    natural = 200;
    window.dispatchEvent(new Event('resize'));
    await nextTick();

    const panel = document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.width).toBe('200px');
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

/**
 * У Vue `aria-label` — атрибут, а не проп, и типом его не потребовать: там, где
 * подписи нет, остаётся предупреждение в dev-сборке.
 */
describe('Select props check', () => {
  it('warns when a compact field or an embedded list has no name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    mount(Select, { props: { size: 'compact' as const, options } });
    mount(Select, { props: { embedded: true, options } });

    expect(kitWarnings(warn)).toEqual([
      expect.stringContaining('size="compact"'),
      expect.stringContaining('embedded'),
    ]);
  });

  it('stays quiet once the name is given', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    mount(Select, {
      props: { size: 'compact' as const, options },
      attrs: { 'aria-label': 'Статус' },
    });
    mount(Select, { props: { embedded: true, label: 'Исполнитель', options } });

    expect(kitWarnings(warn)).toEqual([]);
  });

  it('warns that a compact field takes no search', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    mount(Select, {
      props: { size: 'compact' as const, variant: 'search' as const, options },
      attrs: { 'aria-label': 'Статус' },
    });

    expect(kitWarnings(warn)).toEqual([expect.stringContaining('variant')]);
  });
});
