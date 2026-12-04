import { describe, expect, it } from 'vitest';
import { cellButtonClassNames as c } from '../classNames';
import { resolveCellButtonView } from '../logic';

describe('resolveCellButtonView', () => {
  it('в покое — шеврон, без индикатора', () => {
    expect(resolveCellButtonView({})).toStrictEqual({
      className: c.root,
      showChevron: true,
      showSpinner: false,
    });
  });

  it('открыт и сохраняется', () => {
    expect(resolveCellButtonView({ open: true, className: 'x' }).className).toBe(
      `${c.root} ${c.open} x`,
    );
    expect(resolveCellButtonView({ saving: true })).toStrictEqual({
      className: `${c.root} ${c.saving}`,
      showChevron: false,
      showSpinner: true,
    });
  });
});
