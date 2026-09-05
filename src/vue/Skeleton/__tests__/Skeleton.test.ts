import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { resolveSkeletonView, type SkeletonShape } from '../../../core/Skeleton';
import Skeleton from '../Skeleton.vue';

const shapes: SkeletonShape[] = ['board-tile', 'kanban-card', 'table-row'];

/** Дерево строками «отступ + тег.классы»: сравнение ловит и порядок, и вложенность. */
const outline = (root: Element): string[] => {
  const walk = (node: Element, depth: number): string[] => [
    `${'  '.repeat(depth)}${node.tagName.toLowerCase()}.${node.getAttribute('class') ?? ''}`,
    ...Array.from(node.children).flatMap((child) => walk(child, depth + 1)),
  ];

  return Array.from(root.children).flatMap((child) => walk(child, 0));
};

/**
 * Эталон разметки каждой формы. Точно такой же список лежит в тестах React: DOM у
 * адаптеров обязан совпадать, а другого способа сверить их друг с другом нет.
 */
const expectedOutline = (shape: SkeletonShape): string[] => {
  const {
    topClassName,
    rowClassName,
    spacerClassName,
    blockClassNames: b,
  } = resolveSkeletonView({
    shape,
  });

  if (shape === 'board-tile') {
    return [
      `div.${topClassName}`,
      `  div.${b.title}`,
      `  div.${rowClassName}`,
      `    div.${b.prefix}`,
      `    div.${b.meta}`,
      `div.${b.date}`,
    ];
  }

  if (shape === 'kanban-card') {
    return [
      `div.${b.key}`,
      `div.${b.line}`,
      `div.${b.lineShort}`,
      `div.${rowClassName}`,
      `  div.${b.assigneeAvatar}`,
      `  div.${b.assignee}`,
    ];
  }

  return [
    `div.${b.avatar}`,
    `div.${b.name}`,
    `div.${b.role}`,
    `div.${spacerClassName}`,
    `div.${b.joined}`,
  ];
};

describe('Skeleton (vue)', () => {
  it('defaults to the board tile shape', () => {
    const wrapper = mount(Skeleton);

    expect(wrapper.element.className).toBe(resolveSkeletonView({}).className);
    expect(outline(wrapper.element)).toEqual(expectedOutline('board-tile'));
  });

  it.each(shapes)('renders the %s markup of the mockup', (shape) => {
    const wrapper = mount(Skeleton, { props: { shape } });

    expect(wrapper.element.className).toBe(resolveSkeletonView({ shape }).className);
    expect(outline(wrapper.element)).toEqual(expectedOutline(shape));
  });

  it('hides itself from assistive tech', () => {
    expect(mount(Skeleton).attributes('aria-hidden')).toBe('true');
  });

  it('does not let the consumer unhide the skeleton', () => {
    const wrapper = mount(Skeleton, { attrs: { 'aria-hidden': false } });

    expect(wrapper.attributes('aria-hidden')).toBe('true');
  });

  it('merges the consumer class after the component classes', () => {
    const wrapper = mount(Skeleton, { attrs: { class: 'board-grid__item' } });

    expect(wrapper.element.className).toBe(
      resolveSkeletonView({ className: 'board-grid__item' }).className,
    );
  });

  it('normalizes an object class from the consumer', () => {
    const wrapper = mount(Skeleton, { attrs: { class: { 'board-grid__item': true } } });

    expect(wrapper.element.className).toBe(
      resolveSkeletonView({ className: 'board-grid__item' }).className,
    );
  });

  it('passes the rest of the attrs to the root', () => {
    const wrapper = mount(Skeleton, { attrs: { 'data-testid': 'tile' } });

    expect(wrapper.attributes('data-testid')).toBe('tile');
  });
});
