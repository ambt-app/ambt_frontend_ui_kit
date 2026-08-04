import { describe, expect, it } from 'vitest';
import { cardClassNames } from '../classNames';
import { resolveCardView } from '../logic';

describe('resolveCardView', () => {
  it('defaults to the root class without sections', () => {
    const view = resolveCardView({});

    expect(view.className).toBe(cardClassNames.root);
    expect(view.showTitle).toBe(false);
    expect(view.showContent).toBe(false);
  });

  it('appends the consumer className last', () => {
    const view = resolveCardView({ className: 'dashboard-card' });

    expect(view.className).toBe(`${cardClassNames.root} dashboard-card`);
  });

  it('shows title and content when present', () => {
    const view = resolveCardView({ hasTitle: true, hasContent: true });

    expect(view.showTitle).toBe(true);
    expect(view.showContent).toBe(true);
  });

  it('shows only the title when content is absent', () => {
    const view = resolveCardView({ hasTitle: true });

    expect(view.showTitle).toBe(true);
    expect(view.showContent).toBe(false);
  });

  it('shows only content when title is absent', () => {
    const view = resolveCardView({ hasContent: true });

    expect(view.showTitle).toBe(false);
    expect(view.showContent).toBe(true);
  });
});
