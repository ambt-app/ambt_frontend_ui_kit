import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { separatorClassNames } from '../../../core/Separator';
import Separator from '../Separator.vue';

describe('Separator (vue)', () => {
  it('renders a horizontal separator', () => {
    const wrapper = mount(Separator);

    expect(wrapper.classes()).toContain(separatorClassNames.root);
    expect(wrapper.attributes('role')).toBe('separator');
    expect(wrapper.attributes('aria-orientation')).toBe('horizontal');
  });

  it('renders the line as a child element', () => {
    const wrapper = mount(Separator);

    expect(wrapper.find(`.${separatorClassNames.line}`).exists()).toBe(true);
  });

  it('merges the consumer class onto the root without duplicating it', () => {
    const wrapper = mount(Separator, { attrs: { class: 'menu-divider' } });

    // Строгое сравнение, а не toContain: без `inheritAttrs: false` fallthrough
    // class попал бы на root вторым путём и оказался бы здесь дважды.
    expect(wrapper.classes()).toEqual([separatorClassNames.root, 'menu-divider']);
  });

  it('forwards the rest of the attributes to the root', () => {
    const wrapper = mount(Separator, { attrs: { 'data-testid': 'menu-separator' } });

    expect(wrapper.attributes('data-testid')).toBe('menu-separator');
  });
});
