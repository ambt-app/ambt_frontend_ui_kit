import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

/**
 * Блок кода в чтении — область, до которой доходит клавиатура (WCAG 2.1.1).
 * Длинная строка кода прокручивается вбок, а не переносится (WikiDoc :62,
 * AMBT-108), и без фокуса клавиатурный читатель не долистал бы её до конца:
 * `tabindex="0"`, роль `region` и имя «Блок кода». В правке не ставится —
 * там фокус держит сам редактор, а блок прокручивается за кареткой.
 */
export const createRichTextReadingCode = (label: () => string) =>
  Extension.create({
    name: 'richTextReadingCode',

    addProseMirrorPlugins() {
      const { editor } = this;
      return [
        new Plugin({
          key: new PluginKey('richTextReadingCode'),
          props: {
            decorations: (state) => {
              if (editor.isEditable) {
                return null;
              }
              const decorations: Decoration[] = [];
              state.doc.descendants((node, pos) => {
                if (node.type.name === 'codeBlock') {
                  decorations.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                      tabindex: '0',
                      role: 'region',
                      'aria-label': label(),
                    }),
                  );
                  return false;
                }
                return !node.isTextblock;
              });
              return DecorationSet.create(state.doc, decorations);
            },
          },
        }),
      ];
    },
  });
