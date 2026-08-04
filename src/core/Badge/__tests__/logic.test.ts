import { describe, expect, it } from 'vitest';
import { badgeClassNames } from '../classNames';
import { resolveBadgeView } from '../logic';
import type { BadgeStatus } from '../model/types';

const statuses: BadgeStatus[] = ['brand', 'success', 'error', 'warning', 'info', 'neutral'];

describe('resolveBadgeView', () => {
  it('defaults to the brand status', () => {
    const view = resolveBadgeView({});

    expect(view.className).toBe(`${badgeClassNames.root} ${badgeClassNames.brand}`);
  });

  it.each(statuses)('applies the %s status modifier', (status) => {
    const view = resolveBadgeView({ status });

    expect(view.className).toBe(`${badgeClassNames.root} ${badgeClassNames[status]}`);
  });

  it('appends the consumer className last', () => {
    const view = resolveBadgeView({ status: 'success', className: 'page-badge' });

    expect(view.className).toBe(`${badgeClassNames.root} ${badgeClassNames.success} page-badge`);
  });
});
