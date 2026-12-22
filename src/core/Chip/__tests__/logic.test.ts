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

  // AMBT-650: ушедший человек (кадр CH-3.8.3) — модификатор, а не погашенный чип.
  it('applies the gone modifier without disabling anything', () => {
    const view = resolveChipView({ gone: true, dismissible: true });

    expect(view.rootClassName).toBe(`${chipClassNames.root} ${chipClassNames.gone}`);
    expect(view.isDisabled).toBe(false);
    expect(view.isDismissDisabled).toBe(false);
  });

  it('disables only the dismiss button with dismissDisabled', () => {
    const view = resolveChipView({ dismissible: true, dismissDisabled: true });

    expect(view.rootClassName).toBe(chipClassNames.root);
    expect(view.isDisabled).toBe(false);
    expect(view.isDismissDisabled).toBe(true);
  });

  it('disabled disables the dismiss button too', () => {
    expect(resolveChipView({ disabled: true }).isDismissDisabled).toBe(true);
  });

  it('appends the consumer className last', () => {
    const view = resolveChipView({ className: 'page-chip' });

    expect(view.rootClassName).toBe(`${chipClassNames.root} page-chip`);
  });

  // «Уже в беседе» кадра DmModal: md без ✕ — fixed; с ✕ (даже погашенным) и sm — нет.
  it('marks md without a dismiss button as fixed', () => {
    expect(resolveChipView({ size: 'md' }).rootClassName).toBe(
      `${chipClassNames.root} ${chipClassNames.md} ${chipClassNames.fixed}`,
    );
    expect(resolveChipView({ size: 'md', dismissible: true }).rootClassName).not.toContain(
      chipClassNames.fixed,
    );
    expect(
      resolveChipView({ size: 'md', dismissible: true, dismissDisabled: true }).rootClassName,
    ).not.toContain(chipClassNames.fixed);
    expect(resolveChipView({ size: 'sm' }).rootClassName).not.toContain(chipClassNames.fixed);
  });

  // AMBT-657: чип людей кадра DmModal «Кому» — размер md, по умолчанию sm без модификатора.
  it('adds the md modifier only for size md', () => {
    expect(resolveChipView({}).rootClassName).toBe(chipClassNames.root);
    expect(resolveChipView({ size: 'sm' }).rootClassName).toBe(chipClassNames.root);
    expect(resolveChipView({ size: 'md', dismissible: true }).rootClassName).toBe(
      `${chipClassNames.root} ${chipClassNames.md}`,
    );
  });
});
