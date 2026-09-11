import { getByRole } from '@testing-library/dom';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import { fieldButtonClassNames } from '../../../core';
import FieldButton from '../FieldButton.vue';

const base = { label: 'Доска', value: 'Разработка' };

describe('FieldButton (vue)', () => {
  it('renders a plain button with label and value', () => {
    const wrapper = mount(FieldButton, { props: base });

    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.classes()).toContain(fieldButtonClassNames.root);
    expect(wrapper.classes()).toContain(fieldButtonClassNames.normal);
    expect(wrapper.find(`.${fieldButtonClassNames.label}`).text()).toBe('Доска');
    expect(wrapper.find(`.${fieldButtonClassNames.value}`).text()).toBe('Разработка');
  });

  // Без aria-hidden каретка вошла бы в имя: «Доска Разработка ▾».
  it('keeps the caret out of the accessible name', () => {
    const wrapper = mount(FieldButton, { props: base, attachTo: document.body });

    expect(getByRole(document.body, 'button', { name: 'Доска Разработка' })).toBe(wrapper.element);
    const caret = wrapper.find(`.${fieldButtonClassNames.caret}`);
    expect(caret.text()).toBe('▾');
    expect(caret.attributes('aria-hidden')).toBe('true');

    wrapper.unmount();
  });

  it('lets the value slot override the value prop', () => {
    const wrapper = mount(FieldButton, {
      props: { label: 'Исполнитель', value: 'строка' },
      slots: { value: () => h('strong', 'А. Соколов') },
    });

    const value = wrapper.find(`.${fieldButtonClassNames.value}`);
    expect(value.find('strong').text()).toBe('А. Соколов');
    expect(value.text()).not.toContain('строка');
  });

  it('announces a closed dialog popup by default', () => {
    const wrapper = mount(FieldButton, { props: base });

    expect(wrapper.attributes('aria-haspopup')).toBe('dialog');
    expect(wrapper.attributes('aria-expanded')).toBe('false');
    expect(wrapper.classes()).not.toContain(fieldButtonClassNames.expanded);
  });

  it('passes the listbox popup kind', () => {
    const wrapper = mount(FieldButton, { props: { ...base, haspopup: 'listbox' } });

    expect(wrapper.attributes('aria-haspopup')).toBe('listbox');
  });

  it('marks the open popover', () => {
    const wrapper = mount(FieldButton, { props: { ...base, expanded: true } });

    expect(wrapper.attributes('aria-expanded')).toBe('true');
    expect(wrapper.classes()).toContain(fieldButtonClassNames.expanded);
  });

  it('applies tone and mono', () => {
    const wrapper = mount(FieldButton, {
      props: { label: 'Метка', value: 'backend', tone: 'muted', mono: true },
    });

    expect(wrapper.classes()).toContain(fieldButtonClassNames.muted);
    expect(wrapper.classes()).toContain(fieldButtonClassNames.mono);
  });

  it('forwards the native click', async () => {
    const onClick = vi.fn();
    const wrapper = mount(FieldButton, { props: base, attrs: { onClick } });

    await wrapper.trigger('click');

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // Якорь поповера: корень экземпляра — сама кнопка.
  it('exposes the button as the instance root', () => {
    const wrapper = mount(FieldButton, { props: base });

    expect(wrapper.vm.$el).toBe(wrapper.element);
    expect(wrapper.vm.$el.tagName).toBe('BUTTON');
  });

  it('disables the button natively', () => {
    const wrapper = mount(FieldButton, { props: { ...base, disabled: true } });

    expect(wrapper.attributes('disabled')).toBeDefined();
  });

  // Архивная задача: не кнопка, без каретки, щелчок ничего не делает.
  it('renders read-only as a static tile', async () => {
    const onClick = vi.fn();
    const wrapper = mount(FieldButton, {
      props: { ...base, readOnly: true, expanded: true, disabled: true },
      attrs: { onClick },
    });

    expect(wrapper.element.tagName).toBe('DIV');
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.find(`.${fieldButtonClassNames.caret}`).exists()).toBe(false);
    expect(wrapper.classes()).toContain(fieldButtonClassNames.readOnly);
    expect(wrapper.attributes('aria-expanded')).toBeUndefined();
    expect(wrapper.attributes('aria-haspopup')).toBeUndefined();
    expect(wrapper.attributes('disabled')).toBeUndefined();

    await wrapper.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('merges the consumer class and attributes onto the root', () => {
    const wrapper = mount(FieldButton, {
      props: base,
      attrs: { class: 'task-prop', id: 'board' },
    });

    expect(wrapper.classes()).toContain('task-prop');
    expect(wrapper.attributes('id')).toBe('board');
  });
});
