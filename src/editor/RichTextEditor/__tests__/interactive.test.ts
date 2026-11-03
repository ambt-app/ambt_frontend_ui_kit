import type { NodeViewRendererProps } from '@tiptap/core';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  isInteractiveEvent,
  keepCaretOnMouseDown,
  withInteractiveEvents,
} from '../views/interactive';

/** Узел, как его рисует NodeView: корень и `<i>` внутри данной разметки. */
const node = (html: string): { dom: HTMLElement; inner: Element } => {
  const dom = document.createElement('span');
  dom.innerHTML = html;
  return { dom, inner: dom.querySelector('i') as Element };
};

const eventAt = (type: string, target: EventTarget, init?: EventInit): Event => {
  const event = new Event(type, init);
  Object.defineProperty(event, 'target', { value: target });
  return event;
};

/**
 * WK-12.26, WK-12.29: события из ссылки и кнопки узла ProseMirror не видит —
 * Enter (на кнопке — и пробел) открывает шторку, а не рвёт абзац; мышь не
 * ставит NodeSelection.
 */
describe('isInteractiveEvent', () => {
  it.each([
    ['keydown', '<a href="#"><i></i></a>'],
    ['keypress', '<a href="#"><i></i></a>'],
    ['keyup', '<button type="button"><i></i></button>'],
    ['mousedown', '<a href="#"><i></i></a>'],
    ['click', '<button type="button"><i></i></button>'],
    ['dragstart', '<a href="#"><i></i></a>'],
  ])('keeps %s in %s away from ProseMirror', (type, html) => {
    const { dom, inner } = node(html);
    expect(isInteractiveEvent(dom, eventAt(type, inner))).toBe(true);
  });

  // Перетаскивание текста — событие текстового узла: решает его родитель.
  it('takes the link of a text target', () => {
    const { dom } = node('<a href="#">DEV-14</a>');
    const text = dom.querySelector('a')?.firstChild as Text;
    expect(isInteractiveEvent(dom, eventAt('dragstart', text))).toBe(true);
  });

  it.each([
    ['drop', '<a href="#"><i></i></a>'],
    ['dragover', '<a href="#"><i></i></a>'],
    ['dragenter', '<a href="#"><i></i></a>'],
    ['paste', '<button type="button"><i></i></button>'],
    ['copy', '<a href="#"><i></i></a>'],
    ['cut', '<a href="#"><i></i></a>'],
    ['keydown', '<span><i></i></span>'],
    ['mousedown', '<a><i></i></a>'],
  ])('leaves %s in %s to the default', (type, html) => {
    const { dom, inner } = node(html);
    expect(isInteractiveEvent(dom, eventAt(type, inner))).toBe(false);
  });

  // Метка `link` вокруг упоминания — ссылка снаружи узла, не его.
  it('leaves a link around the node to the default', () => {
    const link = document.createElement('a');
    link.href = '#';
    const { dom, inner } = node('<span><i></i></span>');
    link.append(dom);
    expect(isInteractiveEvent(dom, eventAt('mousedown', inner))).toBe(false);
  });
});

describe('withInteractiveEvents', () => {
  const props = {} as NodeViewRendererProps;

  it('stops the events of a link and asks the default of TipTap about the rest', () => {
    const { dom, inner } = node('<a href="#"><i></i></a>');
    const fallback = vi.fn(() => false);
    const view = withInteractiveEvents(() => ({ dom, stopEvent: fallback }))(props);

    expect(view.stopEvent?.(eventAt('keydown', inner))).toBe(true);
    // Перетаскивание ссылки — у браузера, а не `dragstart` ProseMirror.
    expect(view.stopEvent?.(eventAt('dragstart', inner))).toBe(true);
    expect(fallback).not.toHaveBeenCalled();

    fallback.mockReturnValue(true);
    expect(view.stopEvent?.(eventAt('keydown', dom))).toBe(true);
    expect(view.stopEvent?.(eventAt('drop', inner))).toBe(true);
    expect(fallback).toHaveBeenCalledTimes(2);
  });

  it('lets ProseMirror have the rest without a default', () => {
    const { dom } = node('<span><i></i></span>');
    const view = withInteractiveEvents(() => ({ dom }))(props);

    expect(view.stopEvent?.(eventAt('keydown', dom))).toBe(false);
  });

  // ⌘A, затем Tab на ссылку: правку браузер применил бы к выделению в тексте.
  it('cancels an edit from a link and leaves the other events as they are', () => {
    const { dom, inner } = node('<a href="#"><i></i></a>');
    const view = withInteractiveEvents(() => ({ dom, stopEvent: () => false }))(props);
    const cancelable = { cancelable: true };

    const edit = eventAt('beforeinput', inner, cancelable);
    expect(view.stopEvent?.(edit)).toBe(true);
    expect(edit.defaultPrevented).toBe(true);

    const key = eventAt('keydown', inner, cancelable);
    expect(view.stopEvent?.(key)).toBe(true);
    expect(key.defaultPrevented).toBe(false);

    const outside = eventAt('beforeinput', dom, cancelable);
    expect(view.stopEvent?.(outside)).toBe(false);
    expect(outside.defaultPrevented).toBe(false);
  });
});

describe('keepCaretOnMouseDown', () => {
  const press = (target: EventTarget): boolean => {
    const event = eventAt('mousedown', target, { cancelable: true });
    keepCaretOnMouseDown(event as unknown as ReactMouseEvent);
    return event.defaultPrevented;
  };

  // Нажатие по ссылке или кнопке узла каретку не уводит; мимо них (обёртка
  // чипа, текст) — нажатие как есть, его решает ProseMirror.
  it('keeps the caret only under a press on a link or a button', () => {
    const { dom, inner } = node('<a href="#"><i></i></a>');
    expect(press(inner)).toBe(true);
    expect(press(node('<button type="button"><i></i></button>').inner)).toBe(true);
    expect(press(dom)).toBe(false);
    expect(press(node('<span><i></i></span>').inner)).toBe(false);
  });
});
