import { describe, expect, it } from 'vitest';
import { entityDrawerStateClassNames } from '../classNames';
import { resolveEntityDrawerStateView } from '../logic';

/** Общий вид состояний шторки сущности (ADR-074, решение 3, п. 8). */
describe('resolveEntityDrawerStateView', () => {
  it.each([
    ['noAccess', 'lock'],
    ['deleted', 'trash'],
    ['error', 'warning'],
    ['former', 'user'],
  ] as const)('draws %s with the %s icon and no spinner', (state, icon) => {
    expect(resolveEntityDrawerStateView({ state, hasClose: false, hasRetry: false })).toMatchObject(
      {
        icon,
        showSpinner: false,
      },
    );
  });

  it('shows a spinner instead of an icon while loading', () => {
    expect(
      resolveEntityDrawerStateView({ state: 'loading', hasClose: false, hasRetry: false }),
    ).toMatchObject({ icon: null, showSpinner: true });
  });

  it('offers retry only on error with a handler', () => {
    expect(
      resolveEntityDrawerStateView({ state: 'error', hasClose: false, hasRetry: true }).showRetry,
    ).toBe(true);
    expect(
      resolveEntityDrawerStateView({ state: 'error', hasClose: false, hasRetry: false }).showRetry,
    ).toBe(false);
    expect(
      resolveEntityDrawerStateView({ state: 'noAccess', hasClose: false, hasRetry: true })
        .showRetry,
    ).toBe(false);
  });

  it('draws the close row only with a handler and keeps the class of the consumer', () => {
    const view = resolveEntityDrawerStateView({
      state: 'deleted',
      hasClose: true,
      hasRetry: false,
      className: 'extra',
    });

    expect(view.showClose).toBe(true);
    expect(view.rootClassName).toBe(`${entityDrawerStateClassNames.root} extra`);
  });
});
