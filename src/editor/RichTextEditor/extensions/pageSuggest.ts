import { Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion, { type SuggestionProps } from '@tiptap/suggestion';

/** Выбор в подсказке страниц: номер страницы для узла `pageRef`. */
export interface RichTextPageChoice {
  number: string;
}

// biome-ignore lint/suspicious/noExplicitAny: выдачу подсказки ведёт потребитель, у TipTap она пустая
export type RichTextPageSuggestProps = SuggestionProps<any, RichTextPageChoice>;

/** Связь подсказки «[[» с `MentionSuggest` вида `pages` (K-44): состояние держит компонент. */
export interface RichTextPageSuggestBridge {
  start: (props: RichTextPageSuggestProps) => void;
  update: (props: RichTextPageSuggestProps) => void;
  exit: () => void;
  keyDown: (event: KeyboardEvent) => boolean;
}

export const RICH_TEXT_PAGE_SUGGEST_KEY = new PluginKey('richTextPageSuggest');

/**
 * Подсказка страниц вики по «[[» (ADR-074, решение 6; ADR-078, решение 9):
 * набранное после «[[» — запрос с пробелами (названия страниц из нескольких
 * слов), выбор ставит на место «[[…» узел `pageRef` и пробел, как упоминание.
 * В коде — блоке и метке — «[[» просто знаки. `enabled` читается на каждом
 * вводе: без потребителя (`onPageQuery`) подсказки нет, «[[» — текст.
 */
export const createRichTextPageSuggest = (
  bridge: { current: RichTextPageSuggestBridge | null },
  enabled: () => boolean,
) =>
  Extension.create({
    name: 'richTextPageSuggest',

    addProseMirrorPlugins() {
      return [
        Suggestion<unknown, RichTextPageChoice>({
          editor: this.editor,
          pluginKey: RICH_TEXT_PAGE_SUGGEST_KEY,
          char: '[[',
          allowSpaces: true,
          allowedPrefixes: null,
          allow: ({ state, range }) => {
            if (!enabled()) {
              return false;
            }
            const $from = state.doc.resolve(range.from);
            if ($from.parent.type.spec.code) {
              return false;
            }
            let code = false;
            state.doc.nodesBetween(range.from, range.to, (node) => {
              if (node.marks.some((mark) => mark.type.name === 'code')) {
                code = true;
              }
            });
            return !code;
          },
          command: ({ editor, range, props }) => {
            editor
              .chain()
              .focus()
              .insertContentAt(range, [
                { type: 'pageRef', attrs: { number: props.number } },
                { type: 'text', text: ' ' },
              ])
              .run();
          },
          items: () => [],
          render: () => ({
            onStart: (props) => bridge.current?.start(props),
            onUpdate: (props) => bridge.current?.update(props),
            onExit: () => bridge.current?.exit(),
            onKeyDown: ({ event }) => bridge.current?.keyDown(event) ?? false,
          }),
        }),
      ];
    },
  });
