import { describe, expect, it } from 'vitest';
import { selectionClassNames } from '../../shared/selection';
import { actionSheetClassNames } from '../classNames';
import { resolveActionSheetItemView, resolveActionSheetView } from '../logic';

describe('resolveActionSheetView', () => {
  it('defaults to the root class with grabber, handle and content class names', () => {
    const view = resolveActionSheetView({});

    expect(view.className).toBe(actionSheetClassNames.root);
    expect(view.grabberClassName).toBe(actionSheetClassNames.grabber);
    expect(view.handleClassName).toBe(actionSheetClassNames.handle);
    expect(view.contentClassName).toBe(actionSheetClassNames.content);
    expect(view.titleClassName).toBe(actionSheetClassNames.title);
    expect(view.role).toBe('menu');
  });

  it('hides the title by default', () => {
    expect(resolveActionSheetView({}).showTitle).toBe(false);
  });

  it('shows the title when the adapter reports one', () => {
    expect(resolveActionSheetView({ hasTitle: true }).showTitle).toBe(true);
  });

  it('appends the consumer className last', () => {
    expect(resolveActionSheetView({ className: 'task-sheet' }).className).toBe(
      `${actionSheetClassNames.root} task-sheet`,
    );
  });
});

describe('resolveActionSheetItemView', () => {
  it('defaults to the normal tone without icon and trailing', () => {
    const view = resolveActionSheetItemView({});

    expect(view.className).toBe(
      `${actionSheetClassNames.item} ${actionSheetClassNames.itemNormal}`,
    );
    expect(view.iconClassName).toBe(actionSheetClassNames.itemIcon);
    expect(view.textClassName).toBe(actionSheetClassNames.itemText);
    expect(view.labelClassName).toBe(actionSheetClassNames.itemLabel);
    expect(view.hintClassName).toBe(actionSheetClassNames.itemHint);
    expect(view.trailingClassName).toBe(actionSheetClassNames.itemTrailing);
    expect(view.showIcon).toBe(false);
    expect(view.showTrailing).toBe(false);
    expect(view.showHint).toBe(false);
    expect(view.disabled).toBe(false);
    expect(view.role).toBe('menuitem');
    expect(view.showSelection).toBe(false);
  });

  // Ось списка выбора — как у `PopupItem`: колонка у каждого пункта, точка и вес
  // 600 у выбранного.
  it('reserves the selection column and marks the selected item', () => {
    const idle = resolveActionSheetItemView({ selected: false });
    const picked = resolveActionSheetItemView({ selected: true });

    expect(idle.showSelection).toBe(true);
    expect(idle.showSelectionDot).toBe(false);
    expect(idle.className).not.toContain(actionSheetClassNames.itemSelected);
    expect(picked.showSelectionDot).toBe(true);
    expect(picked.className).toContain(actionSheetClassNames.itemSelected);
    expect(picked.selectionClassName).toBe(selectionClassNames.slot);
    expect(picked.selectionDotClassName).toBe(selectionClassNames.dot);
  });

  it('applies the danger tone', () => {
    expect(resolveActionSheetItemView({ tone: 'danger' }).className).toContain(
      actionSheetClassNames.itemDanger,
    );
  });

  it('lets the disabled modifier displace the tone instead of stacking with it', () => {
    const view = resolveActionSheetItemView({ tone: 'danger', disabled: true });

    // Disabled стоит на той же оси Tone, что Normal и Danger: выключенная
    // архивация читается серой, а не красной, и цвет не зависит от того,
    // в каком порядке правила тонов лежат в styles.scss.
    expect(view.className).toBe(
      `${actionSheetClassNames.item} ${actionSheetClassNames.itemDisabled}`,
    );
    expect(view.className).not.toContain(actionSheetClassNames.itemDanger);
    expect(view.disabled).toBe(true);
    expect(view.ariaDisabled).toBeUndefined();
  });

  // Пункт листа в меню с клавиатурой: погашен `aria-disabled`, фокус принимает.
  it('keeps a disabled item focusable with aria-disabled when asked', () => {
    const view = resolveActionSheetItemView({ disabled: true, focusableWhenDisabled: true });

    expect(view.className).toBe(
      `${actionSheetClassNames.item} ${actionSheetClassNames.itemDisabled}`,
    );
    expect(view.disabled).toBe(false);
    expect(view.ariaDisabled).toBe('true');
    expect(
      resolveActionSheetItemView({ focusableWhenDisabled: true }).ariaDisabled,
    ).toBeUndefined();
  });

  it('reports icon, trailing and hint slots', () => {
    const view = resolveActionSheetItemView({ hasIcon: true, hasTrailing: true, hasHint: true });

    expect(view.showIcon).toBe(true);
    expect(view.showTrailing).toBe(true);
    expect(view.showHint).toBe(true);
  });

  // Пункт с подсказкой растёт от высоты 56: колонка переносится и растёт при
  // увеличенном шрифте. Без подсказки модификатора нет — пункт ровно 56.
  it('marks the item with a hint so it grows from the height of 56', () => {
    expect(resolveActionSheetItemView({ hasHint: true, className: 'board-item' }).className).toBe(
      `${actionSheetClassNames.item} ${actionSheetClassNames.itemNormal} ${actionSheetClassNames.itemWithHint} board-item`,
    );
    expect(resolveActionSheetItemView({}).className).not.toContain(
      actionSheetClassNames.itemWithHint,
    );
  });

  it('appends the consumer className last after the modifiers', () => {
    const view = resolveActionSheetItemView({ disabled: true, className: 'archive-item' });

    expect(view.className).toBe(
      `${actionSheetClassNames.item} ${actionSheetClassNames.itemDisabled} archive-item`,
    );
  });
});

describe('resolveActionSheetItemView checked (K-53)', () => {
  it('mirrors PopupItem: menuitemradio with the check column', () => {
    expect(resolveActionSheetItemView({}).role).toBe('menuitem');
    const on = resolveActionSheetItemView({ checked: true });
    expect([on.role, on.ariaChecked, on.showCheck, on.showCheckIcon]).toEqual([
      'menuitemradio',
      'true',
      true,
      true,
    ]);
  });
});
