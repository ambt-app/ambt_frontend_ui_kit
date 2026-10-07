import userEvent from '@testing-library/user-event';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { actionSheetClassNames } from '../../../core/ActionSheet';
import { selectionClassNames } from '../../../core/shared/selection';
import ActionSheet from '../ActionSheet.vue';
import ActionSheetItem from '../ActionSheetItem.vue';

describe('ActionSheet (vue)', () => {
  it('renders a menu with the grabber handle', () => {
    const wrapper = mount(ActionSheet);

    expect(wrapper.classes()).toContain(actionSheetClassNames.root);
    expect(wrapper.attributes('role')).toBe('menu');
    expect(wrapper.find(`.${actionSheetClassNames.handle}`).exists()).toBe(true);
  });

  it('labels the menu by its title', () => {
    const wrapper = mount(ActionSheet, { props: { title: 'DEV-14 · Починить импорт CSV' } });
    const title = wrapper.find(`.${actionSheetClassNames.title}`);

    expect(title.text()).toBe('DEV-14 · Починить импорт CSV');
    expect(wrapper.attributes('aria-labelledby')).toBe(title.attributes('id'));
  });

  it('takes the title from the slot over the prop', () => {
    const wrapper = mount(ActionSheet, {
      props: { title: 'DEV-14' },
      slots: { title: () => 'OPS-2 · Обновить сертификат' },
    });

    expect(wrapper.find(`.${actionSheetClassNames.title}`).text()).toBe(
      'OPS-2 · Обновить сертификат',
    );
  });

  it('leaves the menu unlabelled without a title', () => {
    const wrapper = mount(ActionSheet);

    expect(wrapper.find(`.${actionSheetClassNames.title}`).exists()).toBe(false);
    expect(wrapper.attributes('aria-labelledby')).toBeUndefined();
  });

  it('merges the consumer class onto the root', () => {
    const wrapper = mount(ActionSheet, { attrs: { class: 'task-sheet' } });

    expect(wrapper.classes()).toContain(actionSheetClassNames.root);
    expect(wrapper.classes()).toContain('task-sheet');
  });
});

describe('ActionSheetItem (vue)', () => {
  it('renders a menuitem button', () => {
    const wrapper = mount(ActionSheetItem, { slots: { default: () => 'В архив' } });

    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.attributes('role')).toBe('menuitem');
    expect(wrapper.attributes('disabled')).toBeUndefined();
    expect(wrapper.classes()).toContain(actionSheetClassNames.item);
    expect(wrapper.classes()).toContain(actionSheetClassNames.itemNormal);
    expect(wrapper.find(`.${actionSheetClassNames.itemLabel}`).text()).toBe('В архив');
  });

  it('keeps the native type overridable', () => {
    const wrapper = mount(ActionSheetItem, {
      props: { type: 'submit' },
      slots: { default: () => 'В архив' },
    });

    expect(wrapper.attributes('type')).toBe('submit');
  });

  it('applies the danger tone', () => {
    const wrapper = mount(ActionSheetItem, { props: { tone: 'danger' } });

    expect(wrapper.classes()).toContain(actionSheetClassNames.itemDanger);
  });

  it('disables the button, marks the root and swallows the click', async () => {
    const onClick = vi.fn();
    const wrapper = mount(ActionSheetItem, {
      props: { tone: 'danger', disabled: true },
      attrs: { onClick },
      slots: { default: () => 'В архив' },
    });

    await wrapper.trigger('click');

    expect(wrapper.attributes('disabled')).toBeDefined();
    // Тон вытеснен, а не сложен с disabled — как в React и в PopupItem.
    expect(wrapper.classes()).toContain(actionSheetClassNames.itemDisabled);
    expect(wrapper.classes()).not.toContain(actionSheetClassNames.itemDanger);
    expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    expect(onClick).not.toHaveBeenCalled();
  });

  // Лист меню с клавиатурой: погашенный пункт фокус принимает, но не выбирается.
  it('keeps a disabled item focusable when asked but never activates it', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const wrapper = mount(ActionSheetItem, {
      props: { disabled: true, focusableWhenDisabled: true },
      attrs: { onClick },
      slots: { default: () => 'В архив' },
      attachTo: document.body,
    });
    const item = wrapper.element as HTMLButtonElement;

    expect(item.disabled).toBe(false);
    expect(wrapper.attributes('aria-disabled')).toBe('true');
    expect(wrapper.classes()).toContain(actionSheetClassNames.itemDisabled);

    await user.click(item);
    expect(document.activeElement).toBe(item);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onClick).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('renders icon, label and trailing in the layout order', () => {
    const wrapper = mount(ActionSheetItem, {
      slots: {
        default: () => 'В архив',
        icon: () => h('span', { 'data-testid': 'icon' }),
        trailing: () => h('span', { 'data-testid': 'trailing' }),
      },
    });

    expect([...wrapper.element.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemIcon,
      actionSheetClassNames.itemLabel,
      actionSheetClassNames.itemTrailing,
    ]);
    expect(wrapper.find(`.${actionSheetClassNames.itemIcon} [data-testid="icon"]`).exists()).toBe(
      true,
    );
    expect(
      wrapper.find(`.${actionSheetClassNames.itemTrailing} [data-testid="trailing"]`).exists(),
    ).toBe(true);
  });

  // Подсказка второй строкой: подпись и подсказка — одна колонка на месте подписи.
  it('renders the hint as a second line in one column with the label', () => {
    const wrapper = mount(ActionSheetItem, {
      props: { hint: 'В доске нет колонок — задачу принять некуда' },
      slots: {
        default: () => 'ARC · Архив',
        icon: () => h('span', { 'data-testid': 'icon' }),
        trailing: () => h('span', { 'data-testid': 'trailing' }),
      },
    });

    const text = wrapper.get(`.${actionSheetClassNames.itemText}`).element;

    expect([...wrapper.element.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemIcon,
      actionSheetClassNames.itemText,
      actionSheetClassNames.itemTrailing,
    ]);
    expect([...text.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemLabel,
      actionSheetClassNames.itemHint,
    ]);
    expect(text.children[1]?.textContent?.trim()).toBe(
      'В доске нет колонок — задачу принять некуда',
    );
    // Пункт с подсказкой растёт от высоты 56 (правило модификатора в styles.scss).
    expect(wrapper.classes()).toContain(actionSheetClassNames.itemWithHint);
  });

  // Имя пункта — подпись, подсказка — описание; описание потребителя остаётся.
  it('describes the item by its hint next to the description of the consumer', async () => {
    const wrapper = mount(ActionSheetItem, {
      props: { hint: 'В доске нет колонок — задачу принять некуда' },
      slots: { default: () => 'ARC · Архив' },
      attachTo: document.body,
    });

    const id = wrapper.get(`.${actionSheetClassNames.itemHint}`).attributes('id') as string;

    expect(id).toBeTruthy();
    expect(wrapper.attributes('aria-describedby')).toBe(id);
    expect(wrapper.element).toHaveAccessibleName('ARC · Архив');
    expect(wrapper.element).toHaveAccessibleDescription(
      'В доске нет колонок — задачу принять некуда',
    );

    await wrapper.setProps({ hint: undefined });
    expect(wrapper.attributes('aria-describedby')).toBeUndefined();
    wrapper.unmount();

    const described = mount(ActionSheetItem, {
      props: { hint: 'В доске нет колонок' },
      attrs: { 'aria-describedby': 'board-note' },
      slots: { default: () => 'ARC · Архив' },
    });
    const hintId = described.get(`.${actionSheetClassNames.itemHint}`).attributes('id');
    expect(described.attributes('aria-describedby')).toBe(`board-note ${hintId}`);
  });

  it('takes the hint from the slot over the prop', () => {
    const wrapper = mount(ActionSheetItem, {
      props: { hint: 'Из пропа' },
      slots: { default: () => 'ARC · Архив', hint: () => 'В доске нет колонок' },
    });

    expect(wrapper.get(`.${actionSheetClassNames.itemHint}`).text()).toBe('В доске нет колонок');
  });

  // Объект слотов нереактивен: вид, закешированный по слотам первого рендера, не
  // заметил бы подсказку, появившуюся позже.
  it('picks up a hint slot that appears after mount', async () => {
    const withHint = ref(false);
    const Host = defineComponent({
      setup: () => () =>
        h(
          ActionSheetItem,
          { disabled: true, focusableWhenDisabled: true },
          withHint.value
            ? { default: () => 'ARC · Архив', hint: () => 'В доске нет колонок' }
            : { default: () => 'ARC · Архив' },
        ),
    });
    const wrapper = mount(Host);
    expect(wrapper.find(`.${actionSheetClassNames.itemHint}`).exists()).toBe(false);

    withHint.value = true;
    await nextTick();

    const hint = wrapper.get(`.${actionSheetClassNames.itemHint}`);
    expect(hint.text()).toBe('В доске нет колонок');
    expect(wrapper.get('button').attributes('aria-describedby')).toBe(hint.attributes('id'));
    expect(wrapper.get('button').classes()).toContain(actionSheetClassNames.itemWithHint);
  });

  // Без подсказки разметка прежняя: ни колонки, ни пустого узла, ни описания.
  it('keeps the markup without a hint', async () => {
    const wrapper = mount(ActionSheetItem, { slots: { default: () => 'ARC · Архив' } });

    expect([...wrapper.element.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemLabel,
    ]);
    expect(wrapper.attributes('aria-describedby')).toBeUndefined();

    await wrapper.setProps({ hint: '' });

    expect([...wrapper.element.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemLabel,
    ]);
    expect(wrapper.classes()).not.toContain(actionSheetClassNames.itemWithHint);
    expect(wrapper.attributes('aria-describedby')).toBeUndefined();
  });

  // Лист меню с клавиатурой: погашенный пункт в фокусе, причина читается у него,
  // и подсказка лежит не внутри подписи.
  it('describes a focusable disabled item by its hint outside the label', async () => {
    const user = userEvent.setup();
    const wrapper = mount(ActionSheetItem, {
      props: {
        disabled: true,
        focusableWhenDisabled: true,
        hint: 'В доске нет колонок — задачу принять некуда',
      },
      slots: { default: () => 'ARC · Архив' },
      attachTo: document.body,
    });
    const item = wrapper.element as HTMLButtonElement;
    const hint = wrapper.get(`.${actionSheetClassNames.itemHint}`).element;

    expect(wrapper.classes()).toContain(actionSheetClassNames.itemDisabled);
    expect(hint.closest(`.${actionSheetClassNames.itemLabel}`)).toBeNull();
    expect(hint.parentElement?.className).toBe(actionSheetClassNames.itemText);

    await user.click(item);

    expect(document.activeElement).toBe(item);
    expect(item).toHaveAccessibleDescription('В доске нет колонок — задачу принять некуда');
    wrapper.unmount();
  });

  // Ось списка выбора — как у `PopupItem`; без пропа колонки нет.
  it('puts the selection column first and the dot only into the selected item', () => {
    const picked = mount(ActionSheetItem, {
      props: { selected: true },
      slots: { default: () => 'В работе' },
    });
    const idle = mount(ActionSheetItem, {
      props: { selected: false },
      slots: { default: () => 'Готово' },
    });
    const plain = mount(ActionSheetItem, { slots: { default: () => 'Без оси' } });

    expect([...picked.element.children].map((child) => child.className)).toEqual([
      selectionClassNames.slot,
      actionSheetClassNames.itemLabel,
    ]);
    expect(picked.classes()).toContain(actionSheetClassNames.itemSelected);
    expect(picked.find(`.${selectionClassNames.dot}`).exists()).toBe(true);
    expect(idle.classes()).not.toContain(actionSheetClassNames.itemSelected);
    expect(idle.get(`.${selectionClassNames.slot}`).element.children).toHaveLength(0);
    expect(plain.find(`.${selectionClassNames.slot}`).exists()).toBe(false);
  });

  it('drops the icon and trailing slots when nothing is passed', () => {
    const wrapper = mount(ActionSheetItem, { slots: { default: () => 'В архив' } });

    expect(wrapper.find(`.${actionSheetClassNames.itemIcon}`).exists()).toBe(false);
    expect(wrapper.find(`.${actionSheetClassNames.itemTrailing}`).exists()).toBe(false);
    expect(wrapper.find(`.${actionSheetClassNames.itemLabel}`).exists()).toBe(true);
  });

  it('merges the consumer class onto the root', () => {
    const wrapper = mount(ActionSheetItem, { attrs: { class: 'archive-item' } });

    expect(wrapper.classes()).toContain(actionSheetClassNames.item);
    expect(wrapper.classes()).toContain('archive-item');
  });
});
