import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { clickableCardClassNames } from '../../../core';
import ClickableCard from '../ClickableCard.vue';

describe('ClickableCard (vue)', () => {
  it('renders the icon and the label slots', () => {
    const wrapper = mount(ClickableCard, {
      slots: { icon: () => 'ico', default: () => 'Create board' },
    });

    expect(wrapper.get(`.${clickableCardClassNames.icon}`).text()).toBe('ico');
    expect(wrapper.get(`.${clickableCardClassNames.label}`).text()).toBe('Create board');
  });

  it('omits the icon slot when it is absent', () => {
    const wrapper = mount(ClickableCard, { slots: { default: () => 'Create board' } });

    expect(wrapper.find(`.${clickableCardClassNames.icon}`).exists()).toBe(false);
  });

  // Кнопка без типа внутри формы отправляет её — умолчание обязано быть button.
  it('is a plain button by default and keeps an explicit type', () => {
    expect(mount(ClickableCard).get('button').attributes('type')).toBe('button');
    expect(
      mount(ClickableCard, { props: { type: 'submit' } })
        .get('button')
        .attributes('type'),
    ).toBe('submit');
  });

  it('keeps the consumer class alongside the root one', () => {
    const wrapper = mount(ClickableCard, { attrs: { class: 'tile' } });

    expect(wrapper.get('button').classes()).toEqual([clickableCardClassNames.root, 'tile']);
  });

  it('emits click', async () => {
    const wrapper = mount(ClickableCard, { slots: { default: () => 'Create' } });

    await wrapper.get('button').trigger('click');

    expect(wrapper.emitted('click')).toHaveLength(1);
  });
});
