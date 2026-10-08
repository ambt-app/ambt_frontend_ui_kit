import { mount, type VueWrapper } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { buttonClassNames } from '../../../core';
import Button from '../Button.vue';

const mountWithRouter = async (
  props: Record<string, unknown> = {},
  slots: { default?: () => string; icon?: () => string } = {},
): Promise<{ wrapper: VueWrapper; router: ReturnType<typeof createRouter> }> => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/lobby', component: { template: '<div />' } },
    ],
  });

  await router.push('/');
  await router.isReady();

  const wrapper = mount(Button, {
    props,
    slots,
    global: {
      plugins: [router],
    },
  });

  return { wrapper, router };
};

describe('Button (vue)', () => {
  it('renders a native button with the label', async () => {
    const { wrapper } = await mountWithRouter({}, { default: () => 'Save' });

    const button = wrapper.get('button');
    expect(button.text()).toBe('Save');
    expect(button.attributes('disabled')).toBeUndefined();
  });

  it('applies the size class', async () => {
    const { wrapper } = await mountWithRouter({ size: 'large' }, { default: () => 'Large' });

    expect(wrapper.get('button').classes()).toContain(buttonClassNames.large);
  });

  it('renders as a link when `to` is set', async () => {
    const { wrapper } = await mountWithRouter({ to: '/lobby' }, { default: () => 'Lobby' });

    const link = wrapper.get('a');
    expect(link.attributes('href')).toBe('/lobby');
    expect(link.text()).toBe('Lobby');
  });

  it('marks the link as the current page when active', async () => {
    const { wrapper } = await mountWithRouter(
      { to: '/lobby', active: true, iconOnly: true, 'aria-label': 'Home' },
      { icon: () => '⌂' },
    );

    expect(wrapper.get('a').attributes('aria-current')).toBe('page');
  });

  it('exposes aria-pressed=false when active is explicitly false', async () => {
    const { wrapper } = await mountWithRouter({ active: false }, { default: () => 'Toggle' });

    expect(wrapper.get('button').attributes('aria-pressed')).toBe('false');
  });

  it('exposes aria-pressed=true when active', async () => {
    const { wrapper } = await mountWithRouter({ active: true }, { default: () => 'Toggle' });

    expect(wrapper.get('button').attributes('aria-pressed')).toBe('true');
  });

  it('omits aria-pressed when active is not passed', async () => {
    const { wrapper } = await mountWithRouter({}, { default: () => 'Plain' });

    expect(wrapper.get('button').attributes('aria-pressed')).toBeUndefined();
  });

  // Нажатость без `active` — без его подложки, как в React-адаптере.
  it('keeps the consumer aria-pressed when active is not passed', async () => {
    const { wrapper } = await mountWithRouter(
      { 'aria-pressed': 'true' },
      { default: () => 'Toggle' },
    );

    expect(wrapper.get('button').attributes('aria-pressed')).toBe('true');
  });

  it('disables the control and shows a spinner while loading', async () => {
    const { wrapper } = await mountWithRouter(
      { loading: true, 'aria-label': 'Save' },
      { default: () => 'Save' },
    );

    const button = wrapper.get('button');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.attributes('aria-busy')).toBe('true');
    expect(button.find('[class*="spinner"]').exists()).toBe(true);
  });

  it('infers icon-only when only an icon is provided', async () => {
    const { wrapper } = await mountWithRouter({ 'aria-label': 'Icon' }, { icon: () => 'i' });

    expect(wrapper.get('button').text()).toContain('i');
    expect(wrapper.get('[class*="icon"]').text()).toBe('i');
  });

  it('applies variant class', async () => {
    const { wrapper } = await mountWithRouter({ variant: 'secondary' }, { default: () => 'Go' });

    expect(wrapper.get('button').classes()).toContain('ambt-button--secondary');
  });

  it('merges consumer class with ambt-button classes', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<div />' } }],
    });
    await router.push('/');
    await router.isReady();

    const wrapper = mount(Button, {
      attrs: { class: 'ml-2' },
      slots: { default: () => 'Go' },
      global: { plugins: [router] },
    });

    const classes = wrapper.get('button').classes();
    expect(classes).toContain('ambt-button');
    expect(classes).toContain('ml-2');
  });

  it('swallows navigation on a disabled link', async () => {
    const { wrapper, router } = await mountWithRouter(
      { to: '/lobby', disabled: true },
      { default: () => 'Lobby' },
    );

    const push = vi.spyOn(router, 'push');
    await wrapper.get('a').trigger('click');
    expect(push).not.toHaveBeenCalled();
    expect(wrapper.get('a').attributes('aria-disabled')).toBe('true');
  });

  it('navigates when an enabled link is clicked', async () => {
    const { wrapper, router } = await mountWithRouter({ to: '/lobby' }, { default: () => 'Lobby' });

    const push = vi.spyOn(router, 'push');
    await wrapper.get('a').trigger('click');
    expect(push).toHaveBeenCalledWith('/lobby');
  });

  it('does not SPA-navigate on Ctrl+click of a link button', async () => {
    const { wrapper, router } = await mountWithRouter({ to: '/lobby' }, { default: () => 'Lobby' });

    const push = vi.spyOn(router, 'push');
    await wrapper.get('a').trigger('click', { ctrlKey: true, button: 0 });
    expect(push).not.toHaveBeenCalled();
  });

  it('renders the link variant in the accent tone by default', async () => {
    const { wrapper } = await mountWithRouter(
      { variant: 'link' },
      { default: () => 'Восстановить' },
    );

    const classes = wrapper.get('button').classes();
    expect(classes).toContain(buttonClassNames.link);
    expect(classes).toContain(buttonClassNames.toneAccent);
  });

  // Без пропа `tone` Vue пропустил бы его атрибутом на `<button>`, а ядро так
  // и не узнало бы о тоне.
  it('passes the tone of a link through', async () => {
    const { wrapper } = await mountWithRouter(
      { variant: 'link', tone: 'muted' },
      { default: () => 'Показать ещё 20 задач' },
    );

    const button = wrapper.get('button');
    expect(button.classes()).toContain(buttonClassNames.toneMuted);
    expect(button.attributes('tone')).toBeUndefined();
  });

  // Без пропа `dashed` Vue пропустил бы его атрибутом на `<button>`, а ядро так
  // и не узнало бы о пунктире.
  it('draws a dashed frame on a secondary button', async () => {
    const { wrapper } = await mountWithRouter(
      { variant: 'secondary', dashed: true },
      { default: () => '+ Колонка' },
    );

    const button = wrapper.get('button');
    expect(button.classes()).toContain(buttonClassNames.dashed);
    expect(button.attributes('dashed')).toBeUndefined();
  });

  it('throws when iconOnly is combined with children', () => {
    // Без роутера: assert срабатывает до RouterLink.
    expect(() =>
      mount(Button, {
        props: { iconOnly: true },
        slots: {
          icon: () => 'i',
          default: () => 'Save',
        },
      }),
    ).toThrow('Button: iconOnly cannot be used together with children');
  });
});
