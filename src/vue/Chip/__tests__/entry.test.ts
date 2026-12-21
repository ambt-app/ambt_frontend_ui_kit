import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { Chip } from '../../index';

// AMBT-612: Chip снова во входе `/vue` (см. react-вход).
describe('Chip public entry', () => {
  it('exports Chip from the vue entry', () => {
    const wrapper = mount(Chip, { props: { dismissible: true }, slots: { default: 'Анна' } });

    expect(wrapper.text()).toContain('Анна');
    expect(wrapper.find('button').exists()).toBe(true);
  });
});
