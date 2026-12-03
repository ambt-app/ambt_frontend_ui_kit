import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import Tooltip from '../Tooltip.vue';

describe('Tooltip (vue)', () => {
  it('describes the wrapped control and shows on its focus', async () => {
    const wrapper = mount(Tooltip, {
      attachTo: document.body,
      props: { content: 'Ждём доступ' },
      attrs: { class: 'own' },
      slots: { default: '<button type="button">Помеха</button>' },
    });
    const button = wrapper.get('button');
    const panel = wrapper.get('[role="tooltip"]');
    expect(wrapper.classes()).toStrictEqual(['ambt-tooltip', 'own']);
    expect(button.attributes('aria-describedby')).toBe(panel.attributes('id'));
    expect(panel.text()).toBe('Ждём доступ');
    expect(panel.attributes('hidden')).toBeDefined();
    button.element.focus();
    expect(panel.attributes('hidden')).toBeUndefined();
    wrapper.unmount();
  });

  it('hides on a press on the panel without clicking the link around it', async () => {
    const onClick = vi.fn();
    const wrapper = mount(
      {
        components: { Tooltip },
        setup: () => ({ onClick }),
        template:
          '<a href="#task" @click.prevent="onClick"><Tooltip content="Ждём"><button type="button" /></Tooltip></a>',
      },
      { attachTo: document.body },
    );
    wrapper.get('button').element.focus();
    const panel = wrapper.get('[role="tooltip"]');
    expect(panel.attributes('hidden')).toBeUndefined();
    await panel.trigger('pointerdown');
    expect(panel.attributes('hidden')).toBeDefined();
    await wrapper.trigger('click');
    expect(onClick).not.toHaveBeenCalled();

    await wrapper.trigger('pointerdown');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('follows the child replaced in place', async () => {
    const wrapper = mount({
      components: { Tooltip },
      props: { ready: Boolean },
      template:
        '<Tooltip content="Ждём"><button v-if="ready" type="button" /><i v-else /></Tooltip>',
    });
    await wrapper.setProps({ ready: true });
    expect(wrapper.get('button').attributes('aria-describedby')).toBe(
      wrapper.get('[role="tooltip"]').attributes('id'),
    );
    wrapper.unmount();
  });

  it('moves to another focus target and lets it go on unmount', async () => {
    const card = document.createElement('div');
    const wrapper = mount(Tooltip, {
      slots: { default: '<i />', content: '<b>Д. Соколова</b>' },
    });
    const icon = wrapper.get('i');
    expect(icon.attributes('aria-describedby')).toBeDefined();
    await wrapper.setProps({ focusTarget: card });
    expect(icon.attributes('aria-describedby')).toBeUndefined();
    expect(card.getAttribute('aria-describedby')).toBe(
      wrapper.get('[role="tooltip"]').attributes('id'),
    );
    expect(wrapper.get('b').text()).toBe('Д. Соколова');
    wrapper.unmount();
    expect(card.hasAttribute('aria-describedby')).toBe(false);
  });
});
