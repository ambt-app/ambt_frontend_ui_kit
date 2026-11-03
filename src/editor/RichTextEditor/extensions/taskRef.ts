import { InputRule, mergeAttributes, Node, PasteRule } from '@tiptap/core';
import type { EditorState } from '@tiptap/pm/state';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { stopInteractiveEvent } from '../views/interactive';
import { TaskRefView } from '../views/TaskRefView';

/** Ключ задачи в тексте: не часть слова — ни буквы, ни цифры, ни «_» и «-» рядом. */
const KEY = '[A-Z][A-Z0-9]{1,9}-[1-9]\\d{0,17}';
const TYPED = new RegExp(`(?:^|[^\\p{L}\\p{N}_-])(${KEY})([\\s.,;:!?)\\]»])$`, 'u');
const PASTED = new RegExp(`(?<![\\p{L}\\p{N}_-])(${KEY})(?![\\p{L}\\p{N}_-])`, 'gu');

/** Ключ в коде и в ссылке — текст: чипом он стал бы не тем, что написано. */
const isPlainText = (state: EditorState, from: number, to: number): boolean => {
  if (state.doc.resolve(from).parent.type.spec.code) {
    return false;
  }
  let plain = true;
  state.doc.nodesBetween(from, to, (node) => {
    if (node.marks.some((mark) => mark.type.name === 'code' || mark.type.name === 'link')) {
      plain = false;
    }
  });
  return plain;
};

/**
 * Ключ задачи (ADR-067, решение 6): атом в строке с `key`. Ключ, набранный
 * текстом вне кода и ссылок, становится чипом, как только за ним идёт пробел
 * или знак препинания, и так же — при вставке; сервер делает то же при
 * сохранении (каноническая форма), здесь — чтобы чип был виден сразу.
 */
export const RichTextTaskRef = Node.create({
  name: 'taskRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      key: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-task-key'),
        renderHTML: (attrs) => ({ 'data-task-key': attrs.key }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-task-key]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), String(node.attrs.key ?? '')];
  },

  renderText({ node }) {
    return String(node.attrs.key ?? '');
  },

  addInputRules() {
    return [
      new InputRule({
        find: TYPED,
        handler: ({ state, range, match }) => {
          const [whole, key, terminator] = match;
          if (!key || terminator === undefined) {
            return null;
          }
          const keyFrom = range.from + whole.length - terminator.length - key.length;
          const keyTo = keyFrom + key.length;
          if (!isPlainText(state, keyFrom, keyTo)) {
            return null;
          }
          // TipTap 3.31 вставляет набранный знак до правила (`inputTransaction`);
          // без такой вставки знак добавляем сами — иначе он бы пропал.
          const typed = state.doc.textBetween(keyTo, keyTo + terminator.length) === terminator;
          state.tr.replaceWith(keyFrom, keyTo, this.type.create({ key }));
          if (!typed) {
            state.tr.insertText(terminator, keyFrom + 1);
          }
        },
      }),
    ];
  },

  addPasteRules() {
    return [
      new PasteRule({
        find: PASTED,
        // Пропуск — `undefined`, а не `null`: `null` хоть одного совпадения
        // TipTap считает отказом всей вставки, и чипами не стали бы и другие ключи.
        handler: ({ state, range, match }) => {
          const [key] = match;
          if (key && isPlainText(state, range.from, range.to)) {
            state.tr.replaceWith(range.from, range.to, this.type.create({ key }));
          }
        },
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(TaskRefView, { stopEvent: stopInteractiveEvent });
  },
});
