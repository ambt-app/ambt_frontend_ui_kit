import { mount, type VueWrapper } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { mobileHeaderClassNames as cn } from '../../../core';
import MobileHeader from '../MobileHeader.vue';
import type { MobileHeaderProps } from '../model/types';

const mountWithRouter = async (
  props: MobileHeaderProps,
  slots: Record<string, () => string> = {},
  attrs: Record<string, unknown> = {},
): Promise<VueWrapper> => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/home', component: { template: '<div />' } },
    ],
  });

  await router.push('/');
  await router.isReady();

  return mount(MobileHeader, {
    props,
    slots,
    attrs,
    global: {
      plugins: [router],
    },
  });
};

describe('MobileHeader (vue)', () => {
  it('emits update:open when the toggle is clicked', async () => {
    const wrapper = await mountWithRouter({ open: false }, { 'menu-icon': () => 'menu' });

    await wrapper.get(`button.${cn.toggle}`).trigger('click');
    expect(wrapper.emitted('update:open')).toEqual([[true]]);
  });

  it('omits the overlay when closed', async () => {
    const wrapper = await mountWithRouter({ open: false });

    expect(wrapper.find(`.${cn.overlay}`).exists()).toBe(false);
  });

  it('renders the overlay and active item when open', async () => {
    const wrapper = await mountWithRouter(
      {
        open: true,
        items: [{ id: 'home', label: 'Home', active: true }],
      },
      { 'close-icon': () => 'close' },
    );

    expect(wrapper.find(`.${cn.overlay}`).exists()).toBe(true);
    expect(wrapper.get(`.${cn.item}`).classes()).toContain(cn.itemActive);
  });

  it('emits logout from the overlay footer', async () => {
    const wrapper = await mountWithRouter({ open: true }, { 'logout-icon': () => 'out' });

    await wrapper.get(`button.${cn.logout}`).trigger('click');
    expect(wrapper.emitted('logout')).toHaveLength(1);
  });

  it('merges the consumer className onto the root', async () => {
    const wrapper = await mountWithRouter({ open: false }, {}, { class: 'app-header' });

    expect(wrapper.classes()).toContain(cn.root);
    expect(wrapper.classes()).toContain('app-header');
  });

  it('keeps the overlay until the exit animation ends', async () => {
    const wrapper = await mountWithRouter({ open: true }, { 'close-icon': () => 'close' });

    expect(wrapper.find(`.${cn.overlay}`).classes()).toContain(cn.overlayEnter);

    await wrapper.setProps({ open: false });
    await wrapper.vm.$nextTick();

    const overlay = wrapper.find(`.${cn.overlay}`);
    expect(overlay.exists()).toBe(true);
    expect(overlay.classes()).toContain(cn.overlayExit);

    // jsdom может не иметь AnimationEvent — синтезируем animationName вручную.
    const event = new Event('animationend', { bubbles: true });
    Object.defineProperty(event, 'animationName', { value: 'ambt-mh-fade-out' });
    overlay.element.dispatchEvent(event);
    await wrapper.vm.$nextTick();

    expect(wrapper.find(`.${cn.overlay}`).exists()).toBe(false);
  });
});
