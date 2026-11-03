import type { MouseEvent } from 'react';

/** Нажатие пришло в ссылку или кнопку внутри узла (чип задачи, упоминание). */
const isInteractiveTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('a[href], button') !== null;

/**
 * `stopEvent` узлов упоминания и чипа задачи: нажатие по их ссылке или кнопке
 * ProseMirror не обрабатывает. Иначе в правке (`linksWhileEditing`, WK-12)
 * клик ставил бы NodeSelection на узел, и после закрытия шторки первая
 * набранная буква заменяла бы чип — черновик терялся бы.
 */
export const stopInteractiveEvent = ({ event }: { event: Event }): boolean =>
  ['mousedown', 'mouseup', 'click', 'auxclick'].includes(event.type) &&
  isInteractiveTarget(event.target);

/**
 * `mousedown` по ссылке или кнопке узла в правке: без умолчания фокус и
 * каретка остаются в тексте — после закрытия шторки печать продолжается с
 * того же места.
 */
export const keepCaretOnMouseDown = (event: MouseEvent): void => {
  if (isInteractiveTarget(event.target)) {
    event.preventDefault();
  }
};
