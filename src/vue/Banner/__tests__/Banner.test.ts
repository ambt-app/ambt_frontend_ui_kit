import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { bannerClassNames } from '../../../core';
import Banner from '../Banner.vue';

describe('Banner (vue)', () => {
  it('renders title and description', () => {
    const wrapper = mount(Banner, { props: { title: 'Заголовок', description: 'Пояснение' } });

    expect(wrapper.text()).toContain('Заголовок');
    expect(wrapper.text()).toContain('Пояснение');
  });

  it('defaults to the info tone and the status role', () => {
    const wrapper = mount(Banner, { props: { title: 'Заголовок' } });

    expect(wrapper.classes()).toContain(bannerClassNames.info);
    expect(wrapper.attributes('role')).toBe('status');
  });

  it('reads danger out loud', () => {
    const wrapper = mount(Banner, { props: { tone: 'danger', title: 'Отказ' } });

    expect(wrapper.attributes('role')).toBe('alert');
    expect(wrapper.classes()).toContain(bannerClassNames.danger);
  });

  // Справочная плашка без статуса: читается вежливо, как info.
  it('renders the neutral tone politely', () => {
    const wrapper = mount(Banner, {
      props: { tone: 'neutral', description: 'Архив хранится 90 дней' },
      slots: { icon: () => '◷' },
    });

    expect(wrapper.classes()).toContain(bannerClassNames.neutral);
    expect(wrapper.attributes('role')).toBe('status');
  });

  it('renders the action slot only when filled', () => {
    const bare = mount(Banner, { props: { title: 'Заголовок' } });
    expect(bare.find(`.${bannerClassNames.action}`).exists()).toBe(false);

    const withAction = mount(Banner, {
      props: { title: 'Заголовок' },
      slots: { action: () => 'Восстановить' },
    });
    expect(withAction.find(`.${bannerClassNames.action}`).text()).toBe('Восстановить');
  });

  // K-26: «не правит с 14:20» — рамка --warn, читается вежливо.
  it('renders the page notice with the attention border', () => {
    const wrapper = mount(Banner, {
      props: { tone: 'notice', attention: true, title: 'К. Кузнецова не правит с 14:20' },
    });

    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.classes()).toContain(bannerClassNames.notice);
    expect(wrapper.classes()).toContain(bannerClassNames.attention);
  });

  // ADR-105, решение 3: «Новые сообщения с 09:12» с двумя действиями справа.
  it('renders the unread bar with its actions', () => {
    const wrapper = mount(Banner, {
      props: { tone: 'unread', title: 'Новые сообщения с 09:12' },
      slots: { action: () => 'Перейти' },
    });

    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.classes()).toContain(bannerClassNames.unread);
    expect(wrapper.text()).toContain('Новые сообщения с 09:12');
    expect(wrapper.find(`.${bannerClassNames.action}`).text()).toBe('Перейти');
  });
});
