import { describe, expect, it } from 'vitest';
import { checklistProgressClassNames as cls } from '../classNames';
import { resolveChecklistProgressView } from '../logic';

describe('resolveChecklistProgressView (K-56)', () => {
  it('draws nothing without items', () => {
    expect(resolveChecklistProgressView({ done: 0, total: 0 }).visible).toBe(false);
    expect(resolveChecklistProgressView({ done: 2, total: Number.NaN }).visible).toBe(false);
  });

  it('counts a part and the «done» tone', () => {
    const part = resolveChecklistProgressView({ done: 3, total: 5 });
    expect(part).toMatchObject({ visible: true, complete: false, done: 3, total: 5, percent: 60 });
    expect(part.className).toBe(cls.root);

    const all = resolveChecklistProgressView({ done: 5, total: 5, variant: 'bar', className: 'x' });
    expect(all.complete).toBe(true);
    expect(all.className).toBe(`${cls.root} ${cls.bar} ${cls.complete} x`);
  });

  it('clamps done into 0…total', () => {
    expect(resolveChecklistProgressView({ done: 9, total: 4 })).toMatchObject({
      done: 4,
      complete: true,
    });
    expect(resolveChecklistProgressView({ done: -1, total: 4 }).done).toBe(0);
  });
});
