import { Extension } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { type EditorState, Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { richTextClassNames } from '../../../core/RichText';

/** Где рисовать место загрузки: узел, в который React отдаёт портал. */
export interface RichTextUploadsBridge {
  element: (id: string) => HTMLElement;
}

type UploadMeta = { add: { id: string; pos: number } } | { remove: string };

/** Загрузки и их позиции в документе. */
type UploadsState = readonly { id: string; pos: number }[];

export const RICH_TEXT_UPLOADS_KEY = new PluginKey<UploadsState>('richTextUploads');

/**
 * Место загрузки картинки (WK-15.1…15.2): пока файл грузится или не загрузился,
 * в тексте стоит декорация с полосой и «Отменить» или «Не загрузилась» и
 * «Повторить». В документе её нет — узел картинки встаёт только после
 * подтверждённой загрузки (ADR-067, решение 6; ADR-068, решение 8), поэтому
 * черновик всегда проходит проверку.
 *
 * Позицию плагин ведёт сам, а не набором декораций: декорацию, которую накрыла
 * правка, ProseMirror выбрасывает, и готовая картинка потерялась бы. Своя
 * позиция переживает любую правку; показ и вставка — на границе блока.
 */
export const createRichTextUploads = (bridge: { current: RichTextUploadsBridge | null }) =>
  Extension.create({
    name: 'richTextUploads',

    addProseMirrorPlugins() {
      return [
        new Plugin<UploadsState>({
          key: RICH_TEXT_UPLOADS_KEY,
          state: {
            init: () => [],
            apply: (tr, uploads) => {
              let next = tr.docChanged
                ? uploads.map((upload) => ({ ...upload, pos: tr.mapping.map(upload.pos, -1) }))
                : uploads;
              const meta = tr.getMeta(RICH_TEXT_UPLOADS_KEY) as UploadMeta | undefined;
              if (meta && 'add' in meta) {
                next = [...next.filter((upload) => upload.id !== meta.add.id), meta.add];
              } else if (meta && 'remove' in meta) {
                next = next.filter((upload) => upload.id !== meta.remove);
              }
              return next;
            },
          },
          props: {
            decorations: (state) => {
              const uploads = RICH_TEXT_UPLOADS_KEY.getState(state) ?? [];
              return DecorationSet.create(
                state.doc,
                uploads.map(({ id, pos }) =>
                  Decoration.widget(
                    resolveRichTextUploadPos(state, pos),
                    () => bridge.current?.element(id) ?? document.createElement('div'),
                    { id, key: id, side: -1 },
                  ),
                ),
              );
            },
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

/** Где сейчас место загрузки; `null` — его уже нет (отменили). */
export const findRichTextUpload = (state: EditorState, id: string): number | null => {
  const found = RICH_TEXT_UPLOADS_KEY.getState(state)?.find((upload) => upload.id === id);
  return found ? found.pos : null;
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
  // Правка поверх места загрузки могла унести его позицию в текст: картинка —
  // блок, поэтому возвращаемся к границе блока.
  return removeRichTextUpload(state.tr.insert(resolveRichTextUploadPos(state, pos), image), id);
};

/**
 * Куда ляжет перетаскиваемый файл: граница блока верхнего уровня у точки —
 * перед блоком в его верхней половине, после — в нижней. Там же рисуется
 * линия места вставки, чтобы картинка встала ровно у линии.
 */
export const resolveRichTextDropPos = (
  view: EditorView,
  coords: { left: number; top: number },
): number | null => {
  const found = view.posAtCoords(coords);
  if (!found) {
    return null;
  }
  const $pos = view.state.doc.resolve(found.pos);
  if ($pos.depth === 0) {
    return $pos.pos;
  }
  const before = $pos.before(1);
  const dom = view.nodeDOM(before);
  const rect = dom instanceof HTMLElement ? dom.getBoundingClientRect() : null;
  return rect && coords.top < rect.top + rect.height / 2 ? before : $pos.after(1);
};

export const RICH_TEXT_FILE_DROP_KEY = new PluginKey<number | null>('richTextFileDrop');

const hasFiles = (event: DragEvent): boolean =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files');

/**
 * Линия места вставки для файлов (WK-15, `img-drop`): --accent на границе
 * блока, куда встанет картинка. Своя, потому что линия ProseMirror для файлов
 * встаёт кареткой в текст, а картинка — блок. `canDrop` — есть ли загрузка.
 */
export const createRichTextFileDrop = (canDrop: () => boolean) =>
  Extension.create({
    name: 'richTextFileDrop',

    addProseMirrorPlugins() {
      const set = (view: EditorView, pos: number | null): void => {
        if (RICH_TEXT_FILE_DROP_KEY.getState(view.state) !== pos) {
          view.dispatch(view.state.tr.setMeta(RICH_TEXT_FILE_DROP_KEY, pos));
        }
      };
      return [
        new Plugin<number | null>({
          key: RICH_TEXT_FILE_DROP_KEY,
          state: {
            init: () => null,
            apply: (tr, value) => {
              const meta = tr.getMeta(RICH_TEXT_FILE_DROP_KEY) as number | null | undefined;
              if (meta !== undefined) {
                return meta;
              }
              return value === null ? null : tr.mapping.map(value);
            },
          },
          props: {
            decorations: (state) => {
              const pos = RICH_TEXT_FILE_DROP_KEY.getState(state);
              if (pos === null || pos === undefined) {
                return DecorationSet.empty;
              }
              return DecorationSet.create(state.doc, [
                Decoration.widget(
                  pos,
                  () => {
                    const line = document.createElement('div');
                    line.className = richTextClassNames.dropLine;
                    return line;
                  },
                  { key: 'file-drop', side: -1 },
                ),
              ]);
            },
            handleDOMEvents: {
              dragover: (view, event) => {
                if (hasFiles(event) && canDrop()) {
                  set(
                    view,
                    resolveRichTextDropPos(view, { left: event.clientX, top: event.clientY }),
                  );
                }
                return false;
              },
              dragleave: (view, event) => {
                const next = event.relatedTarget;
                if (!(next instanceof Node) || !view.dom.contains(next)) {
                  set(view, null);
                }
                return false;
              },
              drop: (view) => {
                set(view, null);
                return false;
              },
              dragend: (view) => {
                set(view, null);
                return false;
              },
            },
          },
        }),
      ];
    },
  });
