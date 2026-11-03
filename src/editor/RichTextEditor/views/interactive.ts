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
 * остаются браузеру: Enter на ссылке или кнопке в фокусе (на кнопке — и пробел)
 * открывает шторку, а не рвёт абзац черновика, Backspace не стирает текст у
 * каретки (WK-12.26, WK-12.29). Мышь — тоже: нажатие не ставит NodeSelection на
 * узел, и после закрытия шторки первая набранная буква не заменит чип.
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
 * Enter на кнопке узла в фокусе (упоминание без `href`): внутри атома
 * ProseMirror (`contenteditable="false"`) Chrome не превращает его в `click` —
 * пробел превращает, Enter на ссылке переходит сам. Поэтому Enter на кнопке
 * нажимает её сам и отменяет умолчание, чтобы не нажать дважды там, где
 * браузер это делает (ревью #126). Пробел и ссылку не трогает.
 */
const activateButtonOnEnter = (event: Event): void => {
  if (
    event.type !== 'keydown' ||
    !(event instanceof KeyboardEvent) ||
    event.key !== 'Enter' ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return;
  }
  const button = interactiveTarget(event.target);
  if (button instanceof HTMLButtonElement && !button.disabled) {
    event.preventDefault();
    button.click();
  }
};

/**
 * Рендерер узла со ссылкой или кнопкой внутри (упоминание, чип задачи):
 * события из них ProseMirror не видит (`isInteractiveEvent`), остальные решает
 * умолчание TipTap. Опция `stopEvent` рендерера заменила бы умолчание целиком —
 * и нажатия по самому узлу ушли бы ProseMirror без его правил.
 *
 * Правку из ссылки (`beforeinput`) рендерер отменяет: своей правки у ссылки и
 * кнопки нет, а выделение может остаться в тексте вокруг узла (⌘A, затем Tab на
 * ссылку). Браузер применил бы к нему Backspace, букву или пробел сам, мимо
 * ProseMirror, и тот прочёл бы изменённый DOM — черновик потерял бы выделенное.
 * Отменяет сам `stopEvent`: так умолчание TipTap отменяет перетаскивание узла
 * без `draggable`.
 */
export const withInteractiveEvents =
  (render: NodeViewRenderer): NodeViewRenderer =>
  (props) => {
    const view = render(props);
    const fallback = view.stopEvent?.bind(view);
    view.stopEvent = (event: Event): boolean => {
      if (!isInteractiveEvent(view.dom, event)) {
        return fallback?.(event) ?? false;
      }
      if (event.type === 'beforeinput') {
        event.preventDefault();
      }
      activateButtonOnEnter(event);
      return true;
    };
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
