import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { chipClassNames } from '../../../core/Chip';
import Chip from '../Chip.vue';

describe('Chip', () => {
  it('renders the label slot', () => {
    const wrapper = mount(Chip, {
      slots: { default: 'Option' },
    });

    expect(wrapper.text()).toContain('Option');
  });

  it('emits dismiss when the close button is clicked', async () => {
    const wrapper = mount(Chip, {
      props: { dismissible: true },
      slots: { default: 'Option' },
    });

    await wrapper.get('button').trigger('click');
    expect(wrapper.emitted('dismiss')).toHaveLength(1);
  });

  it('hides dismiss when dismissible is false', () => {
    const wrapper = mount(Chip, {
      props: { dismissible: false },
      slots: { default: 'Option' },
    });

    expect(wrapper.find('button').exists()).toBe(false);
  });

  it('applies the disabled class', () => {
    const wrapper = mount(Chip, {
      props: { dismissible: true, disabled: true },
      slots: { default: 'Option' },
    });

    expect(wrapper.classes()).toContain(chipClassNames.disabled);
    expect(wrapper.get('button').attributes('disabled')).toBeDefined();
  });

  // AMBT-650: кадр CH-3.8.3 — ушедший человек остаётся читаемым, ✕ при этом может быть жив.
  it('marks a gone chip without disabling it', async () => {
    const wrapper = mount(Chip, {
      props: { dismissible: true, gone: true },
      slots: { default: 'Option' },
    });

    expect(wrapper.classes()).toContain(chipClassNames.gone);
    expect(wrapper.classes()).not.toContain(chipClassNames.disabled);
    await wrapper.get('button').trigger('click');
    expect(wrapper.emitted('dismiss')).toHaveLength(1);
  });

  it('disables only the dismiss button with dismissDisabled', async () => {
    const wrapper = mount(Chip, {
      props: { dismissible: true, dismissDisabled: true },
      slots: { default: 'Option' },
    });

    expect(wrapper.classes()).not.toContain(chipClassNames.disabled);
    expect(wrapper.get('button').attributes('disabled')).toBeDefined();
    await wrapper.get('button').trigger('click');
    expect(wrapper.emitted('dismiss')).toBeUndefined();
  });
});
