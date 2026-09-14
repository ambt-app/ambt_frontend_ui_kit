import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { cardClassNames } from '../../../core';
import Card, { CardActions } from '../index';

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

  // Ось без модификатора бесполезна: стили прячут действия только под ним.
  it('marks the root actions-on-hover only when asked', () => {
    const plain = mount(Card, { props: { title: 'Title' } });
    const onHover = mount(Card, { props: { title: 'Title', actionsOnHover: true } });

    expect(plain.classes()).not.toContain(cardClassNames.actionsOnHover);
    expect(onHover.classes()).toContain(cardClassNames.actionsOnHover);
  });

  // Меню открыто, указатель ушёл в поповер — «⋯» остаётся видимой
  // (прототип :2520, :2532). Переключение пропа на живом экземпляре: так
  // живёт потребитель, меню открывается и закрывается на той же карточке.
  it('keeps actions visible while they are active and hides them again after', async () => {
    const wrapper = mount(Card, {
      props: { actionsOnHover: true, actionsActive: true },
      slots: { default: () => 'Body' },
    });

    expect(wrapper.classes()).not.toContain(cardClassNames.actionsOnHover);

    await wrapper.setProps({ actionsActive: false });

    expect(wrapper.classes()).toContain(cardClassNames.actionsOnHover);
  });

  // Kebab-case атрибута — так ось пишут в шаблоне, и булев каст Vue обязан её
  // понять без явного `:actions-on-hover="true"`.
  it('accepts the axes as bare kebab-case attributes in a template', () => {
    const wrapper = mount({
      components: { Card },
      template: '<Card actions-on-hover actions-active>Body</Card>',
    });

    expect(wrapper.classes()).not.toContain(cardClassNames.actionsOnHover);
    expect(
      mount({ components: { Card }, template: '<Card actions-on-hover>Body</Card>' }).classes(),
    ).toContain(cardClassNames.actionsOnHover);
  });

  // Полная строка: `classes()` прошёл бы и при классе потребителя не последним.
  it('keeps the consumer className last with every axis on', () => {
    const wrapper = mount(Card, {
      props: { interactive: true, compact: true, actionsOnHover: true },
      attrs: { class: 'kanban-card' },
      slots: { default: () => 'Body' },
    });

    expect(wrapper.attributes('class')).toBe(
      `${cardClassNames.root} ${cardClassNames.interactive} ${cardClassNames.compact} ${cardClassNames.actionsOnHover} kanban-card`,
    );
  });
});

describe('CardActions (vue)', () => {
  // Класс слота шапки — на обёртке в содержимом: стили оси ищут именно его.
  it('wraps content actions in a span with the actions class', () => {
    const wrapper = mount(Card, {
      props: { actionsOnHover: true },
      slots: {
        default: () => h('div', [h('span', 'DEV-14'), h(CardActions, () => h('button', 'More'))]),
      },
    });

    const actions = wrapper.get(`.${cardClassNames.content} .${cardClassNames.actions}`);

    expect(actions.element.tagName).toBe('SPAN');
    expect(actions.attributes('class')).toBe(cardClassNames.actions);
    expect(actions.text()).toBe('More');
  });

  it('passes attributes through and keeps the consumer className last', () => {
    const wrapper = mount(CardActions, {
      attrs: { class: 'card-menu', 'aria-label': 'Task actions' },
      slots: { default: () => 'More' },
    });

    expect(wrapper.attributes('class')).toBe(`${cardClassNames.actions} card-menu`);
    expect(wrapper.attributes('aria-label')).toBe('Task actions');
  });
});
