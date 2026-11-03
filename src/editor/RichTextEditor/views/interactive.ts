import type { NodeViewRenderer } from '@tiptap/core';
import type { MouseEvent } from 'react';

/** Ссылка или кнопка, в которой случилось событие (у текста — его родителя). */
const interactiveTarget = (target: EventTarget | null): Element | null => {
  const element =
    target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  return element?.closest('a[href], button') ?? null;
};

/**
 * Сброс и буфер обмена ProseMirror разбирает и над ссылкой узла: место сброса
 * и вставки он считает сам. Так же решает умолчание TipTap (`NodeView.stopEvent`).
 */
const EDITOR_EVENTS = new Set(['dragover', 'dragenter', 'drop', 'copy', 'cut', 'paste']);

/**
 * Событие пришло из ссылки или кнопки внутри узла `dom` (чип задачи,
 * упоминание) — ProseMirror его не видит. Клавиатура и перетаскивание ссылки
 * остаются браузеру: Enter и пробел на ссылке в фокусе открывают шторку, а не
 * рвут абзац черновика, Backspace не стирает текст у каретки (WK-12.26,
 * WK-12.29). Мышь — тоже: нажатие не ставит NodeSelection на узел, и после
 * закрытия шторки первая набранная буква не заменит чип.
 *
 * Ссылка снаружи узла (метка `link` вокруг упоминания) — не его: такое событие
 * решает умолчание TipTap.
 */
export const isInteractiveEvent = (dom: Node, event: Event): boolean => {
  if (EDITOR_EVENTS.has(event.type)) {
    return false;
  }
  const interactive = interactiveTarget(event.target);
  return interactive !== null && dom.contains(interactive);
};

/**
 * Рендерер узла со ссылкой или кнопкой внутри (упоминание, чип задачи):
 * события из них ProseMirror не видит (`isInteractiveEvent`), остальные решает
 * умолчание TipTap. Опция `stopEvent` рендерера заменила бы умолчание целиком —
 * и нажатия по самому узлу ушли бы ProseMirror без его правил.
 */
export const withInteractiveEvents =
  (render: NodeViewRenderer): NodeViewRenderer =>
  (props) => {
    const view = render(props);
    const fallback = view.stopEvent?.bind(view);
    view.stopEvent = (event: Event): boolean =>
      isInteractiveEvent(view.dom, event) || (fallback?.(event) ?? false);
    return view;
  };

/**
 * `mousedown` по ссылке или кнопке узла в правке: без умолчания фокус и
 * каретка остаются в тексте — после закрытия шторки печать продолжается с
 * того же места.
 */
export const keepCaretOnMouseDown = (event: MouseEvent): void => {
  if (interactiveTarget(event.target) !== null) {
    event.preventDefault();
  }
};
