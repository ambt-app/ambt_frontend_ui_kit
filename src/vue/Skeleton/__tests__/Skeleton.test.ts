import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { skeletonClassNames } from '../../../core/Skeleton';
import Skeleton from '../Skeleton.vue';

describe('Skeleton (vue)', () => {
  it('defaults to the board tile shape', () => {
    const wrapper = mount(Skeleton);

    expect(wrapper.classes()).toContain(skeletonClassNames.root);
    expect(wrapper.classes()).toContain(skeletonClassNames.boardTile);
    expect(wrapper.findAll(`.${skeletonClassNames.block}`)).toHaveLength(4);
  });

  it('renders the kanban card shape', () => {
    const wrapper = mount(Skeleton, { props: { shape: 'kanban-card' } });

    expect(wrapper.classes()).toContain(skeletonClassNames.kanbanCard);
    expect(wrapper.find(`.${skeletonClassNames.blockLineShort}`).exists()).toBe(true);
  });

  it('renders the table row shape with a spacer', () => {
    const wrapper = mount(Skeleton, { props: { shape: 'table-row' } });

    expect(wrapper.classes()).toContain(skeletonClassNames.tableRow);
    expect(wrapper.find(`.${skeletonClassNames.spacer}`).exists()).toBe(true);
    expect(wrapper.find(`.${skeletonClassNames.blockCircle}`).exists()).toBe(true);
  });

  it('hides itself from assistive tech', () => {
    expect(mount(Skeleton).attributes('aria-hidden')).toBe('true');
  });

  it('merges the consumer class onto the root', () => {
    const wrapper = mount(Skeleton, { attrs: { class: 'board-grid__item' } });

    expect(wrapper.classes()).toContain('board-grid__item');
  });

  it('passes the rest of the attrs to the root', () => {
    const wrapper = mount(Skeleton, { attrs: { 'data-testid': 'tile' } });

    expect(wrapper.attributes('data-testid')).toBe('tile');
  });
});
