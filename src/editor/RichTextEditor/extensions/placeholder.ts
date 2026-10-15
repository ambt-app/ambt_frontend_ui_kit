import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { RichTextEmptyHintNode, RichTextEmptyHints } from '../model/types';

export interface RichTextPlaceholderInput {
  /** Общая подсказка пустой строки под кареткой: «Введите «/», чтобы выбрать блок». */
  placeholder: () => string;
  /** Свои подсказки пустых строк по узлу-родителю — видны и без каретки (WK-21.5). */
  emptyHints: () => RichTextEmptyHints;
}

/**
 * Подсказки пустых строк в правке (WikiDoc :219, WK-21.5; AMBT-140): у строки
 * под кареткой — общая, у пустой строки в пункте чек-листа или списка — своя
 * подсказка узла, и она видна без каретки. Только в правке.
 *
 * Свой плагин, а не `Placeholder` TipTap: тот зовёт функцию подсказки с
 * позицией в новом документе, пока `editor.state` ещё старый, и родителя узла
 * по ней не найти. Здесь всё считается от того состояния, которое рисуется.
 * Разметка та же: класс `is-empty` и `data-placeholder` у пустого абзаца.
 */
export const createRichTextPlaceholder = ({ placeholder, emptyHints }: RichTextPlaceholderInput) =>
  Extension.create({
    name: 'richTextPlaceholder',

    addProseMirrorPlugins() {
      const { editor } = this;
      return [
        new Plugin({
          key: new PluginKey('richTextPlaceholder'),
          props: {
            decorations: (state) => {
              if (!editor.isEditable) {
                return null;
              }
              const hints = emptyHints();
              const { anchor } = state.selection;
              const decorations: Decoration[] = [];
              state.doc.descendants((node, pos, parent) => {
                if (!node.isTextblock) {
                  return true;
                }
                if (node.content.size === 0) {
                  const own = parent ? hints[parent.type.name as RichTextEmptyHintNode] : undefined;
                  const current = anchor >= pos && anchor <= pos + node.nodeSize;
                  const text = own || (current ? placeholder() : '');
                  if (text) {
                    decorations.push(
                      Decoration.node(pos, pos + node.nodeSize, {
                        class: 'is-empty',
                        'data-placeholder': text,
                      }),
                    );
                  }
                }
                return false;
              });
              return DecorationSet.create(state.doc, decorations);
            },
          },
        }),
      ];
    },
  });
