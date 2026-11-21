import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { avatarClassNames, avatarStackClassNames } from '../../../core';
import AvatarStack from '../AvatarStack.vue';

const PEOPLE = [
  { id: '1', name: 'К. Кузнецова', initials: 'КК' },
  { id: '2', name: 'Д. Соколова', initials: 'ДС' },
  { id: '3', name: 'М. Орлов', initials: 'МО' },
  { id: '4', name: 'Т. Алиев', initials: 'ТА' },
  { id: '5', name: 'Бывший участник', former: true },
];

const more = (count: number) => `и ещё ${count}`;

describe('AvatarStack (vue)', () => {
  it('draws three plates and +N under an image name', () => {
    const wrapper = mount(AvatarStack, {
      props: { people: PEOPLE, label: 'Наблюдатели', formatOverflow: more },
    });

    expect(wrapper.element.tagName).toBe('SPAN');
    expect(wrapper.attributes('role')).toBe('img');
    expect(wrapper.attributes('aria-label')).toBe(
      'Наблюдатели: К. Кузнецова, Д. Соколова, М. Орлов и ещё 2',
    );
    const plates = wrapper.findAll(`.${avatarStackClassNames.item}`);
    expect(plates.map((plate) => plate.text())).toStrictEqual(['КК', 'ДС', 'МО', '+2']);
    expect(plates[3]?.classes()).toContain(avatarClassNames.size26);
    for (const plate of plates) {
      expect(plate.attributes('aria-hidden')).toBe('true');
    }
  });

  it('becomes a button when the click is listened to', async () => {
    const onClick = vi.fn();
    const wrapper = mount(AvatarStack, {
      props: { people: PEOPLE.slice(0, 2), label: 'Наблюдатели' },
      attrs: { onClick, 'aria-haspopup': 'dialog' },
    });

    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.attributes('aria-label')).toBe('Наблюдатели: К. Кузнецова, Д. Соколова');
    expect(wrapper.attributes('aria-haspopup')).toBe('dialog');
    expect(wrapper.classes()).toContain(avatarStackClassNames.interactive);
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows the former member placeholder', () => {
    const wrapper = mount(AvatarStack, { props: { people: PEOPLE.slice(4) } });

    const plate = wrapper.find(`.${avatarStackClassNames.item}`);
    expect(plate.classes()).toContain(avatarClassNames.former);
    expect(plate.find('svg').exists()).toBe(true);
  });

  it('writes the empty text', () => {
    const wrapper = mount(AvatarStack, {
      props: { people: [], label: 'Наблюдатели', emptyText: 'Никто не следит' },
      attrs: { onClick: vi.fn() },
    });

    expect(wrapper.attributes('aria-label')).toBe('Наблюдатели: Никто не следит');
    expect(wrapper.find(`.${avatarStackClassNames.empty}`).text()).toBe('Никто не следит');
  });

  it('renders nothing for an empty static stack without text', () => {
    const wrapper = mount(AvatarStack, { props: { people: [] } });

    expect(wrapper.html()).toBe('<!--v-if-->');
  });
});
