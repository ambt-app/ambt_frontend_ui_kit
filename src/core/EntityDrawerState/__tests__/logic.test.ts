import { describe, expect, it } from 'vitest';
import { entityDrawerStateClassNames } from '../classNames';
import { resolveEntityDrawerStateView } from '../logic';

/** Общий вид состояний шторки сущности (K-43). */
describe('resolveEntityDrawerStateView', () => {
  it.each([
    ['noAccess', 'lock'],
    ['deleted', 'deleted'],
    ['trashed', 'trash'],
    ['error', null],
    ['empty', null],
  ] as const)('draws %s with the %s icon in a status panel', (state, icon) => {
    expect(resolveEntityDrawerStateView({ state, hasRetry: false })).toMatchObject({
      icon,
      showSkeleton: false,
      role: 'status',
    });
  });

  it('shows a skeleton while loading', () => {
    expect(resolveEntityDrawerStateView({ state: 'loading', hasRetry: false })).toMatchObject({
      icon: null,
      showSkeleton: true,
    });
  });

  it('offers retry only on error with a handler and alerts then', () => {
    expect(resolveEntityDrawerStateView({ state: 'error', hasRetry: true })).toMatchObject({
      showRetry: true,
      role: 'alert',
    });
    expect(resolveEntityDrawerStateView({ state: 'noAccess', hasRetry: true }).showRetry).toBe(
      false,
    );
  });

  it('keeps the class of the consumer', () => {
    expect(
      resolveEntityDrawerStateView({ state: 'deleted', hasRetry: false, className: 'x' })
        .rootClassName,
    ).toBe(`${entityDrawerStateClassNames.root} x`);
  });
});
