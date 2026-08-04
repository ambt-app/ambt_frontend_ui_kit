import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { badgeClassNames } from '../../../core';
import Badge from '../Badge.vue';

describe('Badge (vue)', () => {
  it('renders text content', () => {
    const wrapper = mount(Badge, {
      slots: { default: () => 'Label' },
    });

    expect(wrapper.text()).toBe('Label');
  });

  it('defaults to the brand status class', () => {
    const wrapper = mount(Badge, {
      slots: { default: () => 'Label' },
    });

    expect(wrapper.classes()).toContain(badgeClassNames.root);
    expect(wrapper.classes()).toContain(badgeClassNames.brand);
  });

  it('applies the class for the given status', () => {
    const wrapper = mount(Badge, {
      props: { status: 'success' },
      slots: { default: () => 'Ok' },
    });

    expect(wrapper.classes()).toContain(badgeClassNames.success);
  });

  it('merges the consumer className onto the root', () => {
    const wrapper = mount(Badge, {
      props: { status: 'info' },
      attrs: { class: 'page-badge' },
      slots: { default: () => 'Info' },
    });

    expect(wrapper.classes()).toContain(badgeClassNames.root);
    expect(wrapper.classes()).toContain(badgeClassNames.info);
    expect(wrapper.classes()).toContain('page-badge');
  });
});
