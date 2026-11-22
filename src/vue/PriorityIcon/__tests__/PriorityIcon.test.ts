import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { priorityIconClassNames as cls, PRIORITY_LEVELS } from '../../../core';
import PriorityIcon from '../PriorityIcon.vue';

describe('PriorityIcon (vue, K-54)', () => {
  it('renders nothing without a level', () => {
    expect(mount(PriorityIcon).find('svg').exists()).toBe(false);
    expect(
      mount(PriorityIcon, { props: { level: null } })
        .find('svg')
        .exists(),
    ).toBe(false);
  });

  it('is an image named by the label', () => {
    const svg = mount(PriorityIcon, {
      props: { level: 'high', label: 'Приоритет: Высокий' },
    }).find('svg');
    expect(svg.attributes('role')).toBe('img');
    expect(svg.attributes('aria-label')).toBe('Приоритет: Высокий');
    expect(svg.attributes('aria-hidden')).toBeUndefined();
    expect(svg.classes()).toEqual(expect.arrayContaining([cls.root, cls.high, cls.size16]));
  });

  it.each(PRIORITY_LEVELS)('names %s in English by default', (level) => {
    const svg = mount(PriorityIcon, { props: { level } }).find('svg');
    expect(svg.attributes('aria-label')?.toLowerCase()).toBe(`priority: ${level}`);
    expect(svg.classes()).toContain(cls[level]);
  });

  it('gives every level its own shape', () => {
    const shapes = PRIORITY_LEVELS.map((level) =>
      mount(PriorityIcon, { props: { level } }).find('path').attributes('d'),
    );
    expect(new Set(shapes).size).toBe(PRIORITY_LEVELS.length);
  });

  it('hides itself next to a visible caption', () => {
    const svg = mount(PriorityIcon, {
      props: { level: 'medium', decorative: true, size: 15 },
    }).find('svg');
    expect(svg.attributes('aria-hidden')).toBe('true');
    expect(svg.attributes('role')).toBeUndefined();
    expect(svg.attributes('aria-label')).toBeUndefined();
    expect(svg.classes()).toEqual(expect.arrayContaining([cls.medium, cls.size15]));
  });

  it('merges the consumer class and passes attributes through', () => {
    const svg = mount(PriorityIcon, {
      props: { level: 'lowest', size: 12 },
      attrs: { class: 'card-priority', 'data-testid': 'p' },
    }).find('svg');
    expect(svg.classes()).toEqual(
      expect.arrayContaining([cls.root, cls.lowest, cls.size12, 'card-priority']),
    );
    expect(svg.attributes('data-testid')).toBe('p');
  });
});
