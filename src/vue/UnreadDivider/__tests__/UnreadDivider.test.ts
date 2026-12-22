import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { unreadDividerClassNames } from '../../../core';
import UnreadDivider from '../UnreadDivider.vue';

describe('UnreadDivider (vue)', () => {
  it('is a separator named by its label', () => {
    const wrapper = mount(UnreadDivider, { props: { label: 'Новые сообщения' } });

    expect(wrapper.attributes('role')).toBe('separator');
    expect(wrapper.attributes('aria-label')).toBe('Новые сообщения');
    expect(wrapper.classes()).toContain(unreadDividerClassNames.root);
    expect(wrapper.text()).toBe('Новые сообщения');
  });

  it('hides the line from assistive tech', () => {
    const wrapper = mount(UnreadDivider, { props: { label: 'New messages' } });

    expect(wrapper.find(`.${unreadDividerClassNames.line}`).attributes('aria-hidden')).toBe('true');
  });

  it('keeps the name when the label slot is replaced', () => {
    const wrapper = mount(UnreadDivider, {
      props: { label: 'Новые сообщения' },
      slots: { default: () => 'Новые · 3' },
    });

    expect(wrapper.attributes('aria-label')).toBe('Новые сообщения');
    expect(wrapper.text()).toBe('Новые · 3');
  });

  it('merges the consumer class', () => {
    const wrapper = mount(UnreadDivider, { props: { label: 'x' }, attrs: { class: 'feed-new' } });

    expect(wrapper.classes()).toContain('feed-new');
  });
});
