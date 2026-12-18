import type { Editor } from '@tiptap/core';

/** Прямоугольник выделения в координатах окна. */
export interface SelectionRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * Сводит прямоугольник выделения к видимой части поля: `coordsAtPos` отдаёт координаты
 * текста, а прокручиваемое поле (профиль `chat`, max-height 184 / 196) показывает из них
 * только часть, поэтому у прокрученного ⌘A начало лежит выше поля, а конец — ниже. Вне
 * поля прямоугольник прижимается к ближайшему краю. Поле без размеров (ещё не
 * отрисовано) не режет ничего.
 */
export const clampSelectionRectToBox = (rect: SelectionRect, box: DOMRect): SelectionRect => {
  if (box.width === 0 && box.height === 0) {
    return rect;
  }
  return {
    ...rect,
    top: clamp(rect.top, box.top, box.bottom),
    bottom: clamp(rect.bottom, box.top, box.bottom),
  };
};

/**
 * Прямоугольник выделения `from…to` в координатах окна, обрезанный видимой частью поля.
 * Бросает, если позиции вне документа (как `coordsAtPos`).
 */
export const readVisibleSelectionRect = (
  editor: Editor,
  from: number,
  to: number,
): SelectionRect => {
  const start = editor.view.coordsAtPos(from);
  const end = editor.view.coordsAtPos(to);
  return clampSelectionRectToBox(
    {
      top: Math.min(start.top, end.top),
      bottom: Math.max(start.bottom, end.bottom),
      left: start.left,
      right: end.right,
    },
    // `view.dom` — само поле с `overflow-y: auto` (его класс — `ambt-rich-text__content`).
    editor.view.dom.getBoundingClientRect(),
  );
};
