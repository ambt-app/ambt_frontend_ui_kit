import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { inputClassNames } from '../../../core';
import Input from '../Input.vue';

describe('Input (vue)', () => {
  it('renders label and placeholder', () => {
    const wrapper = mount(Input, {
      props: { label: 'Email', placeholder: 'you@example.com' },
    });

    const control = wrapper.get('input');
    expect(wrapper.get('label').text()).toBe('Email');
    expect(control.attributes('placeholder')).toBe('you@example.com');
  });

  it('shows the error message and marks the control invalid', () => {
    const wrapper = mount(Input, {
      props: { label: 'Name', error: 'Required' },
    });

    const control = wrapper.get('input');
    expect(control.attributes('aria-invalid')).toBe('true');
    expect(wrapper.get('[role="alert"]').text()).toBe('Required');
    expect(wrapper.classes()).toContain(inputClassNames.error);
  });

  it('disables the control', () => {
    const wrapper = mount(Input, {
      props: { label: 'Name', disabled: true },
    });

    expect(wrapper.get('input').attributes('disabled')).toBeDefined();
    expect(wrapper.classes()).toContain(inputClassNames.disabled);
  });

  it('applies the underline variant class', () => {
    const wrapper = mount(Input, {
      props: { label: 'Name', variant: 'underline' },
    });

    expect(wrapper.classes()).toContain(inputClassNames.underline);
  });

  it('toggles password visibility', async () => {
    const wrapper = mount(Input, {
      props: { label: 'Password', type: 'password', modelValue: 'secret' },
    });

    const control = wrapper.get('input');
    expect(control.attributes('type')).toBe('password');

    const toggle = wrapper.get('button');
    expect(toggle.attributes('aria-label')).toBe('Show password');
    expect(toggle.find('svg').exists()).toBe(true);
    await toggle.trigger('click');

    expect(control.attributes('type')).toBe('text');
    expect(toggle.attributes('aria-label')).toBe('Hide password');
    expect(toggle.attributes('aria-pressed')).toBe('true');
  });

  it('supports controlled password visibility', async () => {
    const wrapper = mount(Input, {
      props: { label: 'Password', type: 'password', passwordVisible: false },
    });

    await wrapper.get('button').trigger('click');
    expect(wrapper.emitted('update:passwordVisible')?.[0]).toEqual([true]);
    expect(wrapper.get('input').attributes('type')).toBe('password');
  });

  it('supports v-model for the value', async () => {
    const wrapper = mount(Input, {
      props: { label: 'Name', modelValue: 'Hi' },
    });

    await wrapper.get('input').setValue('Hi!');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['Hi!']);
  });
});
