import { describe, expect, it } from 'vitest';
import { filterChipClassNames as c } from '../classNames';
import { resolveFilterChipView } from '../logic';

describe('resolveFilterChipView', () => {
  it('выключенный чип без меню и ✕ — голая пилюля', () => {
    const view = resolveFilterChipView({});

    expect(view.rootClassName).toBe(c.root);
    expect(view.isPressed).toBe(false);
    expect(view.popup).toBeUndefined();
    expect(view.showCaret).toBe(false);
    expect(view.showDismiss).toBe(false);
  });

  it('включённый красит корень и отдаёт aria-pressed', () => {
    const view = resolveFilterChipView({ pressed: true });

    expect(view.rootClassName).toBe(`${c.root} ${c.on}`);
    expect(view.isPressed).toBe(true);
  });

  it('меню рисует ▾ и передаёт вид всплывающего', () => {
    const view = resolveFilterChipView({ popup: 'dialog' });

    expect(view.showCaret).toBe(true);
    expect(view.popup).toBe('dialog');
  });

  it('✕ снимает правое поле тела и показывается', () => {
    const view = resolveFilterChipView({ dismissible: true });

    expect(view.rootClassName).toContain(c.dismissible);
    expect(view.showDismiss).toBe(true);
  });

  it('погашенный чип и класс потребителя', () => {
    const view = resolveFilterChipView({ disabled: true, className: 'filters__chip' });

    expect(view.rootClassName).toBe(`${c.root} ${c.disabled} filters__chip`);
    expect(view.isDisabled).toBe(true);
  });
});
