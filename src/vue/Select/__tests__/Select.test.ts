import userEvent from '@testing-library/user-event';
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import {
  actionSheetClassNames,
  avatarClassNames,
  SELECT_DROPDOWN_VIEWPORT_MARGIN,
  type SelectOption,
  SHEET_MEDIA_QUERY,
  selectClassNames,
  sheetClassNames,
} from '../../../core';
import Drawer from '../../Drawer/Drawer.vue';
import Select from '../Select.vue';

// Шторка переносит слой в `body` (`Teleport`, AMBT-327): её содержимое не в
// поддереве `wrapper`, искать его — по документу.
const drawerPage = () => new DOMWrapper(document.body);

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

  // «Новая задача», поле «Приоритет» (TW-13.36…13.38): значок уровня перед подписью.
  describe('#value-icon', () => {
    const levels = [
      { value: 'none', label: 'Без приоритета' },
      { value: 'high', label: 'Высокий' },
      { value: 'low', label: 'Низкий' },
    ];
    const valueIcon = ({ option }: { option: { value: string } }) =>
      option.value === 'none' ? [] : [h('svg', { 'data-testid': `level-${option.value}` })];

    it('draws the icon of the selected option before its label, hidden from the reader', () => {
      const wrapper = mount(Select, {
        props: { label: 'Приоритет', options: levels, modelValue: 'high' },
        slots: { 'value-icon': valueIcon },
        attachTo: document.body,
      });

      const field = wrapper.get('[role="combobox"]');
      const slot = field.find(`.${selectClassNames.valueIcon}`);
      expect(slot.exists()).toBe(true);
      expect(slot.attributes('aria-hidden')).toBe('true');
      expect(slot.find('[data-testid="level-high"]').exists()).toBe(true);
      expect(slot.element.nextElementSibling?.classList.contains(selectClassNames.value)).toBe(
        true,
      );
      expect(field.text()).toContain('Высокий');
    });

    it('follows the value and leaves no slot when the slot renders nothing', async () => {
      const wrapper = mount(Select, {
        props: { label: 'Приоритет', options: levels, modelValue: 'high' },
        slots: { 'value-icon': valueIcon },
        attachTo: document.body,
      });

      await wrapper.setProps({ modelValue: 'low' });
      const field = wrapper.get('[role="combobox"]');
      expect(field.find('[data-testid="level-low"]').exists()).toBe(true);
      expect(field.find('[data-testid="level-high"]').exists()).toBe(false);

      await wrapper.setProps({ modelValue: 'none' });
      expect(field.find(`.${selectClassNames.valueIcon}`).exists()).toBe(false);
    });

    it('draws nothing in the field without a value', () => {
      const wrapper = mount(Select, {
        props: { label: 'Приоритет', options: levels },
        slots: { 'value-icon': valueIcon },
        attachTo: document.body,
      });

      expect(wrapper.get('[role="combobox"]').find(`.${selectClassNames.valueIcon}`).exists()).toBe(
        false,
      );
    });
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

  // AMBT-481: фото в той же плашке 20, инициалы — откат при ошибке загрузки.
  it('renders an option photo in the Avatar and falls back to the initials', async () => {
    mount(Select, {
      props: {
        embedded: true,
        options: [
          { value: 'ip', label: 'Иван Петров', initials: 'ИП', avatarSrc: '/a/ip.webp' },
          { value: 'np', label: 'Нет Фото', avatarSrc: '/a/np.webp' },
        ],
      },
      attrs: named,
      attachTo: document.body,
    });

    const plate = optionAt(0).querySelector(`.${avatarClassNames.root}`) as HTMLElement;
    const image = plate.querySelector('img') as HTMLImageElement;
    expect(image.getAttribute('src')).toBe('/a/ip.webp');
    expect(plate.classList.contains(avatarClassNames.size20)).toBe(true);
    image.dispatchEvent(new Event('error'));
    await nextTick();
    expect(plate.querySelector('img')).toBeNull();
    expect(plate.textContent?.trim()).toBe('ИП');
    expect(optionAt(1).querySelector(`.${avatarClassNames.root} img`)?.getAttribute('src')).toBe(
      '/a/np.webp',
    );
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

    await drawerPage().get('[role="combobox"]').trigger('click');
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

    const input = drawerPage().get('input');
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
    mockDropdownGeometry(600, 132, 132);
    mount(Select, {
      props: {
        options: roles,
        optionStyle: 'picker' as const,
        dropdownWidth: 'wide' as const,
        dropdownAlign: 'end' as const,
        defaultOpen: true,
      },
      attrs: { 'aria-label': 'Роль' },
      attachTo: document.body,
    });
    await flushPromises();

    const panel = document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.width).toBe('300px');
    expect(panel?.style.left).toBe(`${600 + 132 - 300}px`);
  });
});

describe('Select touch', () => {
  it('marks the root and keeps the default field and chevron', () => {
    const wrapper = mount(Select, {
      props: { size: 'touch' as const, label: 'Роль', options, modelValue: options[0]?.value },
    });

    expect(wrapper.classes()).toContain(selectClassNames.touch);
    expect(wrapper.classes()).not.toContain(selectClassNames.compact);
    const combobox = wrapper.get('[role="combobox"]');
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

/**
 * `max-width: 767px` с подпиской: ширину окна можно перевести через 768 на ходу.
 * Заглушка из `test/setup.ts` отвечает «широко» на любой запрос, поэтому `auto`
 * без этой подмены всегда рисует панель.
 */
const installSheetMedia = (initial: boolean): { set: (matches: boolean) => Promise<void> } => {
  let current = initial;
  const listeners = new Set<() => void>();
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return query === SHEET_MEDIA_QUERY && current;
        },
        media: query,
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      }) as unknown as MediaQueryList,
  );
  return {
    set: async (matches) => {
      current = matches;
      for (const listener of listeners) {
        listener();
      }
      await flushPromises();
    },
  };
};

/**
 * Видимая область над экранной клавиатурой: jsdom `visualViewport` не знает
 * вовсе, а окно у него 768 в высоту. Снимается в `finally` теста.
 */
const installVisualViewport = (height: number) => {
  const viewport = Object.assign(new EventTarget(), { height, offsetTop: 0 });
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
  return viewport;
};

/**
 * `ResizeObserver` и кадры под рукой теста: jsdom наблюдателя не реализует, а
 * удержание высоты листа (`holdSheetHeight`) пишет в следующем кадре. `resize`
 * сообщает рамочную высоту узла и прогоняет кадр — как браузер после раскладки.
 * Снимается `vi.unstubAllGlobals()`.
 */
const installSheetResize = () => {
  const observed = new Map<Element, ResizeObserverCallback>();
  const frames = new Map<number, FrameRequestCallback>();
  let lastFrame = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(readonly callback: ResizeObserverCallback) {}
      observe(target: Element): void {
        observed.set(target, this.callback);
      }
      unobserve(target: Element): void {
        observed.delete(target);
      }
      disconnect(): void {
        for (const [target, callback] of observed) {
          if (callback === this.callback) {
            observed.delete(target);
          }
        }
      }
    },
  );
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    lastFrame += 1;
    frames.set(lastFrame, callback);
    return lastFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id);
  });
  return {
    observes: (target: Element | null): boolean => target !== null && observed.has(target),
    resize: (target: Element, height: number): void => {
      const entry = { target, borderBoxSize: [{ blockSize: height, inlineSize: 375 }] };
      observed.get(target)?.([entry as unknown as ResizeObserverEntry], {} as ResizeObserver);
      for (const [id, frame] of frames) {
        frames.delete(id);
        frame(0);
      }
    },
  };
};

/**
 * Лист снизу на узком экране (ADR-058). Вид задан явно (`presentation="sheet"`):
 * заглушка `matchMedia` в `test/setup.ts` отвечает «широко», и `auto` в тестах
 * рисует панель — кроме тех, что подменяют её сами.
 */
describe('Select sheet', () => {
  const sheetLayer = () => document.body.querySelector<HTMLElement>(`.${selectClassNames.sheet}`);
  const sheetBackdrop = () =>
    document.body.querySelector<HTMLElement>(`.${sheetClassNames.backdrop}`);
  const sheetSearch = () => sheetLayer()?.querySelector<HTMLInputElement>('input') ?? null;
  const panel = () => document.body.querySelector(`.${selectClassNames.dropdown}`);

  it('renders the list as a sheet over a backdrop, titled by the field label', async () => {
    const wrapper = mount(Select, {
      props: {
        id: 'city',
        label: 'Город',
        options,
        presentation: 'sheet' as const,
        defaultOpen: true,
      },
      attachTo: document.body,
    });
    await flushPromises();

    const layer = sheetLayer() as HTMLElement;
    expect(layer.className.split(' ')).toEqual([sheetClassNames.layer, selectClassNames.sheet]);
    expect(wrapper.element.contains(layer)).toBe(false);
    expect(panel()).toBeNull();

    const backdrop = sheetBackdrop() as HTMLElement;
    expect(backdrop.parentElement).toBe(layer);
    expect(backdrop.getAttribute('aria-hidden')).toBe('true');

    const surface = layer.querySelector(`.${sheetClassNames.surface}`) as HTMLElement;
    expect(surface.classList.contains(sheetClassNames.surfacePinned)).toBe(true);
    expect(surface.querySelector(`.${actionSheetClassNames.handle}`)).not.toBeNull();
    const title = surface.querySelector(`.${actionSheetClassNames.title}`) as HTMLElement;
    expect(title.textContent?.trim()).toBe('Город');
    expect(title.id).toBe('city-sheet-title');

    const list = listbox() as HTMLElement;
    expect(list.getAttribute('aria-labelledby')).toBe('city-sheet-title');
    expect(list.parentElement?.classList.contains(sheetClassNames.content)).toBe(true);
    expect(optionEls()).toHaveLength(3);
    // Поле остаётся на месте и по-прежнему ведёт список: фокус и клавиатура — у него.
    const field = wrapper.get('[role="combobox"]');
    expect(field.attributes('aria-expanded')).toBe('true');
    expect(field.attributes('aria-activedescendant')).toBe('city-option-1');
  });

  // У компактного поля подписи нет — заголовком листа становится его имя.
  it('titles the sheet by aria-label when the field has no label', async () => {
    mount(Select, {
      props: {
        size: 'compact' as const,
        options,
        presentation: 'sheet' as const,
        defaultOpen: true,
      },
      attrs: { 'aria-label': 'Статус' },
      attachTo: document.body,
    });
    await flushPromises();

    const title = sheetLayer()?.querySelector(`.${actionSheetClassNames.title}`);
    expect(title?.textContent?.trim()).toBe('Статус');
    expect(listbox()?.getAttribute('aria-labelledby')).toBe(title?.id);
  });

  // Лист роли участника (WK-28.8, AMBT-160): глазу — «Роль · Т. Алиев» капсом,
  // диктору — имя списка «Роль: Т. Алиев». Заголовок список не подписывает.
  it('shows its own sheetTitle and keeps aria-label as the name of the list', async () => {
    mount(Select, {
      props: {
        sheetTitle: 'Роль · Т. Алиев',
        options,
        presentation: 'sheet' as const,
        defaultOpen: true,
      },
      attrs: { 'aria-label': 'Роль: Т. Алиев' },
      attachTo: document.body,
    });
    await flushPromises();

    const title = sheetLayer()?.querySelector(`.${actionSheetClassNames.title}`);
    expect(title?.textContent?.trim()).toBe('Роль · Т. Алиев');
    expect(title?.getAttribute('aria-hidden')).toBe('true');
    expect(title?.hasAttribute('id')).toBe(false);
    expect(listbox()?.hasAttribute('aria-labelledby')).toBe(false);
    expect(listbox()?.getAttribute('aria-label')).toBe('Роль: Т. Алиев');
  });

  it('drops the visible title on sheetTitle false and keeps the list named', async () => {
    mount(Select, {
      props: {
        label: 'Город',
        sheetTitle: false,
        options,
        presentation: 'sheet' as const,
        defaultOpen: true,
      },
      attachTo: document.body,
    });
    await flushPromises();

    expect(sheetLayer()?.querySelector(`.${actionSheetClassNames.title}`)).toBeNull();
    expect(listbox()?.hasAttribute('aria-labelledby')).toBe(false);
    expect(listbox()?.getAttribute('aria-label')).toBe('Город');
  });

  // Без подписи и имени заголовка нет — и ссылки списка на несуществующий узел тоже.
  it('draws no title and no dangling reference without a name', async () => {
    mount(Select, {
      props: { options, presentation: 'sheet' as const, defaultOpen: true },
      attachTo: document.body,
    });
    await flushPromises();

    expect(sheetLayer()?.querySelector(`.${actionSheetClassNames.title}`)).toBeNull();
    expect(listbox()?.hasAttribute('aria-labelledby')).toBe(false);
  });

  // Лист без поиска немодален, как панель: фокус и клавиатура остаются у поля.
  it('keeps the keyboard on the field of a sheet without search', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Select, {
      props: { id: 'city', label: 'Город', options, presentation: 'sheet' as const },
      attachTo: document.body,
    });
    const field = wrapper.get('[role="combobox"]').element as HTMLElement;
    field.focus();

    await user.keyboard('{ArrowDown}');
    await flushPromises();
    expect(sheetLayer()).not.toBeNull();
    expect(document.activeElement).toBe(field);

    await user.keyboard('{ArrowDown}');
    expect(field.getAttribute('aria-activedescendant')).toBe('city-option-2');

    await user.keyboard('{Enter}');
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('2');
    expect(sheetLayer()).toBeNull();
    expect(document.activeElement).toBe(field);
  });

  it('picks an option and closes a single sheet', async () => {
    const wrapper = mount(Select, {
      props: { label: 'Город', options, presentation: 'sheet' as const, defaultOpen: true },
      attachTo: document.body,
    });
    await flushPromises();

    await clickOption(1);

    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('2');
    expect(sheetLayer()).toBeNull();
    expect(wrapper.get('[role="combobox"]').text()).toContain('Option 2');
  });

  it('keeps a multiple sheet open after a pick', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Метки',
        variant: 'multi' as const,
        options,
        presentation: 'sheet' as const,
        defaultOpen: true,
      },
      attachTo: document.body,
    });
    await flushPromises();

    await clickOption(0);
    await clickOption(2);

    expect(wrapper.emitted('update:modelValue')).toEqual([[['1']], [['1', '3']]]);
    expect(sheetLayer()).not.toBeNull();
    expect(optionAt(2).getAttribute('aria-selected')).toBe('true');
  });

  // Нажатие на затемнение отменено (фокус с поля не уходит), закрывает `click`.
  it('closes on a click on the backdrop, not on the press under it', async () => {
    const wrapper = mount(Select, {
      props: { label: 'Город', options, presentation: 'sheet' as const, defaultOpen: true },
      attachTo: document.body,
    });
    await flushPromises();
    const backdrop = sheetBackdrop() as HTMLElement;

    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    backdrop.dispatchEvent(press);
    await nextTick();
    expect(press.defaultPrevented).toBe(true);
    expect(sheetLayer()).not.toBeNull();

    backdrop.click();
    await nextTick();
    expect(sheetLayer()).toBeNull();
    expect(wrapper.emitted('update:open')?.at(-1)?.[0]).toBe(false);
  });

  it('closes on Escape and marks the key handled', async () => {
    mount(Select, {
      props: { label: 'Город', options, presentation: 'sheet' as const, defaultOpen: true },
      attachTo: document.body,
    });
    await flushPromises();

    const event = escapeKey();
    document.body.dispatchEvent(event);
    await nextTick();

    expect(event.defaultPrevented).toBe(true);
    expect(sheetLayer()).toBeNull();
  });

  // Подъём экранной клавиатуры на iOS прокручивает страницу: лист с поиском
  // закрывался бы тем же касанием, которым в поиск поставили курсор. Панель,
  // прибитая к координатам поля, по-прежнему закрывается.
  it('stays open on page scroll, while the panel closes', async () => {
    const sheet = mount(Select, {
      props: { label: 'Город', options, presentation: 'sheet' as const, defaultOpen: true },
      attachTo: document.body,
    });
    await flushPromises();

    document.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(sheetLayer()).not.toBeNull();
    sheet.unmount();

    mount(Select, {
      props: { label: 'Город', options, presentation: 'panel' as const, defaultOpen: true },
      attachTo: document.body,
    });
    await flushPromises();
    expect(panel()).not.toBeNull();

    document.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(panel()).toBeNull();
  });

  // Поле под затемнением, и набор в нём не видно: строка поиска уезжает в лист.
  it('moves the search of a search variant into the sheet and focuses it', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Select, {
      props: {
        id: 'city',
        label: 'Город',
        variant: 'search' as const,
        options,
        presentation: 'sheet' as const,
        defaultValue: '2',
      },
      attachTo: document.body,
    });

    const field = wrapper.get('[role="combobox"]');
    expect(field.element.tagName).toBe('DIV');
    expect(field.attributes('id')).toBe('city');
    expect(field.text()).toContain('Option 2');
    expect(wrapper.find('input').exists()).toBe(false);

    await field.trigger('click');
    await flushPromises();

    const search = sheetSearch() as HTMLInputElement;
    expect(search.getAttribute('role')).toBe('combobox');
    expect(search.id).toBe('city-search');
    expect(search.getAttribute('aria-label')).toBe('Город');
    expect(search.getAttribute('aria-controls')).toBe('city-listbox');
    expect(search.getAttribute('placeholder')).toBe('Search...');
    expect(search.getAttribute('aria-activedescendant')).toBe('city-option-2');
    expect(document.activeElement).toBe(search);
    // Активный пункт ведёт строка листа, у поля его нет.
    expect(field.attributes('aria-activedescendant')).toBeUndefined();
    expect(wrapper.find('input').exists()).toBe(false);

    // Пробел в строке листа — символ ввода, а не выбор пункта.
    await user.keyboard('Option 3');
    expect(search.value).toBe('Option 3');
    expect(optionEls()).toHaveLength(1);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    await user.keyboard('{Enter}');
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('3');
  });

  it('shows the placeholder in the field of a closed search sheet', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Город',
        variant: 'search' as const,
        options,
        presentation: 'sheet' as const,
        placeholder: 'Найти город',
      },
      attachTo: document.body,
    });

    const field = wrapper.get('[role="combobox"]');
    expect(field.get(`.${selectClassNames.placeholder}`).text()).toBe('Найти город');
    expect(wrapper.find('input').exists()).toBe(false);
  });

  // Поле-кнопка листа строки не держит: пробел на нём открывает список.
  it('opens the sheet of a search variant on Space on the field', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Город',
        variant: 'search' as const,
        options,
        presentation: 'sheet' as const,
      },
      attachTo: document.body,
    });

    await wrapper.get('[role="combobox"]').trigger('keydown', { key: ' ' });
    await flushPromises();

    expect(sheetLayer()).not.toBeNull();
    expect(document.activeElement).toBe(sheetSearch());
  });

  // Чипы остались в поле, рядом со строкой листа их нет — плейсхолдер на месте.
  it('keeps the chips in the field and the placeholder in the sheet search', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Метки',
        variant: 'multi-search' as const,
        options,
        presentation: 'sheet' as const,
        defaultValue: ['1'],
      },
      attachTo: document.body,
    });

    await wrapper.get('[role="combobox"]').trigger('click');
    await flushPromises();

    expect(wrapper.get('[role="combobox"]').text()).toContain('Option 1');
    expect(sheetSearch()?.getAttribute('placeholder')).toBe('Search...');
    expect(document.activeElement).toBe(sheetSearch());
  });

  // Лист уходит из документа вместе с фокусом в нём: следующий Tab должен идти
  // от поля, а не от конца документа.
  it('returns the focus to the field when the sheet closes', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Город',
        variant: 'search' as const,
        options,
        presentation: 'sheet' as const,
      },
      attachTo: document.body,
    });
    const field = wrapper.get('[role="combobox"]');

    await field.trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(sheetSearch());
    await clickOption(0);
    expect(sheetLayer()).toBeNull();
    expect(document.activeElement).toBe(field.element);

    await field.trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(sheetSearch());
    (sheetSearch() as HTMLInputElement).dispatchEvent(escapeKey());
    await nextTick();
    expect(sheetLayer()).toBeNull();
    expect(document.activeElement).toBe(field.element);

    await field.trigger('click');
    await flushPromises();
    (sheetBackdrop() as HTMLElement).click();
    await nextTick();
    expect(document.activeElement).toBe(field.element);
  });

  // Ручка, заголовок и поля листа не фокусируемы: нажатие на них роняло бы
  // фокус в `body`, и стрелки с Enter переставали бы доходить до списка.
  // Каретку в строку поиска нажатие по-прежнему ставит.
  it('keeps the focus on the search when the sheet title is pressed', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Select, {
      props: {
        id: 'city',
        label: 'Город',
        variant: 'search' as const,
        options,
        presentation: 'sheet' as const,
      },
      attachTo: document.body,
    });
    const field = wrapper.get('[role="combobox"]').element as HTMLElement;

    await user.click(field);
    await flushPromises();
    const search = sheetSearch() as HTMLInputElement;
    expect(document.activeElement).toBe(search);

    const title = sheetLayer()?.querySelector(`.${actionSheetClassNames.title}`) as HTMLElement;
    await user.click(title);
    await user.click(
      sheetLayer()?.querySelector(`.${actionSheetClassNames.grabber}`) as HTMLElement,
    );
    expect(sheetLayer()).not.toBeNull();
    expect(document.activeElement).toBe(search);

    // Клавиатура по-прежнему у строки: стрелка ведёт список.
    await user.keyboard('{ArrowDown}');
    expect(search.getAttribute('aria-activedescendant')).toBe('city-option-2');

    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    search.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);

    // Закрытию есть откуда вернуть фокус: он не упал в `body` по дороге.
    await user.click(sheetBackdrop() as HTMLElement);
    expect(sheetLayer()).toBeNull();
    expect(document.activeElement).toBe(field);
  });

  // Управляемый `open` родитель снимает и сам, мимо `setOpen`: лист уходит
  // вместе со строкой поиска, на которой стоял фокус, и фокус возвращается на
  // поле, а не остаётся в `body`.
  it('returns the focus to the field when the parent closes a controlled sheet', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Город',
        variant: 'search' as const,
        options,
        presentation: 'sheet' as const,
        open: true,
      },
      attachTo: document.body,
    });
    await flushPromises();
    expect(document.activeElement).toBe(sheetSearch());

    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(sheetLayer()).toBeNull();
    expect(document.activeElement).toBe(wrapper.get('[role="combobox"]').element);
  });

  // Лист, открытый до выключения поля (multi, сохранение на каждый выбор):
  // затемнение перекрывает экран, Esc на таче нет — закрыть его больше нечем.
  it('closes a sheet of a disabled field on the backdrop', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Метки',
        variant: 'multi' as const,
        options,
        presentation: 'sheet' as const,
        defaultOpen: true,
      },
      attachTo: document.body,
    });
    await flushPromises();
    await wrapper.setProps({ disabled: true });
    expect(sheetLayer()).not.toBeNull();

    (sheetBackdrop() as HTMLElement).click();
    await nextTick();

    expect(sheetLayer()).toBeNull();
    expect(wrapper.emitted('update:open')?.at(-1)?.[0]).toBe(false);

    // Открыть выключенное поле по-прежнему нельзя.
    await wrapper.get('[role="combobox"]').trigger('click');
    await flushPromises();
    expect(sheetLayer()).toBeNull();
  });

  // Смена строки может оставить активным тот же первый пункт, а плана, смена
  // которого перезапустила бы прокрутку, у листа нет: пролистанный вниз список
  // всё равно возвращается к активному пункту.
  it('scrolls its list back to the active option when the query keeps the index', async () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      value: String(index + 1),
      label: `Option ${index + 1}`,
    }));
    mount(Select, {
      props: {
        label: 'Город',
        variant: 'search' as const,
        options: many,
        presentation: 'sheet' as const,
        defaultOpen: true,
      },
      attachTo: document.body,
    });
    await flushPromises();

    const list = listbox() as HTMLElement;
    mockListGeometry(list, 100, 40);
    list.scrollTop = 200;
    expect(optionAt(0).classList.contains(selectClassNames.optionActive)).toBe(true);

    const search = sheetSearch() as HTMLInputElement;
    search.value = 'Option';
    search.dispatchEvent(new Event('input'));
    await flushPromises();

    expect(optionEls()).toHaveLength(10);
    expect(optionAt(0).classList.contains(selectClassNames.optionActive)).toBe(true);
    expect(list.scrollTop).toBe(0);
  });

  // `hover: none` гасит рамку активного пункта листа (палец), но не тогда,
  // когда список ведут стрелками: модификатор списка живёт до закрытия.
  it('marks the list as keyboard-driven after an arrow and drops the mark on close', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Select, {
      props: { label: 'Город', options, presentation: 'sheet' as const },
      attachTo: document.body,
    });
    const field = wrapper.get('[role="combobox"]').element as HTMLElement;
    const keyboardMarked = () =>
      listbox()?.classList.contains(selectClassNames.listKeyboard) ?? false;

    await user.click(field);
    await flushPromises();
    expect(listbox()?.classList.contains(selectClassNames.list)).toBe(true);
    expect(keyboardMarked()).toBe(false);

    await user.keyboard('{ArrowDown}');
    expect(keyboardMarked()).toBe(true);

    await user.keyboard('{Escape}');
    await flushPromises();
    expect(sheetLayer()).toBeNull();

    await user.click(field);
    await flushPromises();
    expect(sheetLayer()).not.toBeNull();
    expect(keyboardMarked()).toBe(false);
  });

  // Признак клавиатуры снимает и закрытие, которое родитель сделал сам.
  it('drops the keyboard mark when the parent closes a controlled sheet', async () => {
    const wrapper = mount(Select, {
      props: { label: 'Город', options, presentation: 'sheet' as const, open: true },
      attachTo: document.body,
    });
    await flushPromises();
    await wrapper.get('[role="combobox"]').trigger('keydown', { key: 'ArrowDown' });
    expect(listbox()?.classList.contains(selectClassNames.listKeyboard)).toBe(true);

    await wrapper.setProps({ open: false });
    await flushPromises();
    await wrapper.setProps({ open: true });
    await flushPromises();

    expect(listbox()?.classList.contains(selectClassNames.listKeyboard)).toBe(false);
  });

  // Флага «ждём план» у листа нет: координат он не получает, а список виден сразу.
  it('scrolls its list to the keyboard option without waiting for a plan', async () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      value: String(index + 1),
      label: `Option ${index + 1}`,
    }));
    const wrapper = mount(Select, {
      props: { label: 'Город', options: many, presentation: 'sheet' as const, defaultOpen: true },
      attachTo: document.body,
    });
    await flushPromises();

    const list = listbox() as HTMLElement;
    mockListGeometry(list, 100, 40);
    const field = wrapper.get('[role="combobox"]');
    for (let step = 0; step < 5; step += 1) {
      await field.trigger('keydown', { key: 'ArrowDown' });
    }

    // Шестой пункт (40 × 5 = 200) целиком в зоне высотой 100: 200 + 40 − 100.
    expect(list.scrollTop).toBe(140);
  });

  // Открытый сразу лист доводит выбранный пункт до видимой зоны. Плана, по
  // которому это делает панель, у листа нет, а индекс выставлен ещё в setup —
  // сигналом служит сам слой, вставленный в документ.
  it('scrolls a sheet opened from the start to the selected option', async () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      value: String(index + 1),
      label: `Option ${index + 1}`,
    }));
    // Геометрия на прототипе: список появляется вместе с монтированием, и
    // подменить её на готовом узле (`mockListGeometry`) уже поздно.
    const scrollTops = new WeakMap<Element, number>();
    vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) {
      return scrollTops.get(this) ?? 0;
    });
    vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (
      this: Element,
      next: number,
    ) {
      scrollTops.set(this, next);
    });
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const list = this.parentElement;
      if (this.getAttribute('role') === 'option' && list) {
        const index = Array.from(list.children).indexOf(this);
        return rect(0, index * 40 - (scrollTops.get(list) ?? 0), 200, 40);
      }
      return rect(0, 0, 200, 100);
    });

    mount(Select, {
      props: {
        label: 'Город',
        options: many,
        presentation: 'sheet' as const,
        defaultValue: '8',
        defaultOpen: true,
      },
      attachTo: document.body,
    });
    await flushPromises();

    // Восьмой пункт (40 × 7 = 280) целиком в зоне высотой 100: 280 + 40 − 100.
    expect((listbox() as HTMLElement).scrollTop).toBe(220);
  });

  // iOS ужимает клавиатурой только visual viewport: лист, прижатый к низу
  // слоя, ушёл бы под неё вместе со строкой поиска.
  it('lifts the sheet over the on-screen keyboard while open', async () => {
    const viewport = installVisualViewport(468);
    const removeListener = vi.spyOn(viewport, 'removeEventListener');
    try {
      const wrapper = mount(Select, {
        props: {
          label: 'Город',
          variant: 'search' as const,
          options,
          presentation: 'sheet' as const,
          defaultOpen: true,
        },
        attachTo: document.body,
      });
      await flushPromises();
      const layer = sheetLayer() as HTMLElement;
      // jsdom: окно 768 в высоту; 768 − 468.
      expect(layer.style.paddingBottom).toBe('300px');

      viewport.height = 768;
      viewport.dispatchEvent(new Event('resize'));
      expect(layer.style.paddingBottom).toBe('');

      await wrapper.get('[role="combobox"]').trigger('keydown', { key: 'Escape' });
      await flushPromises();
      expect(sheetLayer()).toBeNull();
      expect(removeListener).toHaveBeenCalledWith('resize', expect.any(Function));
      expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function));
    } finally {
      Reflect.deleteProperty(window, 'visualViewport');
    }
  });

  it('turns into a sheet on a narrow window by itself', async () => {
    installSheetMedia(true);
    mount(Select, {
      props: { label: 'Город', options, defaultOpen: true },
      attachTo: document.body,
    });
    await flushPromises();

    expect(sheetLayer()).not.toBeNull();
    expect(panel()).toBeNull();
  });

  // Переход через 768 при открытом списке не закрывает его, а меняет вид, и
  // строка поиска переезжает между полем и листом вместе с фокусом.
  it('switches the view of an open list and moves the focus with the search', async () => {
    const media = installSheetMedia(false);
    const wrapper = mount(Select, {
      props: { label: 'Город', variant: 'search' as const, options },
      attachTo: document.body,
    });
    const fieldInput = wrapper.get('input').element;
    await wrapper.get('input').trigger('click');
    await flushPromises();
    expect(panel()).not.toBeNull();
    expect(document.activeElement).toBe(fieldInput);

    await media.set(true);
    expect(panel()).toBeNull();
    expect(sheetLayer()).not.toBeNull();
    expect(wrapper.find('input').exists()).toBe(false);
    expect(document.activeElement).toBe(sheetSearch());

    await media.set(false);
    expect(sheetLayer()).toBeNull();
    expect(panel()).not.toBeNull();
    expect(document.activeElement).toBe(wrapper.get('input').element);
  });

  // Поверхность встроенному даёт контейнер, и лист на узком экране — тоже он.
  it('never turns an embedded list into a sheet', async () => {
    installSheetMedia(true);
    const wrapper = mount(Select, {
      props: { embedded: true, options, presentation: 'sheet' as const },
      attrs: named,
      attachTo: document.body,
    });
    await flushPromises();

    expect(sheetLayer()).toBeNull();
    expect(wrapper.element.contains(listbox())).toBe(true);
    expect(wrapper.get('input').attributes('id')).not.toMatch(/-search$/);
  });
});

/**
 * Открытый лист не сжимается (ADR-058, «Риски», п. 2; K-09). Лист прижат к
 * низу и высотой по содержимому: пока сужается выдача, его верх со строкой
 * поиска ехал бы вниз. Раскладку jsdom не считает — высоту поверхности
 * сообщает подменённый наблюдатель, удержание видно по инлайн-`min-height`.
 */
describe('Select sheet keeps its height', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const sheetLayer = () => document.body.querySelector<HTMLElement>(`.${selectClassNames.sheet}`);
  const surfaceOf = (): HTMLElement =>
    sheetLayer()?.querySelector<HTMLElement>(`:scope > .${sheetClassNames.surface}`) as HTMLElement;
  const panel = () => document.body.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);

  const mountSearch = (presentation?: 'panel' | 'sheet') =>
    mount(Select, {
      props: { label: 'Город', variant: 'search' as const, options, presentation },
      attachTo: document.body,
    });

  const openField = async (wrapper: ReturnType<typeof mountSearch>) => {
    await wrapper.get('[role="combobox"]').trigger('click');
    await flushPromises();
  };

  // «Доска»: 347 → 179 px. Удержание переживает каждый набранный символ —
  // выдачи нет в его источниках, — и пустая выдача остаётся в листе прежней
  // высоты.
  it('keeps the height it reached while the query narrows the list', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    await openField(mountSearch('sheet'));
    const surface = surfaceOf();

    sheet.resize(surface, 347);
    expect(surface.style.minHeight).toBe('min(347px, 50%)');

    await user.keyboard('Option 2');
    expect(optionEls()).toHaveLength(1);
    sheet.resize(surface, 179);
    expect(surface.style.minHeight).toBe('min(347px, 50%)');

    await user.keyboard('x');
    expect(optionEls()).toHaveLength(0);
    sheet.resize(surface, 120);
    expect(surface.style.minHeight).toBe('min(347px, 50%)');
  });

  // Высота, снятая до клавиатуры или поворота, выше потолка лист не поднимает:
  // `min-height` в CSS сильнее `max-height`, поэтому удержание — через `min()`.
  // Раскладку jsdom не считает: здесь видно только, что адаптер пишет `min()` с
  // потолком свёрнутого листа (50%, L3-24g) — открытый лист свёрнут; совпадение
  // потолка с `max-height` сторожит тест стилей.
  it('holds through min() with the ceiling of the sheet', async () => {
    const sheet = installSheetResize();
    await openField(mountSearch('sheet'));
    const surface = surfaceOf();

    sheet.resize(surface, 900);

    expect(surface.style.minHeight).toBe('min(900px, 50%)');
  });

  // Закрытие снимает удержание, и следующее открытие снова по содержимому.
  it('drops the hold on close and starts afresh on the next open', async () => {
    const sheet = installSheetResize();
    const wrapper = mountSearch('sheet');
    await openField(wrapper);
    const surface = surfaceOf();
    sheet.resize(surface, 347);

    await wrapper.get('[role="combobox"]').trigger('keydown', { key: 'Escape' });
    await flushPromises();

    expect(sheetLayer()).toBeNull();
    expect(surface.style.minHeight).toBe('');
    expect(sheet.observes(surface)).toBe(false);

    await openField(wrapper);
    const next = surfaceOf();
    expect(next.style.minHeight).toBe('');
    sheet.resize(next, 179);
    expect(next.style.minHeight).toBe('min(179px, 50%)');
  });

  // Панель от 768 стоит у поля, и её высоту держит план, а не удержание листа.
  it('leaves the panel alone', async () => {
    const sheet = installSheetResize();
    await openField(mountSearch('panel'));

    expect(panel()).not.toBeNull();
    expect(sheet.observes(panel())).toBe(false);
    expect(panel()?.style.minHeight).toBe('');
  });

  it('drops the hold as the window crosses 768 while open', async () => {
    const media = installSheetMedia(true);
    const sheet = installSheetResize();
    await openField(mountSearch());
    const surface = surfaceOf();
    sheet.resize(surface, 347);

    await media.set(false);

    expect(sheetLayer()).toBeNull();
    expect(surface.style.minHeight).toBe('');
    expect(sheet.observes(surface)).toBe(false);
    expect(panel()?.style.minHeight).toBe('');
  });
});

/**
 * Tab из листа (ревью #79): затемнение во весь экран не должно оставаться над
 * страницей, когда фокус ушёл на элемент под ним. Лист закрывается, а фокус идёт
 * своим порядком — от поля, как у панели.
 */
describe('Select sheet and Tab', () => {
  const sheetLayer = () => document.body.querySelector<HTMLElement>(`.${selectClassNames.sheet}`);

  const mountWithNeighbours = (props: Record<string, unknown>) =>
    mount(
      {
        render: () =>
          h('div', [
            h('button', { type: 'button', id: 'before' }, 'Before'),
            h(Select, { label: 'City', options, presentation: 'sheet', ...props }),
            h('button', { type: 'button', id: 'after' }, 'After'),
          ]),
      },
      { attachTo: document.body },
    );

  it('closes on Tab from the field and lets the focus move on', async () => {
    const user = userEvent.setup();
    mountWithNeighbours({ id: 'c' });

    await user.click(document.getElementById('c') as HTMLElement);
    await flushPromises();
    expect(sheetLayer()).not.toBeNull();

    await user.tab();
    await flushPromises();

    expect(sheetLayer()).toBeNull();
    expect(document.activeElement?.id).toBe('after');
  });

  // Из строки поиска Tab сначала возвращает фокус на поле, а дальше браузер
  // ведёт его своим порядком уже от поля (проверено в Chrome на React-витрине,
  // ветка та же). `user-event` в jsdom считает следующий узел от цели события,
  // поэтому здесь — только наша часть: лист снят, фокус на поле.
  it('closes on Tab from the sheet search and hands the focus to the field first', async () => {
    const user = userEvent.setup();
    mountWithNeighbours({ id: 'c', variant: 'search' });

    await user.click(document.getElementById('c') as HTMLElement);
    await flushPromises();
    const search = document.getElementById('c-search') as HTMLElement;
    expect(document.activeElement).toBe(search);

    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    search.dispatchEvent(tab);
    expect(document.activeElement?.id).toBe('c');
    await flushPromises();

    expect(tab.defaultPrevented).toBe(false);
    expect(sheetLayer()).toBeNull();
    expect(document.activeElement?.id).toBe('c');
  });

  it('closes on Shift+Tab and moves back from the field', async () => {
    const user = userEvent.setup();
    mountWithNeighbours({ id: 'c' });

    await user.click(document.getElementById('c') as HTMLElement);
    await flushPromises();
    await user.tab({ shift: true });
    await flushPromises();

    expect(sheetLayer()).toBeNull();
    expect(document.activeElement?.id).toBe('before');
  });
});

/**
 * Признак клавиатуры ставит не только стрелка в открытом списке (ревью #79,
 * Cursor): открыли клавишей — следующий Enter выберет активный пункт, набрали
 * запрос — Enter возьмёт первый пункт выдачи. В обоих случаях на `hover: none`
 * рамка нужна сразу. Открытие пальцем признак не ставит.
 */
describe('Select sheet keyboard mark on open and typing', () => {
  const keyboardMarked = () =>
    listbox()?.classList.contains(selectClassNames.listKeyboard) ?? false;

  it.each(['{Enter}', ' ', '{ArrowDown}', '{ArrowUp}'])(
    'marks the list opened by %s from the field',
    async (key) => {
      const user = userEvent.setup();
      const wrapper = mount(Select, {
        props: { label: 'Город', options, presentation: 'sheet' as const },
        attachTo: document.body,
      });
      (wrapper.get('[role="combobox"]').element as HTMLElement).focus();

      await user.keyboard(key);
      await flushPromises();

      expect(keyboardMarked()).toBe(true);
    },
  );

  it('marks the list once a query is typed in the sheet search', async () => {
    const user = userEvent.setup();
    mount(Select, {
      props: {
        id: 'c',
        variant: 'search' as const,
        label: 'Город',
        options,
        presentation: 'sheet' as const,
      },
      attachTo: document.body,
    });
    await user.click(document.getElementById('c') as HTMLElement);
    await flushPromises();
    expect(keyboardMarked()).toBe(false);

    await user.keyboard('Мос');
    await flushPromises();

    expect(keyboardMarked()).toBe(true);
  });

  it('leaves a list opened by a press unmarked', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Select, {
      props: { label: 'Город', options, presentation: 'sheet' as const },
      attachTo: document.body,
    });

    await user.click(wrapper.get('[role="combobox"]').element as HTMLElement);
    await flushPromises();

    expect(keyboardMarked()).toBe(false);
  });
});

/**
 * Протяжка указателем. jsdom не знает `PointerEvent` — мышиное событие с
 * `pointerId`, как в тестах ядра. Палец постоял перед отпусканием: броска нет.
 */
const swipe = async (target: Element, from: number, to: number): Promise<void> => {
  let time = 1000;
  const now = vi.spyOn(performance, 'now').mockImplementation(() => time);
  const pointer = (type: string, clientY: number): void => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
  };
  pointer('pointerdown', from);
  time += 10;
  pointer('pointermove', (from + to) / 2);
  time += 10;
  pointer('pointermove', to);
  time += 200;
  pointer('pointerup', to);
  now.mockRestore();
  await flushPromises();
};

describe('Select sheet detents and swipe', () => {
  const sheetLayer = () => document.body.querySelector<HTMLElement>(`.${selectClassNames.sheet}`);

  const mountSheet = async (props: Record<string, unknown> = {}) => {
    const wrapper = mount(Select, {
      props: {
        id: 'city',
        label: 'Город',
        options,
        presentation: 'sheet' as const,
        defaultOpen: true,
        ...props,
      },
      attachTo: document.body,
    });
    await flushPromises();
    const layer = sheetLayer() as HTMLElement;
    const surface = layer.querySelector<HTMLElement>(`.${sheetClassNames.surface}`) as HTMLElement;
    const handle = layer.querySelector<HTMLButtonElement>(
      `.${sheetClassNames.grabber}`,
    ) as HTMLButtonElement;
    return { wrapper, surface, handle };
  };

  // L3-24g: ручка — кнопка положения с подписями из i18n потребителя.
  it('toggles the detent on a press on the handle', async () => {
    const user = userEvent.setup();
    const { surface, handle } = await mountSheet({
      expandLabel: 'Развернуть',
      collapseLabel: 'Свернуть',
    });
    expect(surface.classList.contains(sheetClassNames.surfaceCollapsed)).toBe(true);
    expect(handle.getAttribute('aria-expanded')).toBe('false');
    expect(handle).toHaveAccessibleName('Развернуть');

    await user.click(handle);

    expect(surface.classList.contains(sheetClassNames.surfaceExpanded)).toBe(true);
    expect(handle.getAttribute('aria-expanded')).toBe('true');
    expect(handle).toHaveAccessibleName('Свернуть');
  });

  // Tab с ручки — как с выхода: лист немодален и закрывается уходом фокуса.
  it('closes the sheet on Tab from the handle', async () => {
    const user = userEvent.setup();
    const { handle } = await mountSheet();
    handle.focus();

    await user.tab();
    await flushPromises();

    expect(sheetLayer()).toBeNull();
  });

  // L3-15: смахнутый вниз лист закрывается, как нажатием на затемнение.
  it('closes the sheet swiped down by the handle', async () => {
    const { wrapper, handle } = await mountSheet();

    await swipe(handle, 100, 260);

    expect(sheetLayer()).toBeNull();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });
});
