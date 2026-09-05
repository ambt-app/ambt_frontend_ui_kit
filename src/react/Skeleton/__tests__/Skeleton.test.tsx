import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { resolveSkeletonView, type SkeletonShape } from '../../../core/Skeleton';
import { Skeleton } from '../Skeleton';

const shapes: SkeletonShape[] = ['board-tile', 'kanban-card', 'table-row'];

const renderSkeleton = (ui: ReactElement): HTMLElement => {
  const { container } = render(ui);
  return container.firstElementChild as HTMLElement;
};

/** Дерево строками «отступ + тег.классы»: сравнение ловит и порядок, и вложенность. */
const outline = (root: Element): string[] => {
  const walk = (node: Element, depth: number): string[] => [
    `${'  '.repeat(depth)}${node.tagName.toLowerCase()}.${node.getAttribute('class') ?? ''}`,
    ...Array.from(node.children).flatMap((child) => walk(child, depth + 1)),
  ];

  return Array.from(root.children).flatMap((child) => walk(child, 0));
};

/**
 * Эталон разметки каждой формы. Точно такой же список лежит в тестах Vue: DOM у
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

describe('Skeleton', () => {
  it('defaults to the board tile shape', () => {
    const root = renderSkeleton(<Skeleton />);

    expect(root.className).toBe(resolveSkeletonView({}).className);
    expect(outline(root)).toEqual(expectedOutline('board-tile'));
  });

  it.each(shapes)('renders the %s markup of the mockup', (shape) => {
    const root = renderSkeleton(<Skeleton shape={shape} />);

    expect(root.className).toBe(resolveSkeletonView({ shape }).className);
    expect(outline(root)).toEqual(expectedOutline(shape));
  });

  it('hides itself from assistive tech', () => {
    expect(renderSkeleton(<Skeleton />)).toHaveAttribute('aria-hidden', 'true');
  });

  it('does not let the consumer unhide the skeleton', () => {
    expect(renderSkeleton(<Skeleton aria-hidden={false} />)).toHaveAttribute('aria-hidden', 'true');
  });

  it('merges the consumer className after the component classes', () => {
    const root = renderSkeleton(<Skeleton className="board-grid__item" />);

    expect(root.className).toBe(resolveSkeletonView({ className: 'board-grid__item' }).className);
  });

  it('passes the rest of the props to the root', () => {
    expect(renderSkeleton(<Skeleton data-testid="tile" />)).toHaveAttribute('data-testid', 'tile');
  });
});
