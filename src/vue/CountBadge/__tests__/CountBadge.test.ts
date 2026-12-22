import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { countBadgeClassNames } from '../../../core';
import CountBadge from '../CountBadge.vue';

describe('CountBadge (vue)', () => {
  it('renders the number', () => {
    const wrapper = mount(CountBadge, { props: { count: 9 } });

    expect(wrapper.text()).toBe('9');
    expect(wrapper.classes()).toContain(countBadgeClassNames.root);
  });

  it('caps the number at 99+', () => {
    expect(mount(CountBadge, { props: { count: 140 } }).text()).toBe('99+');
  });

  it('renders nothing at zero', () => {
    expect(mount(CountBadge, { props: { count: 0 } }).html()).toBe('<!--v-if-->');
  });

  it('is decorative by default and lets the consumer give it a name', () => {
    expect(mount(CountBadge, { props: { count: 3 } }).attributes('aria-hidden')).toBe('true');

    const named = mount(CountBadge, {
      props: { count: 3 },
      attrs: { 'aria-hidden': 'false', 'aria-label': 'Непрочитанных: 3' },
    });
    expect(named.attributes('aria-hidden')).toBe('false');
    expect(named.attributes('aria-label')).toBe('Непрочитанных: 3');
  });

  it('draws the ring only on request and merges the consumer class', () => {
    const plain = mount(CountBadge, { props: { count: 2 }, attrs: { class: 'rail-badge' } });
    expect(plain.classes()).not.toContain(countBadgeClassNames.ringed);
    expect(plain.classes()).toContain('rail-badge');

    expect(mount(CountBadge, { props: { count: 2, ringed: true } }).classes()).toContain(
      countBadgeClassNames.ringed,
    );
  });
});
