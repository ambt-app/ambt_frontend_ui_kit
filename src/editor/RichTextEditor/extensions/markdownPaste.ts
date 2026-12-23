import { Extension } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { type Fragment, type ResolvedPos, Slice } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import {
  checkRichTextDocument,
  type RichTextJSON,
  type RichTextProfile,
} from '../../../core/RichText';
import { isMarkdownTooDeep, isPlainClipboardHtml, looksLikeMarkdown } from '../markdown/detect';
import { parseRichTextMarkdown } from '../markdown/parse';
import { cleanFragment, cleanText } from './sanitize';

const CELLS = new Set(['tableCell', 'tableHeader']);

/** Каретка в ячейке таблицы или в заголовке: туда встаёт только строчное. */
const inlineOnlyAt = ($from: ResolvedPos): boolean => {
  if ($from.parent.type.name === 'heading') {
    return true;
  }
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if (CELLS.has($from.node(depth).type.name)) {
      return true;
    }
  }
  return false;
};

/**
 * ⇧⌘V — «вставить без форматирования». ProseMirror держит нажатый Shift в
 * `view.input.shiftKey` и по нему же сам выбирает простой текст; поле не в
 * публичных типах.
 */
const isPlainPaste = (view: EditorView): boolean =>
  (view as unknown as { input?: { shiftKey?: boolean } }).input?.shiftKey === true;

/** Слайс, открытый с краёв, где стоит абзац: так он сливается с абзацем каретки. */
const openSlice = (fragment: Fragment): Slice =>
  new Slice(
    fragment,
    fragment.firstChild?.type.name === 'paragraph' ? 1 : 0,
    fragment.lastChild?.type.name === 'paragraph' ? 1 : 0,
  );

export interface RichTextMarkdownPasteOptions {
  profile: RichTextProfile;
  /** Знает ли потребитель человека — `resolvePerson`; читается на каждой вставке. */
  knowsPerson: (id: string) => boolean;
  /** Знает ли потребитель отдел — `resolveDepartment`; только `chat`, читается на каждой вставке. */
  knowsDepartment: (id: string) => boolean;
  /** Знает ли потребитель вложение этой страницы — `resolveImage`; только `wiki`. */
  knowsAttachment: (id: string) => boolean;
}

/**
 * Вставка Markdown (ADR-067, решение 6, «Обновлено 2026-12-02»; AMBT-324):
 * текст, похожий на Markdown, становится оформлением.
 *
 * Два шага истории: сначала сырой текст — ровно то, что вставила бы платформа, —
 * потом его замена разобранным документом. Первый ⌘Z возвращает сырой текст,
 * второй — состояние до вставки. Видимого признака нет (решение владельца 02.12).
 *
 * Второй шаг помечен как вставка (`uiEvent: paste`): к нему применяются те же
 * правила вставки, что к простому тексту, — ключ задачи становится чипом, ссылка
 * своего стенда — узлом, голый адрес — ссылкой.
 */
export const createRichTextMarkdownPaste = ({
  profile,
  knowsPerson,
  knowsDepartment,
  knowsAttachment,
}: RichTextMarkdownPasteOptions) =>
  Extension.create({
    name: 'richTextMarkdownPaste',

    addProseMirrorPlugins() {
      const { schema } = this.editor;

      /** Разобранный Markdown для места каретки или `null` — тогда вставка простым текстом. */
      const parse = (text: string, inlineOnly: boolean): Slice | null => {
        let fragment: Fragment;
        try {
          const json = parseRichTextMarkdown(text, {
            knowsPerson,
            // Групповые упоминания — только профиль чата (ADR-104, решение 1).
            ...(profile === 'chat' ? { knowsDepartment, channelMention: true } : {}),
            // Картинка — только файл этой страницы или задачи (ADR-090, р. 7).
            knowsAttachment,
          });
          // Сервер отверг бы такой Markdown (голый `|` в коде ячейки) — простой текст.
          if (!json) {
            return null;
          }
          const node = schema.nodeFromJSON(json);
          node.check();
          fragment = cleanFragment(node.content, schema, false);
        } catch {
          return null;
        }
        // Профиль и потолки — как у сохранения: что не пройдёт проверку
        // (глубже `RICH_TEXT_MAX_DEPTH`, чужой узел), встаёт простым текстом.
        const doc: RichTextJSON = { type: 'doc', content: fragment.toJSON() ?? [] };
        if (checkRichTextDocument(doc, { profile }).length > 0) {
          return null;
        }
        if (!inlineOnly) {
          return openSlice(fragment);
        }
        // Ячейка — ровно один абзац, заголовок — только строчное: блоки там потерялись бы.
        const only = fragment.childCount === 1 ? fragment.firstChild : null;
        return only?.type.name === 'paragraph' ? new Slice(only.content, 0, 0) : null;
      };

      return [
        new Plugin({
          key: new PluginKey('richTextMarkdownPaste'),
          props: {
            handlePaste: (view, event, slice) => {
              const data = event.clipboardData;
              const text = data?.getData('text/plain') ?? '';
              const { selection } = view.state;
              const { $from } = selection;
              if (
                !text ||
                isPlainPaste(view) ||
                // Выделение ячеек вставляет таблица сама.
                '$anchorCell' in selection ||
                $from.parent.type.spec.code === true ||
                !isPlainClipboardHtml(data?.getData('text/html') ?? '') ||
                !looksLikeMarkdown(text)
              ) {
                return false;
              }
              const inlineOnly = inlineOnlyAt($from);
              // Глубже предела — простой текст, не вызывая разборщик (как сервер).
              const parsed = isMarkdownTooDeep(text) ? null : parse(text, inlineOnly);
              if (!parsed) {
                if (!inlineOnly) {
                  return false;
                }
                // Ячейка и заголовок — одна строка: откат в простой текст сворачивает
                // переносы в пробел, жёсткого переноса там нет (ревью ambt#283).
                const line = cleanText(text.replace(/[ \t]*(?:\r\n?|\n)+[ \t]*/g, ' '), false);
                view.dispatch(view.state.tr.insertText(line).scrollIntoView());
                return true;
              }

              // Шаг 1 — сырой текст отдельным шагом истории.
              const from = selection.from;
              const raw = view.state.tr.replaceSelection(slice).scrollIntoView();
              closeHistory(raw);
              view.dispatch(raw);

              // Шаг 2 — его замена документом: первый ⌘Z вернёт шаг 1.
              const start = raw.mapping.map(from, -1);
              const end = view.state.selection.to;
              const formatted = view.state.tr;
              closeHistory(formatted);
              formatted
                .replaceRange(start, end, parsed)
                .setMeta('uiEvent', 'paste')
                .setMeta('paste', true)
                .scrollIntoView();
              view.dispatch(formatted);
              return true;
            },
          },
        }),
      ];
    },
  });
