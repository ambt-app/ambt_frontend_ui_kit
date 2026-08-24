import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { tooltipClassNames } from '../../../core/Tooltip';
import Tooltip from '../Tooltip.vue';

describe('Tooltip (vue)', () => {
  it('renders the hint text', () => {
    const wrapper = mount(Tooltip, {
      slots: { default: () => 'В колонке есть задачи, включая архивные' },
    });

    expect(wrapper.text()).toBe('В колонке есть задачи, включая архивные');
  });

  it('applies the root class and the tooltip role', () => {
    const wrapper = mount(Tooltip, { slots: { default: () => 'Нет прав' } });

    expect(wrapper.classes()).toContain(tooltipClassNames.root);
    expect(wrapper.attributes('role')).toBe('tooltip');
  });

  it('merges the consumer class onto the root, keeping it last', () => {
    const wrapper = mount(Tooltip, {
      attrs: { class: 'menu-item-hint' },
      slots: { default: () => 'Нет прав' },
    });

    // Точное сравнение строки, а не `classes()`: оно ловит и порядок (перебить
    // базовые правила может только последний класс), и второй экземпляр класса
    // потребителя, который приклеил бы Vue, если бы `inheritAttrs` остался включён.
    expect(wrapper.attributes('class')).toBe(`${tooltipClassNames.root} menu-item-hint`);
  });

  it('keeps the tooltip role even if the consumer passes another one', () => {
    const wrapper = mount(Tooltip, {
      attrs: { role: 'note' },
      slots: { default: () => 'Нет прав' },
    });

    expect(wrapper.attributes('role')).toBe('tooltip');
  });

  it('forwards the rest of the attributes to the root', () => {
    const wrapper = mount(Tooltip, {
      attrs: { id: 'column-archive-hint' },
      slots: { default: () => 'Нет прав' },
    });

    expect(wrapper.attributes('id')).toBe('column-archive-hint');
  });
});
