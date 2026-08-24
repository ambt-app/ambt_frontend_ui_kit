import { describe, expect, it } from 'vitest';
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
    expect(view.labelClassName).toBe(actionSheetClassNames.itemLabel);
    expect(view.trailingClassName).toBe(actionSheetClassNames.itemTrailing);
    expect(view.showIcon).toBe(false);
    expect(view.showTrailing).toBe(false);
    expect(view.disabled).toBe(false);
    expect(view.role).toBe('menuitem');
  });

  it('applies the danger tone', () => {
    expect(resolveActionSheetItemView({ tone: 'danger' }).className).toContain(
      actionSheetClassNames.itemDanger,
    );
  });

  it('keeps the tone modifier next to the disabled one', () => {
    const view = resolveActionSheetItemView({ tone: 'danger', disabled: true });

    expect(view.className).toBe(
      `${actionSheetClassNames.item} ${actionSheetClassNames.itemDanger} ${actionSheetClassNames.itemDisabled}`,
    );
    expect(view.disabled).toBe(true);
  });

  it('reports icon and trailing slots', () => {
    const view = resolveActionSheetItemView({ hasIcon: true, hasTrailing: true });

    expect(view.showIcon).toBe(true);
    expect(view.showTrailing).toBe(true);
  });

  it('appends the consumer className last after the modifiers', () => {
    const view = resolveActionSheetItemView({ disabled: true, className: 'archive-item' });

    expect(view.className).toBe(
      `${actionSheetClassNames.item} ${actionSheetClassNames.itemNormal} ${actionSheetClassNames.itemDisabled} archive-item`,
    );
  });
});
