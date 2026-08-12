import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { checkboxClassNames } from '../../../core';
import Checkbox from '../Checkbox.vue';

describe('Checkbox', () => {
  it('renders the label', () => {
    const wrapper = mount(Checkbox, {
      props: { label: 'Accept' },
    });

    expect(wrapper.text()).toContain('Accept');
    expect(wrapper.get('button').attributes('role')).toBe('checkbox');
  });

  it('toggles via v-model', async () => {
    const wrapper = mount(Checkbox, {
      props: {
        label: 'Accept',
        checked: false,
        'onUpdate:checked': (value: boolean) => wrapper.setProps({ checked: value }),
      },
    });

    const button = wrapper.get('button');
    expect(button.attributes('aria-checked')).toBe('false');
    await button.trigger('click');
    expect(wrapper.props('checked')).toBe(true);
  });

  it('applies checked and disabled classes', () => {
    const wrapper = mount(Checkbox, {
      props: { label: 'Accept', checked: true, disabled: true },
    });

    expect(wrapper.get('button').classes()).toContain(checkboxClassNames.checked);
    expect(wrapper.get('button').classes()).toContain(checkboxClassNames.disabled);
  });
});
