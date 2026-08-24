import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { textareaClassNames } from '../../../core';
import Textarea from '../Textarea.vue';

describe('Textarea (vue)', () => {
  it('links the label to the control', () => {
    const wrapper = mount(Textarea, { props: { label: 'Описание' } });

    const id = wrapper.find('textarea').attributes('id');
    expect(wrapper.find('label').attributes('for')).toBe(id);
  });

  it('emits update:modelValue on input', async () => {
    const wrapper = mount(Textarea);

    await wrapper.find('textarea').setValue('Готово');

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['Готово']);
  });

  it('renders the error message and marks the control invalid', () => {
    const wrapper = mount(Textarea, { props: { error: 'Слишком коротко' } });

    expect(wrapper.find('textarea').attributes('aria-invalid')).toBe('true');
    expect(wrapper.find('[role="alert"]').text()).toBe('Слишком коротко');
  });

  it('keeps the consumer aria-describedby next to the error id', () => {
    const wrapper = mount(Textarea, {
      props: { error: 'Слишком коротко' },
      attrs: { 'aria-describedby': 'hint' },
    });

    const control = wrapper.find('textarea');
    const errorId = wrapper.find('[role="alert"]').attributes('id');
    // Оба id, а не только id ошибки: подсказку скринридер обязан прочитать тоже.
    expect(control.attributes('aria-describedby')).toBe(`hint ${errorId}`);
  });

  it('keeps the consumer aria-describedby when there is no error', () => {
    const wrapper = mount(Textarea, { attrs: { 'aria-describedby': 'hint' } });

    expect(wrapper.find('textarea').attributes('aria-describedby')).toBe('hint');
  });

  it('leaves aria-describedby unset when neither side supplies an id', () => {
    const wrapper = mount(Textarea);

    expect(wrapper.find('textarea').attributes('aria-describedby')).toBeUndefined();
  });

  it('merges the consumer class onto the root', () => {
    const wrapper = mount(Textarea, { attrs: { class: 'task-description' } });

    expect(wrapper.classes()).toContain(textareaClassNames.root);
    expect(wrapper.classes()).toContain('task-description');
  });
});
