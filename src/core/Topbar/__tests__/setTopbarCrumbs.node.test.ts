// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { clearTopbarCrumbs, setTopbarCrumbs } from '../utils/setTopbarCrumbs';

/** Без window (SSR, тест без DOM) отправка — no-op, как у тостов (ADR-070). */
describe('topbar crumbs dispatcher without window', () => {
  it('does nothing and does not throw', () => {
    expect(typeof window).toBe('undefined');
    expect(() =>
      setTopbarCrumbs('wiki', [{ label: 'Разработка' }], { title: 'Онбординг' }),
    ).not.toThrow();
    expect(() => clearTopbarCrumbs('wiki')).not.toThrow();
  });
});
