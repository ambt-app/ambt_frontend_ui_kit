import userEvent from '@testing-library/user-event';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import { actionSheetClassNames } from '../../../core/ActionSheet';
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
