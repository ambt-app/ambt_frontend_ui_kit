import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { keyChipClassNames } from '../../../core';
import KeyChip from '../KeyChip.vue';

describe('KeyChip (vue)', () => {
  it('renders the key', () => {
    const wrapper = mount(KeyChip, { slots: { default: () => 'DEV-14' } });

    expect(wrapper.text()).toBe('DEV-14');
  });

  it('defaults to bordered 12px', () => {
    const wrapper = mount(KeyChip, { slots: { default: () => 'DEV' } });

    expect(wrapper.classes()).toContain(keyChipClassNames.root);
    expect(wrapper.classes()).toContain(keyChipClassNames.bordered);
    expect(wrapper.classes()).toContain(keyChipClassNames.size115);
  });

  it('applies variant and size', () => {
    const wrapper = mount(KeyChip, {
      props: { variant: 'plain', size: 11 },
      slots: { default: () => 'OPS' },
    });

    expect(wrapper.classes()).toContain(keyChipClassNames.plain);
    expect(wrapper.classes()).toContain(keyChipClassNames.size11);
  });

  it('merges the consumer class onto the root', () => {
    const wrapper = mount(KeyChip, {
      attrs: { class: 'card-key' },
      slots: { default: () => 'DEV' },
    });

    expect(wrapper.classes()).toContain('card-key');
  });
});
