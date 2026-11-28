import { describe, expect, it } from 'vitest';
import {
  checkClassNames,
  resolveCheckSlotView,
  resolveSelectionSlotView,
  selectionClassNames,
} from '../selection';

describe('resolveSelectionSlotView', () => {
  // Без оси пункт не в списке выбора — раскладка прежняя.
  it('draws no column when selected is not passed', () => {
    expect(resolveSelectionSlotView(undefined)).toMatchObject({ showSlot: false, showDot: false });
  });

  it('keeps an empty column for an item that is not selected', () => {
    expect(resolveSelectionSlotView(false)).toMatchObject({ showSlot: true, showDot: false });
  });

  it('puts the dot into the column of the selected item', () => {
    expect(resolveSelectionSlotView(true)).toStrictEqual({
      slotClassName: selectionClassNames.slot,
      dotClassName: selectionClassNames.dot,
      showSlot: true,
      showDot: true,
    });
  });
});

describe('resolveCheckSlotView (K-53)', () => {
  it('keeps a plain menuitem without the column when checked is not passed', () => {
    const view = resolveCheckSlotView(undefined);

    expect(view.showSlot).toBe(false);
    expect(view.showIcon).toBe(false);
    expect(view.role).toBe('menuitem');
    expect(view.ariaChecked).toBeUndefined();
  });

  it('turns the item into menuitemradio with a column and the check only when checked', () => {
    expect(resolveCheckSlotView(false)).toEqual({
      slotClassName: checkClassNames.slot,
      iconClassName: checkClassNames.icon,
      showSlot: true,
      showIcon: false,
      role: 'menuitemradio',
      ariaChecked: 'false',
    });
    expect(resolveCheckSlotView(true)).toMatchObject({
      showIcon: true,
      role: 'menuitemradio',
      ariaChecked: 'true',
    });
  });

  // Мультивыбор фильтра (K-53, MenuPanel `multi`): та же колонка и ✓, роль флажка.
  it('turns a checkbox item into menuitemcheckbox with the same column and check', () => {
    expect(resolveCheckSlotView(false, 'checkbox')).toEqual({
      slotClassName: checkClassNames.slot,
      iconClassName: checkClassNames.icon,
      showSlot: true,
      showIcon: false,
      role: 'menuitemcheckbox',
      ariaChecked: 'false',
    });
    expect(resolveCheckSlotView(true, 'checkbox')).toMatchObject({
      showIcon: true,
      role: 'menuitemcheckbox',
      ariaChecked: 'true',
    });
    expect(resolveCheckSlotView(true, 'radio').role).toBe('menuitemradio');
  });

  it('ignores the check role of an item that is not a choice', () => {
    expect(resolveCheckSlotView(undefined, 'checkbox')).toMatchObject({
      showSlot: false,
      role: 'menuitem',
      ariaChecked: undefined,
    });
  });
});
