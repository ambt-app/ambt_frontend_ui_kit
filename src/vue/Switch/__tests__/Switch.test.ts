import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { switchClassNames } from '../../../core/Switch';
import Switch from '../Switch.vue';

describe('Switch', () => {
  it('renders a switch with the label from the slot', () => {
    const wrapper = mount(Switch, {
      slots: { default: 'Wi-Fi' },
    });

    expect(wrapper.text()).toContain('Wi-Fi');
    expect(wrapper.get('input').attributes('role')).toBe('switch');
  });

  it('toggles via v-model', async () => {
    const wrapper = mount(Switch, {
      props: {
        modelValue: false,
        'onUpdate:modelValue': (value: boolean) => wrapper.setProps({ modelValue: value }),
      },
      slots: { default: 'Wi-Fi' },
    });

    const input = wrapper.get('input');

    await input.setValue(true);
    expect(wrapper.props('modelValue')).toBe(true);
    expect(wrapper.get('label').classes()).toContain(switchClassNames.checked);

    await input.setValue(false);
    expect(wrapper.props('modelValue')).toBe(false);
    expect(wrapper.get('label').classes()).not.toContain(switchClassNames.checked);
  });

  it('applies checked and disabled classes', () => {
    const wrapper = mount(Switch, {
      props: { modelValue: true, disabled: true },
      slots: { default: 'Wi-Fi' },
    });

    expect(wrapper.get('label').classes()).toContain(switchClassNames.checked);
    expect(wrapper.get('label').classes()).toContain(switchClassNames.disabled);
    expect(wrapper.get('input').attributes('disabled')).toBeDefined();
  });
});
