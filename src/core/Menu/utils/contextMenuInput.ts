import type { ContextMenuInput, ContextMenuInputTracker } from '../model/types';

interface TrackerState {
  holders: number;
  last: ContextMenuInput | null;
  dispose: () => void;
}

const trackers = new WeakMap<Document, TrackerState>();

/**
 * Клавиши, которые открывают системное контекстное меню: клавиша меню и
 * Shift+F10.
 */
const isContextMenuKey = (event: KeyboardEvent): boolean =>
  event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);

/**
 * Последний ввод документа для правила контекстного меню.
 *
 * Прототип пишет `_lastPtr` на `pointerdown` самой карточки (:2221, :2242). Здесь
 * — на документе в фазе захвата: карточек много, а ввод один, и нажатие,
 * погашенное где-то внутри карточки, до её собственного слушателя могло бы не
 * дойти.
 *
 * Слушатели одни на документ, сколько бы потребителей ни держало трекер:
 * снимаются, когда отпустил последний.
 */
export const acquireContextMenuInputTracker = (
  doc: Document = document,
): ContextMenuInputTracker => {
  let state = trackers.get(doc);
  if (!state) {
    const created: TrackerState = { holders: 0, last: null, dispose: () => {} };
    const onPointerDown = (event: PointerEvent): void => {
      if (typeof event.pointerType === 'string' && event.pointerType !== '') {
        created.last = event.pointerType;
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (isContextMenuKey(event)) {
        created.last = 'keyboard';
      }
    };
    doc.addEventListener('pointerdown', onPointerDown, true);
    doc.addEventListener('keydown', onKeyDown, true);
    created.dispose = () => {
      doc.removeEventListener('pointerdown', onPointerDown, true);
      doc.removeEventListener('keydown', onKeyDown, true);
    };
    state = created;
    trackers.set(doc, created);
  }

  const held = state;
  held.holders += 1;
  let released = false;

  return {
    read: () => held.last,
    release: () => {
      if (released) {
        return;
      }
      released = true;
      held.holders -= 1;
      if (held.holders === 0) {
        held.dispose();
        trackers.delete(doc);
      }
    },
  };
};
