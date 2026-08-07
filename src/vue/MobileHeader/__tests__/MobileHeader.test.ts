import { mount, type VueWrapper } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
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
    const root = wrapper.get(`header.${cn.root}`);

    expect(root.classes()).toContain(cn.root);
    expect(root.classes()).toContain('app-header');
  });

  it('renders sticky sentinel before the header inside a single shell', async () => {
    const wrapper = await mountWithRouter({ open: false });

    expect(wrapper.classes()).toContain(cn.shell);
    expect(wrapper.element.firstElementChild).toHaveClass(cn.stickySentinel);
    expect(wrapper.find(`header.${cn.root}`).exists()).toBe(true);
  });

  it('adds stuck class when the sticky sentinel leaves the viewport', async () => {
    let observerCallback: IntersectionObserverCallback | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();

    class MockIntersectionObserver {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }
      observe = observe;
      disconnect = disconnect;
      unobserve = vi.fn();
      takeRecords = () => [];
      root = null;
      rootMargin = '';
      thresholds: number[] = [];
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

    try {
      const wrapper = await mountWithRouter({ open: false });
      const root = wrapper.get(`header.${cn.root}`);

      expect(observe).toHaveBeenCalledOnce();
      expect(root.classes()).not.toContain(cn.stuck);

      observerCallback?.(
        [{ isIntersecting: false } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      await wrapper.vm.$nextTick();

      expect(root.classes()).toContain(cn.stuck);
      wrapper.unmount();
    } finally {
      vi.unstubAllGlobals();
    }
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
