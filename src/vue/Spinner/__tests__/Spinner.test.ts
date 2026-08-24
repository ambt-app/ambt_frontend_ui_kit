import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { spinnerClassNames } from '../../../core';
import Spinner from '../Spinner.vue';

describe('Spinner (vue)', () => {
  it('defaults to 14px, the default tone and the status role', () => {
    const wrapper = mount(Spinner);

    expect(wrapper.classes()).toContain(spinnerClassNames.root);
    expect(wrapper.classes()).toContain(spinnerClassNames.size14);
    expect(wrapper.classes()).toContain(spinnerClassNames.default);
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.text()).toBe('Загрузка');
  });

  it('applies size and tone', () => {
    const wrapper = mount(Spinner, { props: { size: 12, tone: 'on-color' } });

    expect(wrapper.classes()).toContain(spinnerClassNames.size12);
    expect(wrapper.classes()).toContain(spinnerClassNames.onColor);
  });

  it('merges the consumer class and label', () => {
    const wrapper = mount(Spinner, {
      props: { label: 'Сохраняем' },
      attrs: { class: 'form-spinner' },
    });

    expect(wrapper.classes()).toContain('form-spinner');
    expect(wrapper.text()).toBe('Сохраняем');
  });
});
