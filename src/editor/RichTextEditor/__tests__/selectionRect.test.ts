import { describe, expect, it } from 'vitest';
import { clampSelectionRectToBox } from '../toolbar/selectionRect';

/** Видимое окно прокручиваемого поля чата: 184px от 400 до 584. */
const BOX = new DOMRect(40, 400, 560, 184);
const rect = (top: number, bottom: number) => ({ top, bottom, left: 60, right: 300 });

describe('clampSelectionRectToBox', () => {
  it('leaves a selection that is fully visible as is', () => {
    expect(clampSelectionRectToBox(rect(420, 500), BOX)).toEqual(rect(420, 500));
  });

  it('cuts the start that is scrolled above the field and the end below it', () => {
    // ⌘A в прокрученном поле: начало текста на 300px выше поля, конец — на 200px ниже.
    expect(clampSelectionRectToBox(rect(100, 784), BOX)).toEqual(rect(400, 584));
  });

  it('keeps a selection above the field at its top edge', () => {
    expect(clampSelectionRectToBox(rect(100, 140), BOX)).toEqual(rect(400, 400));
  });

  it('keeps a selection below the field at its bottom edge', () => {
    expect(clampSelectionRectToBox(rect(700, 740), BOX)).toEqual(rect(584, 584));
  });

  it('does not cut anything while the field has no size yet', () => {
    expect(clampSelectionRectToBox(rect(100, 784), new DOMRect(0, 0, 0, 0))).toEqual(
      rect(100, 784),
    );
  });
});
