import { describe, expect, it } from 'vitest';
import { resolveSelectionSlotView, selectionClassNames } from '../selection';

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
