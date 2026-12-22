import { describe, expect, it } from 'vitest';
import { countBadgeClassNames } from '../classNames';
import { COUNT_BADGE_MAX, formatCountBadge, resolveCountBadgeView } from '../logic';

// ADR-105, решение 2: число — 1…99, дальше «99+»; сервер усекает слагаемые на 100.
describe('formatCountBadge', () => {
  it('shows 1…99 as is', () => {
    expect(formatCountBadge(1)).toBe('1');
    expect(formatCountBadge(9)).toBe('9');
    expect(formatCountBadge(COUNT_BADGE_MAX)).toBe('99');
  });

  it('caps everything above 99 at «99+»', () => {
    expect(formatCountBadge(100)).toBe('99+');
    expect(formatCountBadge(250)).toBe('99+');
  });

  it('shows nothing for zero, negative and non-numbers', () => {
    expect(formatCountBadge(0)).toBe('');
    expect(formatCountBadge(-3)).toBe('');
    expect(formatCountBadge(0.9)).toBe('');
    expect(formatCountBadge(Number.NaN)).toBe('');
    expect(formatCountBadge(Number.POSITIVE_INFINITY)).toBe('');
  });

  it('drops the fractional part', () => {
    expect(formatCountBadge(3.8)).toBe('3');
  });
});

describe('resolveCountBadgeView', () => {
  it('hides the badge at zero', () => {
    expect(resolveCountBadgeView({ count: 0 }).hidden).toBe(true);
    expect(resolveCountBadgeView({ count: 2 }).hidden).toBe(false);
  });

  it('puts the root class first and the ring only on request', () => {
    expect(resolveCountBadgeView({ count: 2 }).className).toBe(countBadgeClassNames.root);
    expect(resolveCountBadgeView({ count: 2, ringed: true }).className).toBe(
      `${countBadgeClassNames.root} ${countBadgeClassNames.ringed}`,
    );
  });

  it('appends the consumer className last', () => {
    expect(resolveCountBadgeView({ count: 2, className: 'rail-badge' }).className).toBe(
      `${countBadgeClassNames.root} rail-badge`,
    );
  });
});
