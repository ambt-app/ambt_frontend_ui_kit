import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { radioClassNames } from '../../../core/Radio';
import Radio from '../Radio.vue';

describe('Radio', () => {
  it('renders the label from the slot', () => {
    const wrapper = mount(Radio, {
      slots: { default: 'Accept' },
    });

    expect(wrapper.text()).toContain('Accept');
    expect(wrapper.get('input').attributes('type')).toBe('radio');
  });

  it('selects via v-model', async () => {
    const wrapper = mount(Radio, {
      props: {
        modelValue: false,
        'onUpdate:modelValue': (value: boolean) => wrapper.setProps({ modelValue: value }),
      },
      slots: { default: 'Accept' },
    });

    const input = wrapper.get('input');
    expect((input.element as HTMLInputElement).checked).toBe(false);

    await input.setValue(true);

    expect(wrapper.props('modelValue')).toBe(true);
    expect(wrapper.get('label').classes()).toContain(radioClassNames.checked);
  });

  it('applies checked and disabled classes', () => {
    const wrapper = mount(Radio, {
      props: { modelValue: true, disabled: true },
      slots: { default: 'Accept' },
    });

    expect(wrapper.get('label').classes()).toContain(radioClassNames.checked);
    expect(wrapper.get('label').classes()).toContain(radioClassNames.disabled);
    expect(wrapper.get('input').attributes('disabled')).toBeDefined();
  });
});
