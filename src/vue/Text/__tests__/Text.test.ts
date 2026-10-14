import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { textClassNames } from '../../../core';
import Text from '../Text.vue';

describe('Text', () => {
  it('по умолчанию — body-regular в параграфе', () => {
    const wrapper = mount(Text, { slots: { default: 'Текст интерфейса' } });

    expect(wrapper.element.tagName).toBe('P');
    expect(wrapper.classes()).toContain(textClassNames.root);
    expect(wrapper.classes()).toContain(textClassNames['body-regular']);
  });

  it('вариант и тег доезжают до разметки', () => {
    const wrapper = mount(Text, {
      props: { variant: 'display-h1', as: 'h1' },
      slots: { default: 'Доски проекта' },
    });

    expect(wrapper.element.tagName).toBe('H1');
    expect(wrapper.classes()).toContain(textClassNames['display-h1']);
  });

  it.each([
    'body-title-medium',
    'body-title-accent',
    'body-item-medium',
    'body-caption',
    'mono-caps',
  ] as const)('ступень %s доезжает до разметки', (variant) => {
    const wrapper = mount(Text, { props: { variant }, slots: { default: 'Маркетинг' } });

    expect(wrapper.classes()).toContain(textClassNames.root);
    expect(wrapper.classes()).toContain(textClassNames[variant]);
  });

  it('класс потребителя добавляется к собственным', () => {
    const wrapper = mount(Text, {
      attrs: { class: 'task-key' },
      props: { variant: 'mono-small' },
      slots: { default: 'AMB-214' },
    });

    for (const cls of [textClassNames.root, textClassNames['mono-small'], 'task-key']) {
      expect(wrapper.classes()).toContain(cls);
    }
  });
});
