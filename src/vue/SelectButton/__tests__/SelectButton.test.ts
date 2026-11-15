import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { selectButtonClassNames } from '../../../core';
import SelectButton from '../SelectButton.vue';

describe('SelectButton (vue, K-52)', () => {
  it('reads as one menu button: prefix, value, collapsed', () => {
    const wrapper = mount(SelectButton, {
      props: { prefix: 'Сортировка:' },
      slots: { default: 'Название, А → Я' },
    });

    const button = wrapper.get('button');
    expect(button.text().replace(/\s+/g, ' ')).toBe('Сортировка: Название, А → Я');
    expect(button.attributes('type')).toBe('button');
    expect(button.attributes('aria-haspopup')).toBe('menu');
    expect(button.attributes('aria-expanded')).toBe('false');
    expect(button.get('svg').attributes('aria-hidden')).toBe('true');
  });

  it('takes the prefix from the slot and goes without it when none is given', () => {
    const slotted = mount(SelectButton, {
      slots: { prefix: 'Сортировка:', default: 'Ключ' },
    });
    expect(slotted.get(`.${selectButtonClassNames.prefix}`).text()).toBe('Сортировка:');

    const bare = mount(SelectButton, { slots: { default: 'Создана, сначала новые' } });
    expect(bare.find(`.${selectButtonClassNames.prefix}`).exists()).toBe(false);
  });

  it('marks small, active and expanded and lets the click through', async () => {
    const clicks: number[] = [];
    const wrapper = mount(SelectButton, {
      props: { prefix: 'Сортировка:', size: 'small', active: true, expanded: true },
      slots: { default: 'Название, А → Я' },
      attrs: { onClick: () => clicks.push(1) },
    });

    const button = wrapper.get('button');
    expect(button.classes()).toEqual(
      expect.arrayContaining([
        selectButtonClassNames.small,
        selectButtonClassNames.active,
        selectButtonClassNames.expanded,
      ]),
    );
    expect(button.attributes('aria-expanded')).toBe('true');
    await button.trigger('click');
    expect(clicks).toHaveLength(1);
  });
});
