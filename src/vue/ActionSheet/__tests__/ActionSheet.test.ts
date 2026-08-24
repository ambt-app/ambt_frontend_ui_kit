import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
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

    expect(wrapper.classes()).toContain('task-sheet');
  });
});

describe('ActionSheetItem (vue)', () => {
  it('renders a menuitem button', () => {
    const wrapper = mount(ActionSheetItem, { slots: { default: () => 'В архив' } });

    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.attributes('role')).toBe('menuitem');
    expect(wrapper.classes()).toContain(actionSheetClassNames.itemNormal);
    expect(wrapper.find(`.${actionSheetClassNames.itemLabel}`).text()).toBe('В архив');
  });

  it('applies the danger tone', () => {
    const wrapper = mount(ActionSheetItem, { props: { tone: 'danger' } });

    expect(wrapper.classes()).toContain(actionSheetClassNames.itemDanger);
  });

  it('disables the button and marks the root', () => {
    const wrapper = mount(ActionSheetItem, { props: { disabled: true } });

    expect(wrapper.attributes('disabled')).toBeDefined();
    expect(wrapper.classes()).toContain(actionSheetClassNames.itemDisabled);
  });

  it('renders icon and trailing slots only when passed', () => {
    const bare = mount(ActionSheetItem, { slots: { default: () => 'В архив' } });

    expect(bare.find(`.${actionSheetClassNames.itemIcon}`).exists()).toBe(false);
    expect(bare.find(`.${actionSheetClassNames.itemTrailing}`).exists()).toBe(false);

    const filled = mount(ActionSheetItem, {
      slots: {
        default: () => 'В архив',
        icon: () => h('span', { 'data-testid': 'icon' }),
        trailing: () => h('span', { 'data-testid': 'trailing' }),
      },
    });

    expect(filled.find(`.${actionSheetClassNames.itemIcon} [data-testid="icon"]`).exists()).toBe(
      true,
    );
    expect(
      filled.find(`.${actionSheetClassNames.itemTrailing} [data-testid="trailing"]`).exists(),
    ).toBe(true);
  });

  it('merges the consumer class onto the root', () => {
    const wrapper = mount(ActionSheetItem, { attrs: { class: 'archive-item' } });

    expect(wrapper.classes()).toContain('archive-item');
  });
});
