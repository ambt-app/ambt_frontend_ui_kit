import { describe, expect, it } from 'vitest';
import { chipClassNames } from '../classNames';
import { resolveChipView } from '../logic';

describe('resolveChipView', () => {
  it('defaults without dismiss and without disabled', () => {
    const view = resolveChipView({});

    expect(view.rootClassName).toBe(chipClassNames.root);
    expect(view.showDismiss).toBe(false);
    expect(view.isDisabled).toBe(false);
  });

  it('enables dismiss when dismissible', () => {
    const view = resolveChipView({ dismissible: true });

    expect(view.showDismiss).toBe(true);
  });

  it('applies the disabled modifier', () => {
    const view = resolveChipView({ disabled: true });

    expect(view.rootClassName).toBe(`${chipClassNames.root} ${chipClassNames.disabled}`);
    expect(view.isDisabled).toBe(true);
  });

  it('appends the consumer className last', () => {
    const view = resolveChipView({ className: 'page-chip' });

    expect(view.rootClassName).toBe(`${chipClassNames.root} page-chip`);
  });
});
