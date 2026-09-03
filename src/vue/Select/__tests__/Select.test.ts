import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { selectClassNames } from '../../../core';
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
