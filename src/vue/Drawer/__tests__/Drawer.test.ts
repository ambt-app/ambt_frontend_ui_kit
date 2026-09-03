import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { drawerClassNames } from '../../../core';
import Drawer from '../Drawer.vue';

const mountDrawer = (open = true) =>
  mount(Drawer, {
    props: { open, title: 'Организация', closeLabel: 'Закрыть' },
    slots: { default: () => 'Содержимое' },
    attachTo: document.body,
  });

describe('Drawer (vue)', () => {
  it('renders the panel and its content when open', () => {
    const wrapper = mountDrawer();

    expect(wrapper.find('h2').text()).toBe('Организация');
    expect(wrapper.text()).toContain('Содержимое');
  });

  // Слой `fixed` перехватывает щелчки по всей странице, поэтому закрытая шторка
  // обязана исчезать из DOM, а не прятаться стилями.
  it('renders nothing while closed', () => {
    const wrapper = mountDrawer(false);

    expect(wrapper.find(`.${drawerClassNames.layer}`).exists()).toBe(false);
  });

  // НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
  // закрывает шторку» проверяется селектором `dialog:modal`.
  it('is not built on a native dialog', () => {
    const wrapper = mountDrawer();

    expect(wrapper.find('dialog').exists()).toBe(false);
    expect(wrapper.find(`.${drawerClassNames.layer}`).exists()).toBe(true);
  });

  it('names the panel by its heading', () => {
    const wrapper = mountDrawer();
    const panel = wrapper.find(`.${drawerClassNames.panel}`);

    expect(panel.attributes('aria-labelledby')).toBe(wrapper.find('h2').attributes('id'));
  });

  it('asks to close from the header button', async () => {
    const wrapper = mountDrawer();

    await wrapper.find(`.${drawerClassNames.close}`).trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('asks to close on a backdrop click', async () => {
    const wrapper = mountDrawer();

    await wrapper.find(`.${drawerClassNames.layer}`).trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Щелчок внутри панели — не по затемнению: `.self` отсекает всплывшие
  // события, иначе любая правка внутри шторки закрывала бы её.
  it('keeps open on a click inside the panel', async () => {
    const wrapper = mountDrawer();

    await wrapper.find(`.${drawerClassNames.body}`).trigger('click');

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('asks to close on Escape', async () => {
    const wrapper = mountDrawer();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('shows the subtitle only when it is given', async () => {
    const wrapper = mountDrawer();
    expect(wrapper.find(`.${drawerClassNames.subtitle}`).exists()).toBe(false);

    await wrapper.setProps({ subtitle: 'Организация · 12 человек' });

    expect(wrapper.find(`.${drawerClassNames.subtitle}`).text()).toBe('Организация · 12 человек');
  });

  it('renders the overline and actions slots', () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Починить импорт CSV', closeLabel: 'Закрыть' },
      slots: {
        default: () => 'Описание',
        overline: () => 'DEV-14',
        actions: () => 'Сохранить',
      },
      attachTo: document.body,
    });

    expect(wrapper.text()).toContain('DEV-14');
    expect(wrapper.text()).toContain('Сохранить');
  });
});
