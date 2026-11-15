import { describe, expect, it } from 'vitest';
import { selectButtonClassNames } from '../classNames';
import { resolveSelectButtonView } from '../logic';

describe('resolveSelectButtonView', () => {
  it('defaults to the regular field without prefix, closed and inactive', () => {
    const view = resolveSelectButtonView({});

    expect(view.className).toBe(selectButtonClassNames.root);
    expect(view.showPrefix).toBe(false);
    expect(view.ariaExpanded).toBe(false);
  });

  it('adds small, active and expanded modifiers and the consumer class last', () => {
    const view = resolveSelectButtonView({
      size: 'small',
      active: true,
      expanded: true,
      hasPrefix: true,
      className: 'org-sort',
    });

    expect(view.className).toBe(
      [
        selectButtonClassNames.root,
        selectButtonClassNames.small,
        selectButtonClassNames.active,
        selectButtonClassNames.expanded,
        'org-sort',
      ].join(' '),
    );
    expect(view.showPrefix).toBe(true);
    expect(view.ariaExpanded).toBe(true);
  });
});
