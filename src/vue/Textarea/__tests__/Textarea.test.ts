import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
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

  it('describes the control by its hint', () => {
    const wrapper = mount(Textarea, {
      props: { label: 'Описание', hint: 'Markdown не поддерживается' },
    });

    const hint = wrapper.get(`.${textareaClassNames.hint}`);
    expect(hint.text()).toBe('Markdown не поддерживается');
    expect(wrapper.get('textarea').attributes('aria-describedby')).toBe(hint.attributes('id'));
  });

  it('takes the hint from the slot over the prop', () => {
    const wrapper = mount(Textarea, {
      props: { hint: 'Из пропа' },
      slots: { hint: () => 'Markdown не поддерживается' },
    });

    const hint = wrapper.get(`.${textareaClassNames.hint}`);
    expect(hint.text()).toBe('Markdown не поддерживается');
    expect(wrapper.get('textarea').attributes('aria-describedby')).toBe(hint.attributes('id'));
  });

  // Объект слотов нереактивен: вид, закешированный по слотам первого рендера, не
  // заметил бы подсказку, появившуюся позже.
  it('picks up a hint slot that appears after mount', async () => {
    const withHint = ref(false);
    const Host = defineComponent({
      setup: () => () =>
        h(Textarea, {}, withHint.value ? { hint: () => 'Markdown не поддерживается' } : {}),
    });
    const wrapper = mount(Host);
    expect(wrapper.find(`.${textareaClassNames.hint}`).exists()).toBe(false);

    withHint.value = true;
    await nextTick();

    const hint = wrapper.get(`.${textareaClassNames.hint}`);
    expect(hint.text()).toBe('Markdown не поддерживается');
    expect(wrapper.get('textarea').attributes('aria-describedby')).toBe(hint.attributes('id'));
  });

  // При ошибке подсказка остаётся и стоит под ней (прототип :1756–1757);
  // скринридер читает описание потребителя, ошибку и подсказку в том же порядке.
  it('keeps the hint under the error and reads both after the consumer description', async () => {
    const wrapper = mount(Textarea, {
      props: { error: 'Слишком коротко', hint: 'Markdown не поддерживается' },
      attrs: { 'aria-describedby': 'task-note' },
    });

    const error = wrapper.get('[role="alert"]');
    const hint = wrapper.get(`.${textareaClassNames.hint}`);
    expect(wrapper.get('textarea').attributes('aria-describedby')).toBe(
      `task-note ${error.attributes('id')} ${hint.attributes('id')}`,
    );
    expect(error.element.nextElementSibling).toBe(hint.element);

    await wrapper.setProps({ hint: '' });

    expect(wrapper.find(`.${textareaClassNames.hint}`).exists()).toBe(false);
    expect(wrapper.get('textarea').attributes('aria-describedby')).toBe(
      `task-note ${error.attributes('id')}`,
    );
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
