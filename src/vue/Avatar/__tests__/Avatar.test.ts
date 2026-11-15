import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { avatarClassNames } from '../../../core';
import Avatar from '../Avatar.vue';

describe('Avatar (vue)', () => {
  it('renders the initials', () => {
    const wrapper = mount(Avatar, { slots: { default: () => 'КК' } });

    expect(wrapper.text()).toBe('КК');
  });

  it('defaults to 24px and the primary tone', () => {
    const wrapper = mount(Avatar, { slots: { default: () => 'КК' } });

    expect(wrapper.classes()).toContain(avatarClassNames.root);
    expect(wrapper.classes()).toContain(avatarClassNames.size24);
    expect(wrapper.classes()).toContain(avatarClassNames.primary);
  });

  it('applies size and tone', () => {
    const wrapper = mount(Avatar, {
      props: { size: 30, tone: 'on-color' },
      slots: { default: () => 'АС' },
    });

    expect(wrapper.classes()).toContain(avatarClassNames.size30);
    expect(wrapper.classes()).toContain(avatarClassNames.onColor);
  });

  // Кегль 9 у плашки 20 держит сам класс стороны, без модификаторов (прототип :492, :1152).
  it('renders the 20px plate with the size class alone', () => {
    const wrapper = mount(Avatar, {
      props: { size: 20 },
      slots: { default: () => 'МС' },
    });

    expect(wrapper.classes()).toEqual([
      avatarClassNames.root,
      avatarClassNames.size20,
      avatarClassNames.primary,
    ]);
  });

  it('merges the consumer class onto the root', () => {
    const wrapper = mount(Avatar, {
      attrs: { class: 'row-avatar' },
      slots: { default: () => 'МО' },
    });

    expect(wrapper.classes()).toContain('row-avatar');
  });

  // Паритет с React (K-46): фото, откат на инициалы, заглушка бывшего.
  it('renders a photo and falls back to the initials when it breaks', async () => {
    const wrapper = mount(Avatar, {
      props: { src: '/photo.png', alt: 'К. Кузнецова' },
      slots: { default: () => 'КК' },
    });

    const img = wrapper.find('img');
    expect(img.classes()).toContain(avatarClassNames.image);
    expect(img.attributes('alt')).toBe('К. Кузнецова');
    await img.trigger('error');
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.text()).toBe('КК');
  });

  it('draws the former member placeholder without initials', () => {
    const wrapper = mount(Avatar, { props: { tone: 'former' } });

    expect(wrapper.classes()).toContain(avatarClassNames.former);
    expect(wrapper.find('svg').attributes('aria-hidden')).toBe('true');
  });
});
