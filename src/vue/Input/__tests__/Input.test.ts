import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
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

  it('describes the control by its hint', () => {
    const wrapper = mount(Input, {
      props: { label: 'Ключ задач', hint: 'Ключ станет префиксом задач: PLAT-1, PLAT-2…' },
    });

    const hint = wrapper.get(`.${inputClassNames.hint}`);
    expect(hint.text()).toBe('Ключ станет префиксом задач: PLAT-1, PLAT-2…');
    expect(wrapper.get('input').attributes('aria-describedby')).toBe(hint.attributes('id'));
  });

  it('takes the hint from the slot over the prop', () => {
    const wrapper = mount(Input, {
      props: { hint: 'Из пропа' },
      slots: { hint: () => 'Ключ станет префиксом задач: PLAT-1, PLAT-2…' },
    });

    const hint = wrapper.get(`.${inputClassNames.hint}`);
    expect(hint.text()).toBe('Ключ станет префиксом задач: PLAT-1, PLAT-2…');
    expect(wrapper.get('input').attributes('aria-describedby')).toBe(hint.attributes('id'));
  });

  // Объект слотов нереактивен: вид, закешированный по слотам первого рендера, не
  // заметил бы подсказку, появившуюся позже.
  it('picks up a hint slot that appears after mount', async () => {
    const withHint = ref(false);
    const Host = defineComponent({
      setup: () => () =>
        h(
          Input,
          {},
          withHint.value ? { hint: () => 'Ключ станет префиксом задач: PLAT-1, PLAT-2…' } : {},
        ),
    });
    const wrapper = mount(Host);
    expect(wrapper.find(`.${inputClassNames.hint}`).exists()).toBe(false);

    withHint.value = true;
    await nextTick();

    const hint = wrapper.get(`.${inputClassNames.hint}`);
    expect(hint.text()).toBe('Ключ станет префиксом задач: PLAT-1, PLAT-2…');
    expect(wrapper.get('input').attributes('aria-describedby')).toBe(hint.attributes('id'));
  });

  // При ошибке подсказка остаётся и стоит под ней (прототип :1756–1757);
  // скринридер читает описание потребителя, ошибку и подсказку в том же порядке.
  it('keeps the hint under the error and reads both after the consumer description', async () => {
    const wrapper = mount(Input, {
      props: { error: 'Ключ DEV уже занят', hint: 'Ключ станет префиксом задач: PLAT-1, PLAT-2…' },
      attrs: { 'aria-describedby': 'board-note' },
    });

    const error = wrapper.get('[role="alert"]');
    const hint = wrapper.get(`.${inputClassNames.hint}`);
    expect(wrapper.get('input').attributes('aria-describedby')).toBe(
      `board-note ${error.attributes('id')} ${hint.attributes('id')}`,
    );
    expect(error.element.nextElementSibling).toBe(hint.element);

    await wrapper.setProps({ hint: '' });

    expect(wrapper.find(`.${inputClassNames.hint}`).exists()).toBe(false);
    expect(wrapper.get('input').attributes('aria-describedby')).toBe(
      `board-note ${error.attributes('id')}`,
    );
  });

  // Без пропа `code` Vue пропустил бы его атрибутом на `<input>`, а ядро так и не
  // узнало бы о поле кода; умолчания набора кода потребитель перебивает своими.
  it('renders the code field', () => {
    const wrapper = mount(Input, { props: { label: 'Ключ задач', code: true } });

    const control = wrapper.get('input');
    expect(wrapper.classes()).toContain(inputClassNames.code);
    expect(control.attributes('spellcheck')).toBe('false');
    expect(control.attributes('autocapitalize')).toBe('characters');
    expect(control.attributes('code')).toBeUndefined();

    const custom = mount(Input, {
      props: { label: 'Ключ задач', code: true },
      attrs: { spellcheck: true, autocapitalize: 'off' },
    });

    expect(custom.get('input').attributes('spellcheck')).toBe('true');
    expect(custom.get('input').attributes('autocapitalize')).toBe('off');
  });

  it('leaves a plain field without the code defaults', () => {
    const wrapper = mount(Input, { props: { label: 'Название' } });

    expect(wrapper.get('input').attributes('spellcheck')).toBeUndefined();
    expect(wrapper.get('input').attributes('autocapitalize')).toBeUndefined();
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
