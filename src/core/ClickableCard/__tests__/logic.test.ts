import { describe, expect, it } from 'vitest';
import { clickableCardClassNames } from '../classNames';
import { resolveClickableCardView } from '../logic';

describe('resolveClickableCardView', () => {
  it('defaults to the root class with both slots hidden', () => {
    const view = resolveClickableCardView({});

    expect(view.className).toBe(clickableCardClassNames.root);
    expect(view.showIcon).toBe(false);
    expect(view.showLabel).toBe(false);
  });

  it('appends the consumer className last', () => {
    const view = resolveClickableCardView({ className: 'boards-tile' });

    expect(view.className).toBe(`${clickableCardClassNames.root} boards-tile`);
  });

  it('shows only the slots it was given', () => {
    const view = resolveClickableCardView({ hasIcon: true });

    expect(view.showIcon).toBe(true);
    expect(view.showLabel).toBe(false);
  });
});
