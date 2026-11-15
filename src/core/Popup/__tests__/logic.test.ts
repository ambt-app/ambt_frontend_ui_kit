import { describe, expect, it } from 'vitest';
import { selectionClassNames } from '../../shared/selection';
import { popupClassNames } from '../classNames';
import { resolvePopupItemView, resolvePopupView } from '../logic';

describe('resolvePopupView', () => {
  it('defaults to the root class with the menu role', () => {
    const view = resolvePopupView({});

    expect(view.className).toBe(popupClassNames.root);
    expect(view.role).toBe('menu');
  });

  it('appends the consumer className last', () => {
    expect(resolvePopupView({ className: 'board-menu' }).className).toBe(
      `${popupClassNames.root} board-menu`,
    );
  });
});

describe('resolvePopupItemView', () => {
  it('defaults to the normal tone with every slot hidden', () => {
    const view = resolvePopupItemView({});

    expect(view.className).toBe(`${popupClassNames.item} ${popupClassNames.itemNormal}`);
    expect(view.role).toBe('menuitem');
    expect(view.disabled).toBe(false);
    expect(view.showIcon).toBe(false);
    expect(view.showDot).toBe(false);
    expect(view.showCounter).toBe(false);
    expect(view.showKey).toBe(false);
    expect(view.showTrailing).toBe(false);
    expect(view.showHint).toBe(false);
    expect(view.showSelection).toBe(false);
    expect(view.showSelectionDot).toBe(false);
  });

  // Ось списка выбора (K-07, K-17): колонка у каждого пункта списка, точка и
  // вес 600 — у выбранного. Без оси класс пункта прежний.
  it('reserves the selection column and marks the selected item', () => {
    const idle = resolvePopupItemView({ selected: false });
    const picked = resolvePopupItemView({ selected: true });

    expect(idle.showSelection).toBe(true);
    expect(idle.showSelectionDot).toBe(false);
    expect(idle.className).toBe(`${popupClassNames.item} ${popupClassNames.itemNormal}`);
    expect(picked.showSelectionDot).toBe(true);
    expect(picked.className).toBe(
      `${popupClassNames.item} ${popupClassNames.itemNormal} ${popupClassNames.itemSelected}`,
    );
    expect(picked.selectionClassName).toBe(selectionClassNames.slot);
    expect(picked.selectionDotClassName).toBe(selectionClassNames.dot);
  });

  it('exposes the child class names', () => {
    const view = resolvePopupItemView({});

    expect(view.iconClassName).toBe(popupClassNames.itemIcon);
    expect(view.dotClassName).toBe(popupClassNames.itemDot);
    expect(view.textClassName).toBe(popupClassNames.itemText);
    expect(view.labelClassName).toBe(popupClassNames.itemLabel);
    expect(view.hintClassName).toBe(popupClassNames.itemHint);
    expect(view.counterClassName).toBe(popupClassNames.itemCounter);
    expect(view.keyClassName).toBe(popupClassNames.itemKey);
    expect(view.trailingClassName).toBe(popupClassNames.itemTrailing);
  });

  it('applies the danger and muted tones', () => {
    expect(resolvePopupItemView({ tone: 'danger' }).className).toContain(
      popupClassNames.itemDanger,
    );
    expect(resolvePopupItemView({ tone: 'muted' }).className).toContain(popupClassNames.itemMuted);
  });

  it('replaces the tone modifier when disabled', () => {
    const view = resolvePopupItemView({ tone: 'danger', disabled: true });

    expect(view.className).toBe(`${popupClassNames.item} ${popupClassNames.itemDisabled}`);
    expect(view.className).not.toContain(popupClassNames.itemDanger);
    expect(view.disabled).toBe(true);
    expect(view.ariaDisabled).toBeUndefined();
  });

  // Пункт меню с клавиатурой: погашен `aria-disabled`, фокус принимает (APG).
  it('keeps a disabled item focusable with aria-disabled when asked', () => {
    const view = resolvePopupItemView({
      tone: 'danger',
      disabled: true,
      focusableWhenDisabled: true,
    });

    expect(view.className).toBe(`${popupClassNames.item} ${popupClassNames.itemDisabled}`);
    expect(view.disabled).toBe(false);
    expect(view.ariaDisabled).toBe('true');
  });

  it('adds nothing to an enabled item that may stay focusable', () => {
    const view = resolvePopupItemView({ focusableWhenDisabled: true });

    expect(view.disabled).toBe(false);
    expect(view.ariaDisabled).toBeUndefined();
    expect(view.className).toBe(`${popupClassNames.item} ${popupClassNames.itemNormal}`);
  });

  it('turns the slot flags on', () => {
    const view = resolvePopupItemView({
      hasIcon: true,
      hasDot: true,
      hasCounter: true,
      hasKey: true,
      hasTrailing: true,
      hasHint: true,
    });

    expect(view.showHint).toBe(true);
    expect(view.showIcon).toBe(true);
    expect(view.showDot).toBe(true);
    expect(view.showCounter).toBe(true);
    expect(view.showKey).toBe(true);
    expect(view.showTrailing).toBe(true);
  });

  it('appends the consumer className last after the tone', () => {
    const view = resolvePopupItemView({ tone: 'muted', className: 'wide-item' });

    expect(view.className).toBe(`${popupClassNames.item} ${popupClassNames.itemMuted} wide-item`);
  });
});

describe('resolvePopupItemView checked (K-53)', () => {
  it('is a menuitem without aria-checked by default', () => {
    const view = resolvePopupItemView({});

    expect(view.role).toBe('menuitem');
    expect(view.ariaChecked).toBeUndefined();
    expect(view.showCheck).toBe(false);
  });

  it('becomes menuitemradio with the check column', () => {
    const off = resolvePopupItemView({ checked: false });
    const on = resolvePopupItemView({ checked: true });

    expect([off.role, off.ariaChecked, off.showCheck, off.showCheckIcon]).toEqual([
      'menuitemradio',
      'false',
      true,
      false,
    ]);
    expect([on.role, on.ariaChecked, on.showCheckIcon]).toEqual(['menuitemradio', 'true', true]);
  });
});
