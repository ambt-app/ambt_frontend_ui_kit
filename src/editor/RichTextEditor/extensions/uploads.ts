import { Extension } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { type EditorState, Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

/** Где рисовать место загрузки: узел, в который React отдаёт портал. */
export interface RichTextUploadsBridge {
  element: (id: string) => HTMLElement;
}

type UploadMeta = { add: { id: string; pos: number } } | { remove: string };

export const RICH_TEXT_UPLOADS_KEY = new PluginKey<DecorationSet>('richTextUploads');

/**
 * Место загрузки картинки (WK-15.1…15.2): пока файл грузится или не загрузился,
 * в тексте стоит декорация с полосой и «Отменить» или «Не загрузилась» и
 * «Повторить». В документе её нет — узел картинки встаёт только после
 * подтверждённой загрузки (ADR-067, решение 6; ADR-068, решение 8), поэтому
 * черновик всегда проходит проверку. Позиция едет вместе с правками.
 */
export const createRichTextUploads = (bridge: { current: RichTextUploadsBridge | null }) =>
  Extension.create({
    name: 'richTextUploads',

    addProseMirrorPlugins() {
      return [
        new Plugin<DecorationSet>({
          key: RICH_TEXT_UPLOADS_KEY,
          state: {
            init: () => DecorationSet.empty,
            apply: (tr, set) => {
              let next = set.map(tr.mapping, tr.doc);
              const meta = tr.getMeta(RICH_TEXT_UPLOADS_KEY) as UploadMeta | undefined;
              if (meta && 'add' in meta) {
                const { id, pos } = meta.add;
                const widget = Decoration.widget(
                  pos,
                  () => bridge.current?.element(id) ?? document.createElement('div'),
                  { id, key: id, side: -1 },
                );
                next = next.add(tr.doc, [widget]);
              } else if (meta && 'remove' in meta) {
                next = next.remove(
                  next.find(undefined, undefined, (spec) => spec.id === meta.remove),
                );
              }
              return next;
            },
          },
          props: {
            decorations: (state) => RICH_TEXT_UPLOADS_KEY.getState(state),
          },
        }),
      ];
    },
  });

/** Место загрузки — после блока с кареткой: картинка встаёт блоком (WK-15). */
export const resolveRichTextUploadPos = (
  state: EditorState,
  pos = state.selection.from,
): number => {
  const $pos = state.doc.resolve(Math.min(pos, state.doc.content.size));
  return $pos.depth > 0 ? $pos.after(1) : $pos.pos;
};

export const addRichTextUpload = (tr: Transaction, id: string, pos: number): Transaction =>
  tr.setMeta(RICH_TEXT_UPLOADS_KEY, { add: { id, pos } } satisfies UploadMeta);

export const removeRichTextUpload = (tr: Transaction, id: string): Transaction =>
  tr.setMeta(RICH_TEXT_UPLOADS_KEY, { remove: id } satisfies UploadMeta);

/** Где сейчас место загрузки; `null` — его уже нет. */
export const findRichTextUpload = (state: EditorState, id: string): number | null => {
  const [found] =
    RICH_TEXT_UPLOADS_KEY.getState(state)?.find(undefined, undefined, (spec) => spec.id === id) ??
    [];
  return found ? found.from : null;
};

/** Картинка встаёт на место загрузки, место — убирается. */
export const finishRichTextUpload = (
  state: EditorState,
  id: string,
  image: PMNode,
): Transaction | null => {
  const pos = findRichTextUpload(state, id);
  if (pos === null) {
    return null;
  }
  return removeRichTextUpload(state.tr.insert(pos, image), id);
};
