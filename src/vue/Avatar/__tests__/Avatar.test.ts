import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { avatarClassNames } from '../../../core';
import Avatar from '../Avatar.vue';

describe('Avatar (vue)', () => {
  it('renders the initials', () => {
    const wrapper = mount(Avatar, { slots: { default: () => 'КК' } });

    expect(wrapper.text()).toBe('КК');
  });

  it('defaults to 36px and the secondary tone', () => {
    const wrapper = mount(Avatar, { slots: { default: () => 'КК' } });

    expect(wrapper.classes()).toContain(avatarClassNames.root);
    expect(wrapper.classes()).toContain(avatarClassNames.size36);
    expect(wrapper.classes()).toContain(avatarClassNames.secondary);
  });

  it('applies size and tone', () => {
    const wrapper = mount(Avatar, {
      props: { size: 40, tone: 'on-color' },
      slots: { default: () => 'АС' },
    });

    expect(wrapper.classes()).toContain(avatarClassNames.size40);
    expect(wrapper.classes()).toContain(avatarClassNames.onColor);
  });

  it('merges the consumer class onto the root', () => {
    const wrapper = mount(Avatar, {
      attrs: { class: 'row-avatar' },
      slots: { default: () => 'МО' },
    });

    expect(wrapper.classes()).toContain('row-avatar');
  });
});
