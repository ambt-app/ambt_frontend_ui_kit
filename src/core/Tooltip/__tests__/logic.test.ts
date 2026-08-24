import { describe, expect, it } from 'vitest';
import { tooltipClassNames } from '../classNames';
import { resolveTooltipView } from '../logic';

describe('resolveTooltipView', () => {
  it('returns the root class alone by default', () => {
    expect(resolveTooltipView({}).className).toBe(tooltipClassNames.root);
  });

  it('exposes the tooltip role', () => {
    expect(resolveTooltipView({}).role).toBe('tooltip');
  });

  it('appends the consumer className last', () => {
    const { className } = resolveTooltipView({ className: 'menu-item-hint' });

    expect(className).toBe(`${tooltipClassNames.root} menu-item-hint`);
  });

  it('drops an empty consumer className instead of leaving a trailing space', () => {
    expect(resolveTooltipView({ className: '' }).className).toBe(tooltipClassNames.root);
  });
});
