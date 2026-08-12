import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { selectClassNames } from '../../../core';
import Select from '../Select.vue';

const options = [
  { value: '1', label: 'Option 1' },
  { value: '2', label: 'Option 2' },
  { value: '3', label: 'Option 3' },
];

describe('Select', () => {
  it('opens and selects a single option', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'City',
        options,
        open: false,
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
        'onUpdate:modelValue': (value: string | string[]) =>
          wrapper.setProps({ modelValue: value }),
      },
      attachTo: document.body,
    });

    await wrapper.get('[role="combobox"]').trigger('click');
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true);

    await wrapper.get('[role="option"]').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('1');
    wrapper.unmount();
  });

  it('supports multi default value chips', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi',
        options,
        defaultValue: ['1', '2'],
      },
    });

    expect(wrapper.text()).toContain('Option 1');
    expect(wrapper.text()).toContain('Option 2');
  });

  it('toggles multi selection when uncontrolled via defaultValue', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi' as const,
        options,
        defaultValue: ['1', '2'],
        defaultOpen: true,
      },
      attachTo: document.body,
    });

    const firstOption = wrapper.get('[role="option"]');
    expect(firstOption.attributes('aria-selected')).toBe('true');

    await firstOption.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual(['2']);
    expect(wrapper.get('[role="option"]').attributes('aria-selected')).toBe('false');
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('opens multi select when clicking a chip body', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi' as const,
        options,
        defaultValue: ['1', '2'],
      },
      attachTo: document.body,
    });

    await wrapper.get('.ambt-chip__label').trigger('click');
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('removes a chip without relying on controlled modelValue', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        variant: 'multi' as const,
        options,
        defaultValue: ['1', '2'],
      },
      attachTo: document.body,
    });

    await wrapper.get('button[aria-label="Remove Option 1"]').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual(['2']);
    expect(wrapper.text()).not.toContain('Option 1');
    expect(wrapper.text()).toContain('Option 2');
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('shows chips when multi-search is closed and search when open', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Tags',
        // as const: иначе circular inference через wrapper.setProps расширяет литерал до string.
        variant: 'multi-search' as const,
        options,
        defaultValue: ['1', '2'],
      },
      attachTo: document.body,
    });

    expect(wrapper.text()).toContain('Option 1');
    expect(wrapper.find('input').exists()).toBe(false);

    await wrapper.get('[role="combobox"]').trigger('click');
    expect(wrapper.find('input').exists()).toBe(true);
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true);

    await wrapper.get('input').setValue('3');
    expect(wrapper.findAll('[role="option"]')).toHaveLength(1);
    expect(wrapper.get('[role="option"]').text()).toContain('Option 3');

    await wrapper.get('[role="option"]').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual(['1', '2', '3']);
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true);
    // Uncontrolled: выбранное значение видно в aria-selected после тоггла.
    expect(wrapper.get('[role="option"]').attributes('aria-selected')).toBe('true');
    wrapper.unmount();
  });

  it('shows empty state when local search filter yields nothing', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        open: true,
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      },
      attachTo: document.body,
    });

    await wrapper.get('input').setValue('zzzz');
    expect(wrapper.findAll('[role="option"]')).toHaveLength(0);
    expect(wrapper.get('[role="status"]').text()).toBe('No options');
    wrapper.unmount();
  });

  it('shows empty state for empty options and respects emptyText', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options: [],
        searchValue: 'query',
        emptyText: 'Nothing found',
        open: true,
        'onUpdate:searchValue': () => undefined,
      },
      attachTo: document.body,
    });

    expect(wrapper.findAll('[role="option"]')).toHaveLength(0);
    expect(wrapper.get('[role="status"]').text()).toBe('Nothing found');
    wrapper.unmount();
  });

  it('emits update:searchValue and keeps controlled searchValue', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        searchValue: '',
        open: true,
        'onUpdate:searchValue': (value: string) => wrapper.setProps({ searchValue: value }),
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      },
      attachTo: document.body,
    });

    await wrapper.get('input').setValue('ab');
    expect(wrapper.emitted('update:searchValue')?.at(-1)?.[0]).toBe('ab');
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('ab');
    wrapper.unmount();
  });

  it('does not client-filter when searchValue is controlled', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        searchValue: 'zzzz',
        open: true,
        'onUpdate:searchValue': () => undefined,
      },
      attachTo: document.body,
    });

    expect(wrapper.findAll('[role="option"]')).toHaveLength(3);
    wrapper.unmount();
  });

  it('clears search via update:searchValue when closed', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        searchValue: 'opt',
        open: true,
        'onUpdate:searchValue': (value: string) => wrapper.setProps({ searchValue: value }),
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      },
      attachTo: document.body,
    });

    await wrapper.get('input').trigger('keydown', { key: 'Escape' });
    expect(wrapper.emitted('update:open')?.at(-1)?.[0]).toBe(false);
    expect(wrapper.emitted('update:searchValue')?.at(-1)?.[0]).toBe('');
    wrapper.unmount();
  });

  it('does not emit close/clear on Escape while closed', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        searchValue: 'opt',
        open: false,
        'onUpdate:searchValue': (value: string) => wrapper.setProps({ searchValue: value }),
        'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
      },
      attachTo: document.body,
    });

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:open')).toBeUndefined();
    expect(wrapper.emitted('update:searchValue')).toBeUndefined();
    wrapper.unmount();
  });

  it('resets active option when filtered list shrinks', async () => {
    const wrapper = mount(Select, {
      props: {
        label: 'Find',
        variant: 'search' as const,
        options,
        defaultOpen: true,
        defaultSearchValue: '',
      },
      attachTo: document.body,
    });

    const input = wrapper.get('input');
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.setValue('Option 1');
    await input.trigger('keydown', { key: 'Enter' });

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('1');
    wrapper.unmount();
  });

  it('shows error state', () => {
    const wrapper = mount(Select, {
      props: {
        label: 'City',
        options,
        error: 'Required',
      },
    });

    expect(wrapper.find('[role="alert"]').text()).toBe('Required');
    expect(wrapper.classes()).toContain(selectClassNames.error);
  });
});
