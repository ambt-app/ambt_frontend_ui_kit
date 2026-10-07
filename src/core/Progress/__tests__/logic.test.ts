import { describe, expect, it } from 'vitest';
import { progressClassNames } from '../classNames';
import { resolveProgressView } from '../logic';

const kinds = (view: ReturnType<typeof resolveProgressView>) =>
  view.segments.map((segment) => segment.kind);

describe('resolveProgressView', () => {
  it('lays the segments out as done, in progress, todo with the counts as shares', () => {
    const view = resolveProgressView({ done: 2, inProgress: 1, todo: 3 });

    expect(view.role).toBe('img');
    expect(view.visible).toBe(true);
    expect(view.segments).toEqual([
      {
        kind: 'done',
        className: `${progressClassNames.segment} ${progressClassNames.segmentDone}`,
        grow: 2,
      },
      {
        kind: 'inProgress',
        className: `${progressClassNames.segment} ${progressClassNames.segmentInProgress}`,
        grow: 1,
      },
      {
        kind: 'todo',
        className: `${progressClassNames.segment} ${progressClassNames.segmentTodo}`,
        grow: 3,
      },
    ]);
  });

  // Пустой отрезок дал бы лишний зазор — дыру посреди полосы.
  it('leaves out the segments with nothing in them', () => {
    expect(kinds(resolveProgressView({ done: 5, inProgress: 0, todo: 0 }))).toEqual(['done']);
    expect(kinds(resolveProgressView({ done: 0, inProgress: 2, todo: 1 }))).toEqual([
      'inProgress',
      'todo',
    ]);
  });

  it('draws no bar when there are no tasks at all', () => {
    const view = resolveProgressView({ done: 0, inProgress: 0, todo: 0 });

    expect(view.visible).toBe(false);
    expect(view.segments).toEqual([]);
  });

  it('treats negative and non-finite counts as zero', () => {
    const view = resolveProgressView({
      done: -1,
      inProgress: Number.NaN,
      todo: Number.POSITIVE_INFINITY,
    });

    expect(view.visible).toBe(false);
  });

  it('appends the consumer class to the root', () => {
    expect(resolveProgressView({ done: 1, inProgress: 0, todo: 0, className: 'x' }).className).toBe(
      `${progressClassNames.root} x`,
    );
  });
});
