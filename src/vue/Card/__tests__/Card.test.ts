import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { cardClassNames } from '../../../core';
import Card from '../Card.vue';

describe('Card (vue)', () => {
  it('renders the title and content', () => {
    const wrapper = mount(Card, {
      props: { title: 'Title' },
      slots: { default: () => 'Body' },
    });

    expect(wrapper.get(`.${cardClassNames.title}`).text()).toBe('Title');
    expect(wrapper.get(`.${cardClassNames.title}`).element.tagName).toBe('P');
    expect(wrapper.get(`.${cardClassNames.content}`).text()).toBe('Body');
  });

  it('omits the title block when title and title slot are absent', () => {
    const wrapper = mount(Card, {
      slots: { default: () => 'Body' },
    });

    expect(wrapper.find(`.${cardClassNames.header}`).exists()).toBe(false);
    expect(wrapper.find(`.${cardClassNames.title}`).exists()).toBe(false);
    expect(wrapper.get(`.${cardClassNames.content}`).text()).toBe('Body');
  });

  it('prefers the title slot over the title prop', () => {
    const wrapper = mount(Card, {
      props: { title: 'Prop title' },
      slots: { title: () => 'Slot title' },
    });

    expect(wrapper.get(`.${cardClassNames.title}`).text()).toBe('Slot title');
  });

  it('omits the content block when the default slot is absent', () => {
    const wrapper = mount(Card, {
      props: { title: 'Title' },
    });

    expect(wrapper.get(`.${cardClassNames.title}`).text()).toBe('Title');
    expect(wrapper.find(`.${cardClassNames.content}`).exists()).toBe(false);
  });

  it('merges the consumer className onto the root', () => {
    const wrapper = mount(Card, {
      props: { title: 'Title' },
      attrs: { class: 'dashboard-card' },
    });

    expect(wrapper.classes()).toContain(cardClassNames.root);
    expect(wrapper.classes()).toContain('dashboard-card');
  });

  it('renders the actions slot next to the title', () => {
    const wrapper = mount(Card, {
      props: { title: 'Title' },
      slots: {
        actions: () => 'Edit',
        default: () => 'Body',
      },
    });

    expect(wrapper.find(`.${cardClassNames.header}`).exists()).toBe(true);
    expect(wrapper.get(`.${cardClassNames.actions}`).text()).toBe('Edit');
  });

  it('renders the header with only actions and no title', () => {
    const wrapper = mount(Card, {
      slots: {
        actions: () => 'Edit',
        default: () => 'Body',
      },
    });

    expect(wrapper.find(`.${cardClassNames.title}`).exists()).toBe(false);
    expect(wrapper.get(`.${cardClassNames.actions}`).text()).toBe('Edit');
  });

  it('renders titleAs="div" instead of the default p', () => {
    const wrapper = mount(Card, {
      props: { title: 'Title', titleAs: 'div' },
    });

    expect(wrapper.get(`.${cardClassNames.title}`).element.tagName).toBe('DIV');
  });

  it('marks the root interactive only when asked', () => {
    const plain = mount(Card, { props: { title: 'Title' } });
    const interactive = mount(Card, { props: { title: 'Title', interactive: true } });

    expect(plain.classes()).not.toContain(cardClassNames.interactive);
    expect(interactive.classes()).toContain(cardClassNames.interactive);
  });

  it('marks the root compact only when asked', () => {
    const plain = mount(Card, { props: { title: 'Title' } });
    const compact = mount(Card, { props: { title: 'Title', compact: true } });

    expect(plain.classes()).not.toContain(cardClassNames.compact);
    expect(compact.classes()).toContain(cardClassNames.compact);
  });
});
