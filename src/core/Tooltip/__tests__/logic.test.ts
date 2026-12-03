import { describe, expect, it } from 'vitest';
import { planTooltipPosition } from '../logic';

const viewport = { width: 1000, height: 600 };

describe('planTooltipPosition', () => {
  it('puts the panel under the anchor, shifted to the left', () => {
    expect(
      planTooltipPosition({
        anchor: { top: 100, bottom: 116, left: 200 },
        viewport,
        width: 180,
        height: 60,
      }),
    ).toStrictEqual({ left: 192, top: 122, placement: 'bottom' });
  });

  it('flips above when the space below is short and above is larger', () => {
    expect(
      planTooltipPosition({
        anchor: { top: 560, bottom: 576, left: 200 },
        viewport,
        width: 180,
        height: 60,
      }),
    ).toStrictEqual({ left: 192, top: 494, placement: 'top' });
  });

  it('keeps to the bottom when neither side fits but below is larger', () => {
    expect(
      planTooltipPosition({
        anchor: { top: 20, bottom: 36, left: 200 },
        viewport: { width: 1000, height: 80 },
        width: 180,
        height: 60,
      }).placement,
    ).toBe('bottom');
  });

  it('stays inside the window on both sides', () => {
    const at = (left: number) =>
      planTooltipPosition({
        anchor: { top: 100, bottom: 116, left },
        viewport,
        width: 180,
        height: 60,
      }).left;
    expect(at(2)).toBe(8);
    expect(at(990)).toBe(812);
  });
});
